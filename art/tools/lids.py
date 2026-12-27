"""Draw closed eyes for every face: one small picture per expression in public/art/lids.

The eye is filled with the skin around it, the lash line is a clean curve, and whatever stood in front of the eye
(fringe, glasses, a mole) is put back on top. Settings: "lids" in art/characters/<who>-sprites.json.

Usage: python lids.py [who ...]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ART = Path(__file__).resolve().parent.parent
OUT = ART.parent / "public" / "art" / "lids"
S = 6
SHUT = {("khwankhao", "laugh"), ("jane", "laugh")}  # these laugh with closed eyes already

# What may lie across an eye, by colour.
FRONT = {
    "rin": lambda r, g, b: (b - r > 40) & (g - r > 18),
    "mina": lambda r, g, b: (r - b > 95) & (r - g > 85),
    "khwankhao": lambda r, g, b: (r - b > 52) & (r - g > 14) & (r - g < 75) & (r > 120),
    "jane": lambda r, g, b: (r < 125) & (r - g > 22) & (r - b > 12),
    "nuan": lambda r, g, b: (r > 135) & (b - g > 7) & (r - g > 3) & (r - g < 34) & (np.abs(r - b) < 24),
}


def around(points, by):
    cx, cy = (sum(p[i] for p in points) / len(points) for i in (0, 1))
    return [(cx + (x - cx) * by, cy + (y - cy) * by) for x, y in points]


def area(size, points):
    m = Image.new("L", (size[0] * 4, size[1] * 4), 0)
    ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in points], fill=255)
    return np.asarray(m.resize(size, Image.LANCZOS)).astype(np.float32) / 255


def curve(a, b, c, n=48):
    t = np.linspace(0, 1, n)[:, None]
    a, b, c = (np.array(p, float) for p in (a, b, c))
    return (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c


def lashes(size, eye, colour):
    """The closed lid's edge: thin at the nose, fuller outside, with three short lashes at the outer corner."""
    im = Image.new("L", (size[0] * S, size[1] * S), 0)
    d = ImageDraw.Draw(im)
    pts = curve(*eye["lash"])
    out = eye["outward"]
    n = len(pts) - 1
    for i, (x, y) in enumerate(pts):
        k = i / n if out > 0 else 1 - i / n  # 0 at the nose, 1 at the outer corner
        w = (.55 + 1.25 * k ** .8) * min(1, 9 * min(k + .06, 1.06 - k))
        d.ellipse([(x - w) * S, (y - w) * S, (x + w) * S, (y + w) * S], fill=255)
    for k, length in ((.97, 6.2), (.84, 5), (.7, 3.8)):
        x, y = pts[round(k * n) if out > 0 else round((1 - k) * n)]
        ex, ey = x + out * length * .82, y + length * .62
        d.polygon([((x - .9) * S, (y - .5) * S), ((x + .9) * S, (y - .5) * S), (ex * S, ey * S)], fill=255)
    return np.asarray(im.resize(size, Image.LANCZOS)).astype(np.float32) / 255


def moved(points, x0, y0):
    return [(x - x0, y - y0) for x, y in points]


def closed(im, who, eyes, colour, moles=()):
    """Only the band around the eyes is worked on; the result is as large as the picture."""
    xs, ys = zip(*(p for e in eyes for p in e["cover"]))
    x0, y0, x1, y1 = min(xs) - 45, min(ys) - 45, max(xs) + 45, max(ys) + 45
    band = band_closed(im.crop((x0, y0, x1, y1)), who, [dict(e, cover=moved(e["cover"], x0, y0), lash=moved(e["lash"], x0, y0)) for e in eyes],
                       colour, [(x - x0, y - y0, r) for x, y, r in moles])
    out = Image.new("RGBA", im.size, (*colour, 0))
    out.paste(band, (x0, y0))
    return out


