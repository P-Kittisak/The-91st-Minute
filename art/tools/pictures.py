"""Put the corrected special pictures and backgrounds into the game.

Usage: python pictures.py     Each entry: file in public/art -> corrected picture, then repairs (repair.py) laid over it.
Pictures that are not listed here went into the game as they were generated.
"""
from pathlib import Path

from PIL import Image

from repair import ART, OUT, patch

PUBLIC = ART.parent / "public" / "art"
DONE = {
    "cg/rin-blue": ("cg-rin-blue.png",),
    "cg/rin-black": ("cg-rin-black.png",),
    "cg/mina-pink": ("cg-mina-pink.png",),
    "cg/mina-blue": ("cg-mina-blue.png",),
    "cg/khwankhao-blue": ("cg-khwankhao-blue.png",),
    "cg/nuan-blue": ("cg-nuan-blue.png",),
    "bg/beach": ("bg-beach.png",),
    "bg/rooftop": ("bg-rooftop.png",),
    "bg/pier": (ART / "output/bg-pier/bg-pier-500.png", ("bg-pier-deck", 1)),
}


def main():
    for name, (source, *repairs) in DONE.items():
        im = Image.open(OUT / source if isinstance(source, str) else source).convert("RGB")
        for r in repairs:
            im = patch(im, *r)
        im.save(PUBLIC / f"{name}.webp", quality=90, method=6)
        print(name, im.size, (PUBLIC / f"{name}.webp").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
