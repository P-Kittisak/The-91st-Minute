"""Dress a character in a new outfit without touching the head.

Only the area below the neck is repainted, so every face made for the first
outfit fits every other outfit exactly.

Usage: python outfits.py <config.json> [outfit ...]
"""
import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from expressions import run, upload


def hair_only(master, keep, rule):
    """Long hair falls over the clothes. Below rule["below"], keep only hair-coloured pixels,
    so no scrap of the old outfit survives beside a braid or a curl."""
    a = np.asarray(master).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if rule["colour"] == "wheat":
        hair = (r - b > 46) & (r > g + 14) & (r < 236)
    elif rule["colour"] == "wine":
        hair = (a.max(-1) < 135) & (r > g + 10)
    else:
        raise SystemExit(f"unknown hair colour: {rule['colour']}")
    hair = Image.fromarray((hair * 255).astype("uint8")).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MedianFilter(5))
    k = np.asarray(keep) > 0
    low = np.arange(a.shape[0])[:, None] >= rule["below"]
    return Image.fromarray(((k & (~low | (np.asarray(hair) > 0))) * 255).astype("uint8"))


def workflow(image_name, mask_name, prompt, negative, seed, denoise):
    def node(kind, **inputs):
        return {"class_type": kind, "inputs": inputs}

    return {
        "unet": node("UNETLoader", unet_name="anima-aesthetic-v1.1.safetensors", weight_dtype="default"),
        "clip": node("CLIPLoader", clip_name="qwen_3_06b_base.safetensors", type="stable_diffusion", device="default"),
        "vae": node("VAELoader", vae_name="qwen_image_vae.safetensors"),
        "image": node("LoadImage", image=image_name),
        "mask": node("LoadImageMask", image=mask_name, channel="red"),
        "pos": node("CLIPTextEncode", clip=["clip", 0], text=prompt),
        "neg": node("CLIPTextEncode", clip=["clip", 0], text=negative),
        "encoded": node("VAEEncode", pixels=["image", 0], vae=["vae", 0]),
        "latent": node("SetLatentNoiseMask", samples=["encoded", 0], mask=["mask", 0]),
        "sample": node("KSampler", model=["unet", 0], positive=["pos", 0], negative=["neg", 0], latent_image=["latent", 0],
                       seed=seed, steps=32, cfg=4.5, sampler_name="er_sde", scheduler="simple", denoise=denoise),
        "decode": node("VAEDecode", samples=["sample", 0], vae=["vae", 0]),
        "save": node("SaveImage", images=["decode", 0], filename_prefix="date-receipt/outfit"),
    }


def main():
    config_path = Path(sys.argv[1]).resolve()
    cfg = json.loads(config_path.read_text(encoding="utf8"))
    art = config_path.parent.parent
    master = Image.open(art / cfg["master"]).convert("RGB")
    out = art / cfg["output"]
    out.mkdir(parents=True, exist_ok=True)

    # White is repainted; the head outline is kept.
    mask = Image.new("L", master.size, 255)
    ImageDraw.Draw(mask).polygon([tuple(p) for p in cfg["head"]], fill=0)
    if "hair" in cfg:
        kept = hair_only(master, Image.eval(mask, lambda v: 255 - v), cfg["hair"])
        mask = Image.eval(kept, lambda v: 255 - v)
    mask.save(out / "mask.png")
    image_name = upload(master, f"{config_path.stem}.png")
    mask_name = upload(mask.convert("RGB"), f"{config_path.stem}-mask.png")
    blend = mask.filter(ImageFilter.GaussianBlur(1.2 if "hair" in cfg else 3))

    for key in sys.argv[2:] or cfg["outfits"]:
        for take in range(cfg.get("takes", 3)):
            started = time.time()
            prompt = f'{cfg["character"]} {cfg["outfits"][key]} {cfg["scene"]}'
            painted = run(workflow(image_name, mask_name, prompt, cfg["negative"], cfg.get("seed", 1) + take * 100, cfg.get("denoise", 0.92)))
            Image.composite(painted, master, blend).save(out / f"{key}-{take + 1}.png")
            print(f"{key}-{take + 1}: {time.time() - started:.1f} s", flush=True)


if __name__ == "__main__":
    main()