def band_closed(im, who, eyes, colour, moles):
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    size = im.size
    done, cover = a.copy(), np.zeros(a.shape[:2], np.float32)
    front = nd.binary_opening(FRONT[who](r, g, b), iterations=1)
    # Fringe and glasses run on past the eye; an iris of the same colour does not.
    eyes_only = np.max([area(size, around(e["cover"], 1.0 if who == "jane" else 1.12)) for e in eyes], axis=0) > .5
    if who == "jane":
        front &= ~eyes_only  # her lashes have the colour of her hair, and no hair crosses her eyes
    parts, k = nd.label(front)
    beyond = np.concatenate([[False], nd.sum(front & ~eyes_only, parts, np.arange(1, k + 1)) > 12]) if k else np.zeros(1, bool)
    front = beyond[parts]
    line = a.max(-1) < 120
    for eye in eyes:
        core = area(size, around(eye["cover"], 1.12))
        zone = area(size, around(eye["cover"], 1.34)) > .5
        # Skin close to the eye that is neither line, white, iris nor hair.
        light = a.min(-1) > (105 if who == "mina" else 200)
        skin = light & (r - b > (30 if who == "mina" else 9)) & (r - g > 5) & ~nd.binary_dilation(line | front, iterations=2) & (core < .5)
        near = area(size, around(eye["cover"], 1.9)) > .5
        w = (skin & near).astype(np.float32)
        fill, weight = np.zeros_like(a), np.zeros(a.shape[:2], np.float32)
        for sigma, share in ((5, 1.0), (11, .15), (24, .02)):
            k = nd.gaussian_filter(w, sigma) * share
            weight += k
            for c in range(3):
                fill[..., c] += nd.gaussian_filter(a[..., c] * w, sigma) * share
        fill /= np.maximum(weight, 1e-6)[..., None]
        # A lid is a touch darker than the cheek.
        fill *= np.array([.985, .965, .96], np.float32)
        dark = nd.binary_dilation(line | (a.max(-1) - a.min(-1) < 26), iterations=2)
        mask = np.maximum(core, (zone & dark).astype(np.float32))
        # Hair in front stays, with its own dark edge; lash ink next to it does not.
        hair = front & (nd.uniform_filter(front.astype(np.float32), 5) > .45)
        hair |= nd.binary_dilation(hair, iterations=2) & line & ~nd.binary_erosion(line, iterations=2) & (nd.uniform_filter(line.astype(np.float32), 9) < .33)
        mask *= 1 - np.clip(nd.gaussian_filter(hair.astype(np.float32), .7) * 1.35, 0, 1)
        mask = nd.gaussian_filter(mask, 1.1)
        done = done * (1 - mask[..., None]) + fill * mask[..., None]
        ink = lashes(size, eye, colour) * (1 - np.clip(nd.gaussian_filter(hair.astype(np.float32), .5), 0, 1))
        done = done * (1 - ink[..., None]) + np.array(colour, np.float32) * ink[..., None]
        cover = np.maximum(cover, np.maximum(mask, ink))
    alpha = np.clip(cover * 3, 0, 1)
    for x, y, rad in moles:
        yy, xx = np.mgrid[:size[1], :size[0]]
        alpha *= np.hypot(xx - x, yy - y) > rad
    # Where the overlay is partly clear its colour must already be the finished one.
    out = Image.fromarray(done.clip(0, 255).round().astype("uint8"))
    out.putalpha(Image.fromarray((alpha * 255).round().astype("uint8")))
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for who in sys.argv[1:] or ("rin", "mina", "khwankhao", "jane", "nuan"):
        cfg = json.loads((ART / "characters" / f"{who}-sprites.json").read_text(encoding="utf8"))
        moles = [cfg["mole"]["at"]] if "mole" in cfg else []
        for face, src in cfg["faces"].items():
            if (who, face) in SHUT:
                continue
            closed(Image.open(ART / src), who, cfg["lids"], tuple(cfg["lashColor"]), moles).save(OUT / f"{who}-{face}.webp", quality=90, exact=True)
        print(who)


if __name__ == "__main__":
    main()
