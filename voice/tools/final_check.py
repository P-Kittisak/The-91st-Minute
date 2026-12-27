"""Check the published mp3s for noise, and Mina's for the crackle that steady.py takes out.
Usage: final_check.py [line ids]   (no ids = every file, about a minute)"""
import collections
import concurrent.futures as cf
import glob
import os
import sys

ROOT = "E:/Project AI/date-receipt/"
sys.path.insert(0, ROOT + "voice/tools")
sys.stdout.reconfigure(encoding="utf-8")
import librosa
import numpy as np

from quality import measure, problems, rumble
from steady import NEEDS, beyond, crackle, roughness


def one(path):
    name = os.path.basename(path)[:-4]
    y, _ = librosa.load(path, sr=48000)
    m = measure(y)
    m.update(rumble=rumble(y), peak=float(np.abs(y).max()), edge=float(max(np.abs(y[:240]).max(), np.abs(y[-240:]).max())), rough=roughness(y))
    bad = problems(m) + (["low hum"] if m["rumble"] > -60 else [])
    if name.split("-")[0] in NEEDS:
        bad += beyond(m["rough"])
    return name, m, bad


if __name__ == "__main__":
    files = [p for p in sorted(glob.glob(ROOT + "public/voice/*.mp3")) if len(sys.argv) < 2 or os.path.basename(p)[:-4] in sys.argv[1:]]
    with cf.ProcessPoolExecutor(10) as pool:
        rows = list(pool.map(one, files, chunksize=4))
    by = collections.defaultdict(list)
    for name, m, bad in rows:
        by[name.split("-")[0]].append(m)
    for who, ms in by.items():
        mid = lambda k: float(np.median([m[k] for m in ms]))
        print(f"{who:10} {len(ms):3} lines  hiss {mid('hiss'):.0f} (worst {min(m['hiss'] for m in ms):.0f})  low hum {mid('rumble'):.0f} (worst {max(m['rumble'] for m in ms):.0f})  "
              f"pauses {mid('floor'):.0f} (worst {max(m['floor'] for m in ms):.0f})  peak {max(m['peak'] for m in ms):.2f}  edge {max(m['edge'] for m in ms):.3f}  "
              f"crackle {np.median([crackle(m['rough']) for m in ms]):+.2f} (worst {max(crackle(m['rough']) for m in ms):+.2f}, {sum(bool(beyond(m['rough'])) for m in ms)} lines over a limit)")
    wrong = [(name, m, bad) for name, m, bad in rows if bad]
    for name, m, bad in wrong:
        print(name, bad, f"hum {m['hum']:.0f}  low hum {m['rumble']:.0f}  pauses {m['floor']:.0f}  {m['sec']:.1f} s  crackle {crackle(m['rough']):+.2f}")
    print(f"{len(wrong)} of {len(rows)} lines have a problem")
