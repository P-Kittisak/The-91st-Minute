"""Find single frames that differ from both neighbours, such as one shot before its picture was ready.
Usage: python trailer/flicker.py      Exits with 1 when any is found."""
import concurrent.futures as cf
import glob
from pathlib import Path

import numpy as np
from PIL import Image


def small(p):
    im = Image.open(p)
    im.draft("RGB", (240, 135))
    return np.asarray(im.convert("RGB").resize((96, 54), Image.BOX), np.int16)


files = sorted(glob.glob(str(Path(__file__).parent / "output/frames/*.jpg")))
with cf.ThreadPoolExecutor(8) as ex:
    f = np.stack(list(ex.map(small, files)))
step = np.abs(np.diff(f, axis=0)).mean((1, 2, 3))
skip = np.abs(f[2:] - f[:-2]).mean((1, 2, 3))
odd = [i + 1 for i in range(len(skip)) if min(step[i], step[i + 1]) > 1.2 and skip[i] < .6 * min(step[i], step[i + 1])]
print(len(files), "frames, flickers at", odd)
raise SystemExit(bool(odd))
