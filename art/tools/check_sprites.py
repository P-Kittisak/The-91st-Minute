"""Look for missing clothes, holes, crumbs and pale fringes in the finished sprites.

Usage: python check_sprites.py [who ...]     Prints one line per outfit and exits with 1 when something is wrong.
A gap is fine when it is a real opening (between locks, an arm and the body, the legs); those are listed under "gaps"
in art/characters/<who>-sprites.json, so any other see-through spot inside the figure is reported.
The neck is one and the same in all outfits: "neck" lists the corners under the jaw that no collar reaches, and they have
to look like those of the first outfit. (A repaired collar once came with a neck half as wide again.)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from compose import ART, dressed
from matte import backdrop, distance

ROOT = Path(__file__).resolve().parent.parent.parent
FACES = ("neutral", "smile", "shy", "sad", "surprised", "annoyed", "laugh", "serious")


def holes(alpha):
    """See-through islands inside the figure: (x, y, size)."""
    lab, n = nd.label(alpha < 60)
    frame = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    size = nd.sum(alpha < 60, lab, np.arange(1, n + 1))
    at = nd.center_of_mass(alpha < 60, lab, np.arange(1, n + 1))
    return [(round(at[i][1]), round(at[i][0]), int(size[i])) for i in range(n) if i + 1 not in frame and size[i] >= 4]


def crumbs(alpha):
    """Solid islands that do not touch the figure."""
    lab, n = nd.label(alpha > 40, structure=np.ones((3, 3)))
    size = nd.sum(alpha > 40, lab, np.arange(1, n + 1))
    at = nd.center_of_mass(alpha > 40, lab, np.arange(1, n + 1))
    main = int(np.argmax(size))
    return [(round(at[i][1]), round(at[i][0]), int(size[i])) for i in range(n) if i != main and size[i] >= 12]


def fringe(a):
    """Bright, solid pixels on the outer edge that are far lighter than the drawing just inside: left-over backdrop."""
    alpha, rgb = a[..., 3], a[..., :3].astype(np.float32)
    pale = (rgb.min(-1) > 190) & (rgb.max(-1) - rgb.min(-1) < 40) & (alpha > 150)
    edge = nd.binary_dilation(alpha < 40, iterations=1) & pale
    inner = nd.minimum_filter(rgb.mean(-1) + (alpha < 200) * 255, 5)
    return int((edge & (rgb.mean(-1) - inner > 90)).sum())


def lost(source, alpha, colours):
    """Parts that are drawn in the picture but were cut away with the backdrop, such as a bite out of a collar: (x, y, size)."""
    far, _ = distance(source.astype(np.float32), colours)
    gone = nd.binary_opening((far > 26) & (alpha < 60), iterations=1)
    lab, n = nd.label(gone)
    size = nd.sum(gone, lab, np.arange(1, n + 1))
    at = nd.center_of_mass(gone, lab, np.arange(1, n + 1))
    # Stray dots out in the backdrop are meant to go; only pieces that belong to the figure count.
    figure = nd.binary_dilation(alpha > 150, iterations=4)
    touch = nd.maximum(figure, lab, np.arange(1, n + 1))
    return [(round(at[i][1]), round(at[i][0]), int(size[i])) for i in range(n) if size[i] >= 25 and touch[i]]


def faded(a, top):
    """Stretches of the figure's edge below the chin that have no dark outline, as where a new collar melted into the backdrop: (x, y, length)."""
    alpha, rgb = a[..., 3], a[..., :3].astype(np.float32)
    solid = alpha > 128
    edge = solid & nd.binary_dilation(~solid)
    edge[:int(top)] = False
    edge[-6:] = edge[:, :3] = edge[:, -3:] = False
    light = np.where(alpha > 90, rgb.mean(-1), 255)
    bare = edge & (nd.minimum_filter(light, 7) > 118)
    lab, n = nd.label(nd.binary_dilation(bare, iterations=1), structure=np.ones((3, 3)))
    size = nd.sum(bare, lab, np.arange(1, n + 1))
    at = nd.center_of_mass(bare, lab, np.arange(1, n + 1))
    return [(round(at[i][1]), round(at[i][0]), int(size[i])) for i in range(n) if size[i] >= 9]


def neck_off(first, a, boxes):
    """How far the corners between jaw and neck are from the first outfit: the worst strip of four rows, as a mean difference per pixel."""
    def flat(p):
        k = p[..., 3:].astype(np.float32) / 255
        return p[..., :3] * k + 128 * (1 - k)
    side = (a.shape[1] - first.shape[1]) // 2
    d = np.abs(flat(first) - flat(a[:, side:side + first.shape[1]])).mean(-1)
    return max(float(d[y:y + 4, x0:x1].mean()) for x0, y0, x1, y1 in boxes for y in range(y0, y1 - 3, 4))


def main():
    wrong = 0
    for who in sys.argv[1:] or ("rin", "mina", "khwankhao", "jane", "nuan"):
        cfg = json.loads((ART / "characters" / f"{who}-sprites.json").read_text(encoding="utf8"))
        head = backdrop(np.asarray(dressed(cfg["outfits"]["work"])[0]).astype(np.float32))
        for outfit in ("work", "date", "festival"):
            pics = {f: np.asarray(Image.open(ROOT / f"public/art/sprites/{who}-{outfit}-{f}.webp").convert("RGBA")) for f in FACES}
            base = pics["neutral"]
            notes = []
            if any(p.shape != base.shape for p in pics.values()):
                notes.append("sizes differ between faces")
            elif any(np.abs(p[..., 3].astype(int) - base[..., 3]).max() > 24 for p in pics.values()):
                notes.append("outlines differ between faces")
            source = np.asarray(dressed(cfg["outfits"][outfit])[0])
            if source.shape[:2] == base.shape[:2]:
                bites = lost(source, base[..., 3], [backdrop(source.astype(np.float32)), head])
                # "trimmed" lists loose tips that were looked at and may go.
                fine = cfg["outfits"][outfit].get("trimmed", [])
                bites = [b for b in bites if not any(abs(b[0] - x) < 12 and abs(b[1] - y) < 12 for x, y in fine)]
                if bites: notes.append(f"cut away {bites}")
            if outfit == "work":
                first = base
            elif (off := neck_off(first, base, cfg["neck"])) > 8:
                notes.append(f"neck differs from the first outfit by {off:.0f}")
            bare = faded(base, max(y for _, y in cfg["jaw"]) - 30)
            if bare: notes.append(f"no outline {bare}")
            body = [h for h in holes(base[..., 3]) if h[1] > 430]
            dots = crumbs(base[..., 3])
            pale = fringe(base)
            if dots: notes.append(f"loose bits {dots}")
            if pale > 60: notes.append(f"pale fringe {pale}px")
            print(f"{who:10}{outfit:9} size {base.shape[1]}x{base.shape[0]}  gaps below the head {body}  fringe {pale}  {'; '.join(notes) or 'ok'}")
            wrong += bool(notes)
    raise SystemExit(1 if wrong else 0)


if __name__ == "__main__":
    main()
