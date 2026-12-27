"""Build the game's sprites: outfit + repairs + face -> transparent webp in public/art/sprites.

Usage: python compose.py <who> [outfit ...]     (settings: art/characters/<who>-sprites.json)

Every outfit is one opaque picture on a flat backdrop. Finished repairs (repair.py) are laid over it first,
then the backdrop is removed (matte.py), and last each face is set into the same head.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from matte import backdrop, matte
from repair import even_skin, patch

ART = Path(__file__).resolve().parent.parent
SPRITES = ART.parent / "public" / "art" / "sprites"


def picture(path):
    return Image.open(ART / path).convert("RGB")


def polygon(size, points, blur=0):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon([tuple(p) for p in points], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m


def grown(points, by):
    cx, cy = (sum(p[i] for p in points) / len(points) for i in (0, 1))
    return [(cx + (x - cx) * by, cy + (y - cy) * by) for x, y in points]


def widen(im, side):
    """More room left and right, for a sleeve that the frame had cut off."""
    out = Image.new("RGB", (im.width + 2 * side, im.height), im.getpixel((5, 5)))
    out.paste(im, (side, 0))
    return out


def dressed(o):
    """The outfit with its repairs, and how far it was widened."""
    im, side = picture(o["image"]), 0
    for step in o.get("repairs", []):
        if isinstance(step, dict):
            side = step["side"]
            im = widen(im, side)
        else:
            im = patch(im, *step)
    for x0, y0, x1, y1 in o.get("wipe", []):  # a stray stroke beside the hair
        im.paste(im.getpixel((5, 5)), (x0, y0, x1, y1))
    return im, side


def build(who, outfit, cfg, faces=None):
    o = cfg["outfits"][outfit]
    base, side = dressed(o)
    shift = lambda pts: [(x + side, y) for x, y in pts]
    if "tint" in o:  # skin of the hands repainted in another tone than the face
        base = tint(base, o["tint"])
    master = np.asarray(picture(cfg["outfits"]["work"]["image"]))
    colours = [backdrop(np.asarray(base).astype(np.float32))]
    if outfit != "work":  # the head still stands on the backdrop of the first picture
        colours.append(backdrop(master.astype(np.float32)))
    # Gaps low in the hair may be covered by the clothes of another outfit.
    pixels = np.asarray(base)
    shared = [(x, y) for x, y in shift(cfg.get("gaps", [])) if pixels[y - 5:y + 6, x - 5:x + 6].min(-1).max() > 196]
    clean, alpha = matte(base, colours, shared + [tuple(g) for g in o.get("gaps", [])], [tuple(s) for s in o.get("solid", [])],
                         [(x0 + side, y0, x1 + side, y1) for x0, y0, x1, y1 in o.get("pale", [])], o.get("closed", True))
    # Wide enough to take in everything that differs between faces, but it stops at the jaw: the neck belongs to the outfit.
    wide = polygon(base.size, shift(grown(cfg["face"], 1.2)), 4)
    jaw = polygon((base.width * 4, base.height * 4), [(x * 4, y * 4) for x, y in shift(cfg["jaw"])]).resize(base.size, Image.LANCZOS)
    area = Image.fromarray(np.minimum(np.asarray(wide), np.asarray(jaw)))
    made = {}
    for face, src in cfg["faces"].items():
        if faces and face not in faces:
            continue
        head = even_skin(picture(src), cfg["nose"]) if "nose" in cfg else picture(src)
        head = widen(head, side) if side else head
        out = Image.composite(head, clean, area)
        if "mole" in cfg:
            x, y, r = cfg["mole"]["at"]
            dot = Image.new("L", base.size, 0)
            ImageDraw.Draw(dot).ellipse((x + side - r, y - r, x + side + r, y + r), fill=255)
            spot = picture(cfg["mole"]["from"])
            out = Image.composite(widen(spot, side) if side else spot, out, dot.filter(ImageFilter.GaussianBlur(1.5)))
        out.putalpha(alpha)
        made[face] = out
    return made


def tint(im, rule):
    """Bring hands to the skin tone of the face. Light skin moves from one tone to the other, its shadow stays."""
    a = np.asarray(im).astype(np.float32)
    was, now, shade = (np.array(rule[k], np.float32) for k in ("from", "to", "shade"))
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    skin = (r > 120) & (r - g > 18) & (r - g < 90) & (g - b > 4) & (g - b < 60)
    area = np.zeros(skin.shape, bool)
    for pts in rule["areas"]:
        area |= np.asarray(polygon(im.size, pts)) > 0
    lit = np.clip((a.mean(-1) - shade.mean()) / (was.mean() - shade.mean()), 0, 1)[..., None]
    moved = a * (1 + lit * (now / was - 1))
    k = Image.fromarray(((skin & area) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    k = np.asarray(k).astype(np.float32)[..., None] / 255
    return Image.fromarray((a * (1 - k) + moved * k).clip(0, 255).round().astype("uint8"))


def main():
    who = sys.argv[1]
    cfg = json.loads((ART / "characters" / f"{who}-sprites.json").read_text(encoding="utf8"))
    SPRITES.mkdir(parents=True, exist_ok=True)
    for outfit in sys.argv[2:] or cfg["outfits"]:
        made = build(who, outfit, cfg)
        for face, im in made.items():
            im.save(SPRITES / f"{who}-{outfit}-{face}.webp", quality=90, exact=True)
        print(f"{who} {outfit}: {len(made)} faces, {im.size}")


if __name__ == "__main__":
    main()
