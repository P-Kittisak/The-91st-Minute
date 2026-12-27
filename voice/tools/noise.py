"""Measure hiss: level in the pauses between words, and how it splits by frequency.
Usage: noise.py file.wav ..."""
import sys

import librosa
import numpy as np

print(f"{'file':34} {'speech':>7} {'pauses':>7} {'gap':>5}   pause level by band <1k 1-4k 4-8k 8-16k 16k+   | same bands while speaking")
for path in sys.argv[1:]:
    y, sr = librosa.load(path, sr=None)
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=480)) ** 2 / 2048 ** 2 * 8 / 3 * 2
    f = librosa.fft_frequencies(sr=sr, n_fft=2048)
    level = 10 * np.log10(S.sum(0) + 1e-12)
    # Digital silence at the padded end would hide the real floor.
    real = level > -95
    loud = np.percentile(level[real], 95)
    quiet = real & (level < np.percentile(level[real], 12))
    speak = level > loud - 12
    bands = [(0, 1000), (1000, 4000), (4000, 8000), (8000, 16000), (16000, 24000)]
    db = lambda m: " ".join(f"{10 * np.log10(S[(f >= a) & (f < b)][:, m].sum(0).mean() + 1e-12):6.1f}" for a, b in bands)
    print(f"{path.split('/')[-2] + '/' + path.split('/')[-1]:34} {loud:7.1f} {level[quiet].mean():7.1f} {loud - level[quiet].mean():5.1f}   {db(quiet)}   | {db(speak)}")
