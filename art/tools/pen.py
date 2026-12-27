"""Drawing by hand in code: smooth filled shapes, pen lines that thin out at both ends, and flat areas that change colour under their lines."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.interpolate import PchipInterpolator, splev, splprep

ART = Path(__file__).resolve().parent.parent
S = 4


def original(path):
    return Image.open(ART / "output" / path).convert("RGB")


def traced(size, points):
    """A polygon as a soft-edged mask."""
    m = Image.new("L", (size[0] * S, size[1] * S), 0)
    ImageDraw.Draw(m).polygon([(x * S, y * S) for x, y in points], fill=255)
    return m.resize(size, Image.LANCZOS)


def bend(points, closed=False):
    """The same outline as a flowing curve through every point."""
    p = np.array(points, float)
    if closed:
        p = np.vstack([p, p[:1]])
    tck, _ = splprep(p.T, s=0, per=closed, k=min(3, len(p) - 1))
    return list(zip(*splev(np.linspace(0, 1, len(p) * 14), tck)))


def fill(im, points, colour, blur=0):
    m = traced(im.size, points)
    return Image.composite(Image.new("RGB", im.size, colour), im, m.filter(ImageFilter.GaussianBlur(blur)) if blur else m)


def stroke(im, points, width, colour=(16, 13, 16), ends=(.55, .55)):
    """A smooth pen line through the points. ends: how thick the line still is where it starts and stops (1 = full width)."""
    pts = np.array(points, float)
    t = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pts, axis=0).T))])
    u = np.linspace(0, t[-1], max(8, int(t[-1] * 4)))
    curve = np.stack([PchipInterpolator(t, pts[:, i])(u) for i in (0, 1)], 1)
    m = Image.new("L", (im.width * S, im.height * S), 0)
    d = ImageDraw.Draw(m)
    for k, (x, y) in enumerate(curve):
        a = k / (len(curve) - 1)
        end = ends[0] if a < .5 else ends[1]
        w = width / 2 * (end + (1 - end) * np.sin(np.pi * a))
        d.ellipse([(x - w) * S, (y - w) * S, (x + w) * S, (y + w) * S], fill=255)
    return Image.composite(Image.new("RGB", im.size, colour), im, m.resize(im.size, Image.LANCZOS))


def light(a):
    return a @ np.array([.299, .587, .114], np.float32)


def recolour(im, area, floor, new, ink):
    """Lay new flat colour under the pen lines of an area.

    floor: the darkest tone that still counts as colour; anything darker is pen and stays. new: a colour or a picture.
    Draw the area through the middle of the lines around it, then no seam can show."""
    a = np.asarray(im).astype(np.float32)
    top, pen = float(light(np.array(floor, np.float32))) * .97, float(light(np.array(ink, np.float32)))
    k = np.clip((top - light(a)) / (top - pen), 0, 1)[..., None]
    under = np.asarray(new).astype(np.float32) if isinstance(new, Image.Image) else np.broadcast_to(np.array(new, np.float32), a.shape)
    done = under * (1 - k) + np.where(k > .9, a, np.array(ink, np.float32)) * k
    m = np.asarray(traced(im.size, area)).astype(np.float32)[..., None] / 255
    return Image.fromarray((a * (1 - m) + done * m).clip(0, 255).round().astype("uint8"))
