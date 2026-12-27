"""Repaint small areas of a finished picture at a higher resolution, leaving every other pixel alone.

A crop around the damage ([x, y, size] or [x, y, width, height]) is enlarged, redrawn by Anima inside the painted mask, reduced and pasted back.
Pixels that match a "keep" colour (hair, for example) are never touched, so a collar can be redrawn behind loose strands.

Usage: python repair.py <config.json> [name ...] [--take N]     (settings: art/characters/repairs-*.json)
Each repair writes art/output/repairs/<name>-<take>.png; "use" in the settings picks the take that later steps build on.
Server: COMFY_URL (default http://127.0.0.1:8188)
"""
import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from expressions import run, upload

ART = Path(__file__).resolve().parent.parent
OUT = ART / "output" / "repairs"
NEGATIVE = ("worst quality, low quality, blurry, jpeg artifacts, artist name, signature, watermark, text, logo, white outline, sticker, "
            "thick outline, extra fingers, missing fingers, fused fingers, bad hands, extra arms, multiple girls, child, loli, nsfw, 3d, realistic")


def hues(a):
    r, g, b = (a[..., i].astype(int) for i in range(3))
    return r, g, b, a.max(-1).astype(int), a.min(-1).astype(int)


COLOURS = {
    # Hair and skin of each character, as simple tests on red, green and blue.
    "blue hair": lambda r, g, b, hi, lo: (b - r > 52) & (g - r > 24),
    "wheat hair": lambda r, g, b, hi, lo: (r - b > 46) & (r > g + 14) & (r < 236),
    "wine hair": lambda r, g, b, hi, lo: (hi < 150) & (r > g + 14) & (r > b + 2),
    "lavender hair": lambda r, g, b, hi, lo: (r - g > 7) & (b - g > 7) & (hi > 66),
}


def polygons(size, shapes):
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    for s in shapes:
        d.polygon([tuple(p) for p in s], fill=255)
    return m


def grow(mask, px):
    return mask.filter(ImageFilter.MaxFilter(px * 2 + 1)) if px > 0 else mask


def close(mask, px):
    return mask.filter(ImageFilter.MaxFilter(px * 2 + 1)).filter(ImageFilter.MinFilter(px * 2 + 1))


def workflow(image_name, mask_name, prompt, negative, seed, denoise, steps, soft):
    def node(kind, **inputs):
        return {"class_type": kind, "inputs": inputs}

    graph = {
        "unet": node("UNETLoader", unet_name="anima-aesthetic-v1.1.safetensors", weight_dtype="default"),
        "clip": node("CLIPLoader", clip_name="qwen_3_06b_base.safetensors", type="stable_diffusion", device="default"),
        "vae": node("VAELoader", vae_name="qwen_image_vae.safetensors"),
        "image": node("LoadImage", image=image_name),
        "mask": node("LoadImageMask", image=mask_name, channel="red"),
        "pos": node("CLIPTextEncode", clip=["clip", 0], text=prompt),
        "neg": node("CLIPTextEncode", clip=["clip", 0], text=negative),
        "encoded": node("VAEEncode", pixels=["image", 0], vae=["vae", 0]),
        "latent": node("SetLatentNoiseMask", samples=["encoded", 0], mask=["mask", 0]),
        "model": node("DifferentialDiffusion", model=["unet", 0]),
        "sample": node("KSampler", model=["model" if soft else "unet", 0], positive=["pos", 0], negative=["neg", 0], latent_image=["latent", 0],
                       seed=seed, steps=steps, cfg=4.5, sampler_name="er_sde", scheduler="simple", denoise=denoise),
        "decode": node("VAEDecode", samples=["sample", 0], vae=["vae", 0]),
        "save": node("SaveImage", images=["decode", 0], filename_prefix="date-receipt/repair"),
    }
    if not soft:
        del graph["model"]
    return graph


def sketch(im, shapes):
    """Rough guide shapes laid under the redraw: {"fill": colour, "poly": [...]} or {"fill": colour, "line": [...], "width": n}."""
    big = im.resize((im.width * 3, im.height * 3), Image.LANCZOS)
    d = ImageDraw.Draw(big)
    for s in shapes:
        pts = [(x * 3, y * 3) for x, y in s.get("poly") or s["line"]]
        if "poly" in s: d.polygon(pts, fill=s["fill"])
        else: d.line(pts, fill=s["fill"], width=round(s.get("width", 1.6) * 3), joint="curve")
    return big.resize(im.size, Image.LANCZOS)


def masks(im, r):
    """Where to paint, and how strongly the result is pasted back."""
    paint = polygons(im.size, r["paint"])
    keep = polygons(im.size, r.get("keep", []))
    if r.get("keepColour"):
        # Heads are identical in every outfit, so the hair can be read where the clothes have another colour.
        a = np.asarray(Image.open(ART / r["keepFrom"]).convert("RGB") if "keepFrom" in r else im)
        hit = np.zeros(a.shape[:2], bool)
        for c in r["keepColour"] if isinstance(r["keepColour"], list) else [r["keepColour"]]:
            hit |= COLOURS[c](*hues(a))
        inside = np.asarray(polygons(im.size, [r["keepWithin"]])) > 0 if "keepWithin" in r else np.ones_like(hit)
        hair = Image.fromarray(((hit & inside) * 255).astype("uint8")).filter(ImageFilter.MedianFilter(3))
        # The dark outline of a strand belongs to it.
        hair = grow(close(hair, 2), r.get("keepGrow", 2))
        keep = Image.fromarray(np.maximum(np.asarray(keep), np.asarray(hair)))
        for px, zone in r.get("around", []):  # scraps of the old clothes cling to the edge of the hair
            ring = np.minimum(np.asarray(grow(hair, px)), np.asarray(polygons(im.size, [zone])))
            paint = Image.fromarray(np.maximum(np.asarray(paint), ring))
    for s in r.get("paintAnyway", []):
        ImageDraw.Draw(keep).polygon([tuple(p) for p in s], fill=0)
    return Image.fromarray(np.where(np.asarray(keep) > 0, 0, np.asarray(paint)).astype("uint8")), keep


