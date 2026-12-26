"""Build the game's sprites: outfit + face -> transparent webp in public/art/sprites.

Usage: python compose.py <who> [outfit ...]     (settings: art/characters/<who>-sprites.json)
       python compose.py --single <in.png> <out.webp> <head_bottom> <face x0,y0,x1,y1> [gap x,y ...]
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ART = Path(__file__).resolve().parent.parent
SPRITES = ART.parent / "public" / "art" / "sprites"


def inside(size, points):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon([tuple(p) for p in points], fill=255)
    return np.asarray(m) > 0


def backdrop(a):
    """Pixels that match the flat backdrop, sampled along the edges."""
    h, w, _ = a.shape
    spots = [a[y, x] for y in (5, h // 2, h - 6) for x in (5, w - 6)]
    return np.min([np.abs(a - s).max(-1) for s in spots], axis=0) < 14


def flood(near, gaps):
    h, w = near.shape
    seen = np.zeros((h, w), bool)
    queue = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(0, x) for x in range(w)])
    for x, y in gaps:
        ys, xs = np.nonzero(near[y - 15:y + 16, x - 15:x + 16])
        if not len(ys):
            raise SystemExit(f"gap {x},{y} is not background")
        queue.append((y - 15 + ys[len(ys) // 2], x - 15 + xs[len(xs) // 2]))
    while queue:
        y, x = queue.popleft()
        if 0 <= y < h and 0 <= x < w and near[y, x] and not seen[y, x]:
            seen[y, x] = True
            queue.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    return seen


def attached(solid):
    """Only what is joined to the body; specks left floating beside the hair are dropped."""
    h, w = solid.shape
    seen = np.zeros((h, w), bool)
    queue = deque([(h * 3 // 5, w // 2)])
    while queue:
        y, x = queue.popleft()
        if 0 <= y < h and 0 <= x < w and solid[y, x] and not seen[y, x]:
            seen[y, x] = True
            queue.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    if seen.mean() < 0.15:
        raise SystemExit("the body was not found in the middle of the picture")
    return seen


def background(image, face, head_bottom, gaps, head=None, master=None, pale_hair=False):
    """True where the backdrop shows. Loose strands are cleared above head_bottom, never inside the face.

    With head and master, everything inside the head outline is cut exactly like the master
    picture, because outfits are repainted below the neck only.
    """
    a = np.asarray(image).astype(int)
    near = backdrop(a)
    strands = np.zeros(near.shape, bool)
    source = np.asarray(master).astype(int) if master else a
    clean = np.abs(source - source[5, 5]).max(-1) < 14
    gap = clean
    if pale_hair:
        # Shine on pale hair is almost the backdrop's brightness, but violet-white instead of green-grey.
        close = np.abs(source - source[5, 5]).max(-1) < 9
        tint = Image.fromarray(((close & (source[..., 0] < source[..., 1])) * 255).astype("uint8"))
        # Opening removes single stray pixels, so only real gaps between strands are left.
        gap = np.asarray(tint.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5))) > 0
        gap &= clean
    strands[:head_bottom] = gap[:head_bottom]
    if head:
        zone = inside(image.size, head)
        near = np.where(zone, clean, near)
        # Along the seam the two backdrops are blended, so accept any pale grey there.
        edge = Image.fromarray((zone * 255).astype("uint8"))
        seam = np.asarray(edge.filter(ImageFilter.MaxFilter(21))) != np.asarray(edge.filter(ImageFilter.MinFilter(21)))
        near |= seam & (a.min(-1) > 205) & (a.max(-1) - a.min(-1) < 24)
        strands &= zone
    # A small margin protects the corners of the eyes and the jaw line.
    margin = Image.fromarray((inside(image.size, face) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(29))
    cut = (flood(near, gaps) | strands) & ~(np.asarray(margin) > 0)
    return ~attached(~cut)


def main():
    if sys.argv[1] == "--single":
        src, dst, bottom, box, *gaps = sys.argv[2:]
        x0, y0, x1, y1 = map(int, box.split(","))
        im = Image.open(src).convert("RGB")
        cut = background(im, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], int(bottom), [tuple(map(int, g.split(","))) for g in gaps])
        im.putalpha(Image.fromarray(np.where(cut, 0, 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7)))
        im.save(dst, quality=88)
        return
    who = sys.argv[1]
    cfg = json.loads((ART / "characters" / f"{who}-sprites.json").read_text(encoding="utf8"))
    SPRITES.mkdir(parents=True, exist_ok=True)
    mole = cfg.get("mole")
    for outfit in sys.argv[2:] or cfg["outfits"]:
        o = cfg["outfits"][outfit]
        base = Image.open(ART / o["image"]).convert("RGB")
        # The cut-out comes from the outfit alone, so the outline is identical for every face.
        master = Image.open(ART / cfg["outfits"]["work"]["image"]).convert("RGB")
        cut = background(base, cfg["face"], cfg["headBottom"], o.get("gaps", []), cfg["head"] if outfit != "work" else None, master, cfg.get("paleHair", False))
        alpha = Image.fromarray(np.where(cut, 0, 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
        solid = np.asarray(alpha).copy()
        for x0, y0, x1, y1 in cfg.get("keep", []):  # pale details such as a pearl
            solid[y0:y1, x0:x1] = np.maximum(solid[y0:y1, x0:x1], inside((x1 - x0, y1 - y0), [(w * (x1 - x0), h * (y1 - y0)) for w, h in ((.5, 0), (.85, .15), (1, .5), (.85, .85), (.5, 1), (.15, .85), (0, .5), (.15, .15))]) * 255)
        pixels = np.asarray(base).astype(int)
        for x0, y0, x1, y1 in o.get("erase", []):  # leftover backdrop beside the hair
            part = pixels[y0:y1, x0:x1]
            pale = (part.min(-1) > 200) & (part.max(-1) - part.min(-1) < 26)
            solid[y0:y1, x0:x1][pale] = 0
        alpha = Image.fromarray(solid)
        area = Image.new("L", base.size, 0)
        ImageDraw.Draw(area).polygon([tuple(p) for p in cfg["face"]], fill=255)
        area = area.filter(ImageFilter.GaussianBlur(4))
        for face, src in cfg["faces"].items():
            out = Image.composite(Image.open(ART / src).convert("RGB"), base, area)
            if mole:
                x, y, r = mole["at"]
                dot = Image.new("L", base.size, 0)
                ImageDraw.Draw(dot).ellipse((x - r, y - r, x + r, y + r), fill=255)
                out = Image.composite(Image.open(ART / mole["from"]).convert("RGB"), out, dot.filter(ImageFilter.GaussianBlur(1.5)))
            out.putalpha(alpha)
            out.save(SPRITES / f"{who}-{outfit}-{face}.webp", quality=88)
        print(f"{who} {outfit}: {len(cfg['faces'])} faces")


if __name__ == "__main__":
    main()
