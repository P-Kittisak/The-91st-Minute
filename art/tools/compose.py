"""Build the game's sprites: outfit + face -> transparent webp in public/art/sprites.

Usage: python compose.py <who> [outfit ...]     (settings: art/characters/<who>-sprites.json)
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ART = Path(__file__).resolve().parent.parent
SPRITES = ART.parent / "public" / "art" / "sprites"


def background(image, head_bottom, gaps):
    """True where the flat backdrop shows, including closed gaps such as beside an arm."""
    a = np.asarray(image).astype(int)
    h, w, _ = a.shape
    near = np.abs(a - a[5, 5]).max(-1) < 14
    seen = np.zeros((h, w), bool)
    queue = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(0, x) for x in range(w)])
    for x, y in gaps:
        if not near[y, x]:
            raise SystemExit(f"gap {x},{y} is not background")
        queue.append((y, x))
    while queue:
        y, x = queue.popleft()
        if 0 <= y < h and 0 <= x < w and near[y, x] and not seen[y, x]:
            seen[y, x] = True
            queue.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    seen[:head_bottom] |= near[:head_bottom]
    return seen


def main():
    who = sys.argv[1]
    cfg = json.loads((ART / "characters" / f"{who}-sprites.json").read_text(encoding="utf8"))
    SPRITES.mkdir(parents=True, exist_ok=True)
    mole = cfg.get("mole")
    for outfit in sys.argv[2:] or cfg["outfits"]:
        o = cfg["outfits"][outfit]
        base = Image.open(ART / o["image"]).convert("RGB")
        # The cut-out comes from the outfit alone, so the outline is identical for every face.
        cut = background(base, cfg["headBottom"], o.get("gaps", []))
        alpha = Image.fromarray(np.where(cut, 0, 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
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
