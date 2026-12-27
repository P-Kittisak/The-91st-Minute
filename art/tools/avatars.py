"""Cut the round chat pictures out of the finished sprites, using the eyelid overlay to find each face.
Usage: python avatars.py [preview.png]   (run from the project root)"""
import sys

from PIL import Image

BACK = {"rin": "#a9d3ee", "mina": "#ffc7b0", "khwankhao": "#cfe0c4", "jane": "#e3c3c8", "nuan": "#d3c8ea"}
SIZE = 192
made = []
for who, colour in BACK.items():
    sprite = Image.open(f"public/art/sprites/{who}-date-smile.webp").convert("RGBA")
    x0, y0, x1, y1 = Image.open(f"public/art/lids-{who}.webp").convert("RGBA").getbbox()
    print(who, sprite.size, (x0, y0, x1, y1))
    side = round((x1 - x0) * 2.7)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    left, top = cx - side // 2, cy - round(side * 0.53)
    out = Image.new("RGBA", (side, side), colour)
    # Paste through a clear canvas so a crop past the sprite's edge stays the back colour.
    layer = Image.new("RGBA", (side, side))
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
