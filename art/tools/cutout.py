"""Remove the flat background from a character image.
Usage: python cutout.py <in.png> <out.webp> [head_bottom_y] [x,y ...]
Above head_bottom_y, gaps between hair strands are cleared too.
Each x,y is a point inside a closed gap, such as between an arm and the body."""
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

src, dst = sys.argv[1:3]
head = int(sys.argv[3]) if len(sys.argv) > 3 else 400
im = Image.open(src).convert("RGB")
a = np.asarray(im).astype(int)
h, w, _ = a.shape
near = np.abs(a - a[5, 5]).max(-1) < 14
seen = np.zeros((h, w), bool)
queue = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(0, x) for x in range(w)])
for point in sys.argv[4:]:
    px, py = map(int, point.split(","))
    if not near[py, px]:
        raise SystemExit(f"{point} is not background")
    queue.append((py, px))
while queue:
    y, x = queue.popleft()
    if 0 <= y < h and 0 <= x < w and near[y, x] and not seen[y, x]:
        seen[y, x] = True
        queue.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
seen[:head] |= near[:head]
alpha = Image.fromarray(np.where(seen, 0, 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
im.putalpha(alpha)
im.save(dst, quality=90)