def load(spec):
    """A path, or {"path": ..., "side": n} to continue a picture that was cut off by its frame."""
    if isinstance(spec, str):
        return Image.open(ART / spec).convert("RGB")
    im = Image.open(ART / spec["path"]).convert("RGB")
    wide = Image.new("RGB", (im.width + 2 * spec["side"], im.height), im.getpixel((5, 5)))
    wide.paste(im, (spec["side"], 0))
    return wide


def even_skin(im, zone):
    """Paint out a pale spot, such as the diamond on a nose, with the skin around it."""
    a = np.asarray(im).astype(np.float32).copy()
    m = np.asarray(polygons(im.size, [zone])) > 0
    skin = np.median(a[m][a[m].min(-1) > 110], axis=0)
    spot = m & ((a - skin).min(-1) > -4) & ((a - skin).sum(-1) > 14)
    spot = np.asarray(grow(Image.fromarray((spot * 255).astype("uint8")), 2)) > 0
    a[spot & (a.sum(-1) > skin.sum() - 60)] = skin
    # A dark wedge is only softened, the nose still needs some shade.
    wedge = m & ((skin - a).sum(-1) > 16) & ((skin - a).sum(-1) < 190)
    a[wedge] = a[wedge] * .45 + skin * .55
    return Image.fromarray(a.clip(0, 255).astype("uint8"))


def seam(mask, keep, feather, crop):
    """Soft towards the clothes, hard towards the hair, and nothing at the very edge of the crop."""
    soft = np.asarray(grow(mask, 1).filter(ImageFilter.GaussianBlur(feather)), np.float32) / 255
    x, y, w, *h = crop
    h = h[0] if h else w
    yy, xx = np.mgrid[:mask.height, :mask.width]
    inside = [xx - x, x + w - 1 - xx, yy - y, y + h - 1 - yy]
    at_frame = [x <= 0, x + w >= mask.width, y <= 0, y + h >= mask.height]
    for d, free in zip(inside, at_frame):
        if not free:
            soft = soft * np.clip(d / 12, 0, 1)
    hold = np.asarray(keep.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255
    return Image.fromarray((np.clip(soft * (1 - hold), 0, 1) * 255).astype("uint8"))


def patch(base, name, take):
    """Lay one finished repair over a picture that may already carry others."""
    r = json.loads((ART / "characters" / "repairs.json").read_text(encoding="utf8"))[name]
    mask, keep = masks(load(r["image"]), r)
    return Image.composite(Image.open(OUT / f"{name}-{take}.png").convert("RGB"), base, seam(mask, keep, r.get("feather", 2), r["crop"]))


def repair(name, r, take):
    base = load(r["image"])
    mask, keep = masks(base, r)
    if "sketch" in r:
        drawn = sketch(base, r["sketch"])
        base = Image.composite(drawn, base, grow(mask, 1).filter(ImageFilter.GaussianBlur(.5)) if r.get("sketchInside", True) else Image.fromarray(np.where(np.asarray(keep) > 0, 0, 255).astype("uint8")))
    if r.get("pale"):
        base = even_skin(base, r["pale"])
    x, y, w, *h = r["crop"]
    h = h[0] if h else w
    # About one megapixel, which is what the model was trained on.
    zoom = r.get("size", 1024) / (w * h) ** 0.5
    big = tuple(round(v * zoom / 16) * 16 for v in (w, h))
    # The crop may reach past the picture; the edge pixels are repeated there.
    pad = max(0, -x, -y, x + w - base.width, y + h - base.height)
    def cut(im):
        a = np.pad(np.asarray(im), [(pad, pad), (pad, pad)] + [(0, 0)] * (np.asarray(im).ndim - 2), mode="edge")
        return Image.fromarray(a[y + pad:y + pad + h, x + pad:x + pad + w])
    crop, spot = cut(base), cut(mask)
    # The sampler may use a slightly wider area than is pasted back, so lines meet at the border.
    wide = grow(spot, r.get("grow", 3))
    feather = r.get("feather", 2)
    stem = f"repair-{name}"
    image_name = upload(crop.resize(big, Image.LANCZOS), f"{stem}.png")
    mask_name = upload(wide.resize(big, Image.BILINEAR).convert("RGB"), f"{stem}-mask.png")
    seed = r.get("seed", 1) + take * 100
    started = time.time()
    painted = run(workflow(image_name, mask_name, r["prompt"], NEGATIVE + ", " + r.get("avoid", ""), seed, r.get("denoise", 0.8), r.get("steps", 24), r.get("soft", False)))
    painted = painted.resize((w, h), Image.LANCZOS)
    back = Image.new("RGB", base.size)
    back.paste(painted, (x, y))
    done = Image.composite(back, base, seam(mask, keep, feather, r["crop"]))
    OUT.mkdir(parents=True, exist_ok=True)
    done.save(OUT / f"{name}-{take}.png")
    print(f"{name}-{take}: {time.time() - started:.1f} s", flush=True)
    return done


def main():
    args = sys.argv[1:]
    only = None
    if "--take" in args:
        i = args.index("--take")
        only = int(args[i + 1])
        del args[i:i + 2]
    cfg = json.loads(Path(args[0]).read_text(encoding="utf8"))
    for name in args[1:] or cfg:
        r = cfg[name]
        for take in [only] if only else range(1, r.get("takes", 3) + 1):
            repair(name, r, take)


if __name__ == "__main__":
    main()
