"""Trim silence at both ends and set one steady gain per clip (no compressor, so pauses stay quiet).
Usage: level.py in.wav out.wav [in out ...]"""
import sys

import numpy as np
import soundfile as sf

for a, b in zip(sys.argv[1::2], sys.argv[2::2]):
    y, sr = sf.read(a)
    y = y.mean(1) if y.ndim > 1 else y
    f = sr // 50
    r = np.array([np.sqrt((y[i:i + f] ** 2).mean()) for i in range(0, len(y) - f, f)])
    loud = np.where(r > r.max() * 0.012)[0]
    y = y[max(0, loud[0] - 3) * f:(loud[-1] + 9) * f]
    voiced = r[r > r.max() * 0.1]
    y = y * min(0.11 / np.sqrt((voiced ** 2).mean()), 0.89 / np.abs(y).max())
    n = int(sr * 0.02)
    y[:n] *= np.linspace(0, 1, n)
    y[-n * 3:] *= np.linspace(1, 0, n * 3)
    sf.write(b, y, sr, subtype="PCM_16")
