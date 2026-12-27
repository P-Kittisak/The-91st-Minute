"""Cut the round chat pictures out of the finished sprites, using the closed eyes to find each face.
Usage: python avatars.py [preview.png]   (run from the project root)"""
import sys

from PIL import Image

BACK = {"rin": "#a9d3ee", "mina": "#ffc7b0", "khwankhao": "#cfe0c4", "jane": "#e3c3c8", "nuan": "#d3c8ea"}
SIZE = 192
made = []
for who, colour in BACK.items():
    sprite = Image.open(f"public/art/sprites/{who}-date-smile.webp").convert("RGBA")
    lids = Image.open(f"public/art/lids/{who}-smile.webp").convert("RGBA")
    x0, y0, x1, y1 = lids.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    side = (sprite.width - lids.width) // 2  # some outfits are wider than the head picture
    x0, x1 = x0 + side, x1 + side
    print(who, sprite.size, (x0, y0, x1, y1))
    size = round((x1 - x0) * 2.5)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    left, top = cx - size // 2, cy - round(size * 0.53)
    out = Image.new("RGBA", (size, size), colour)
    # Paste through a clear canvas so a crop past the sprite's edge stays the back colour.
    layer = Image.new("RGBA", (size, size))
    layer.paste(sprite, (-left, -top))
    out.alpha_composite(layer)
    out = out.convert("RGB").resize((SIZE, SIZE), Image.LANCZOS)
    out.save(f"public/art/avatars/{who}.webp", quality=88)
    made.append(out)
if len(sys.argv) > 1:
    sheet = Image.new("RGB", (SIZE * len(made), SIZE))
    for i, m in enumerate(made):
        sheet.paste(m, (i * SIZE, 0))
    sheet.save(sys.argv[1])
