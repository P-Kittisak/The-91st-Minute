"""Draw closed eyelids as a transparent overlay that fits every face and outfit.
Usage: python eyelids.py <who>     (settings: "lids" in art/characters/<who>-sprites.json)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ART = Path(__file__).resolve().parent.parent
SPRITES = ART.parent / "public" / "art"
S = 4  # drawn large, then reduced for smooth lines


def curve(a, b, c, n=40):
    t = np.linspace(0, 1, n)[:, None]
    a, b, c = (np.array(p, float) for p in (a, b, c))
    return (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c


def main():
    who = sys.argv[1]
    cfg = json.loads((ART / "characters" / f"{who}-sprites.json").read_text(encoding="utf8"))
    base = Image.open(ART / cfg["faces"]["neutral"]).convert("RGB")
    out = Image.new("RGBA", (base.width * S, base.height * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    for eye in cfg["lids"]:
        x, y = eye["skin"]
        skin = tuple(int(v) for v in np.median(np.asarray(base)[y - 3:y + 4, x - 3:x + 4].reshape(-1, 3), axis=0))
        d.polygon([(px * S, py * S) for px, py in eye["cover"]], fill=(*skin, 255))
        # The lash line is thickest in the middle and tapers to both ends.
        pts = curve(*eye["lash"]) * S
        for i, (px, py) in enumerate(pts):
            r = (0.7 + 1.5 * np.sin(np.pi * i / (len(pts) - 1))) * S
            d.ellipse((px - r, py - r, px + r, py + r), fill=(*cfg["lashColor"], 255))
        outward = eye["outward"]
        for k in (0.12, 0.26, 0.4) if outward < 0 else (0.88, 0.74, 0.6):
            px, py = pts[int(k * (len(pts) - 1))]
            d.line((px, py, px + outward * 5 * S, py + 5 * S), fill=(*cfg["lashColor"], 255), width=int(1.6 * S))
    out.resize(base.size, Image.LANCZOS).save(SPRITES / f"lids-{who}.webp", quality=92)


if __name__ == "__main__":
    main()
