"""Compare clips with a reference on everything an ear notices: speaker match, pitch, how much pitch moves, brightness, breath, pace.
Usage: compare.py reference.wav file.wav ..."""
import sys

import librosa
import numpy as np

from same import embed


def traits(path):
    y, sr = librosa.load(path, sr=24000)
    y, _ = librosa.effects.trim(y, top_db=35)
    y = y / np.sqrt((y ** 2).mean()) * 0.05
    f0, voiced, prob = librosa.pyin(y, fmin=120, fmax=700, sr=sr, hop_length=240, frame_length=1024)
    S = np.abs(librosa.stft(y, n_fft=1024, hop_length=240)) ** 2
    f = librosa.fft_frequencies(sr=sr, n_fft=1024)
    n = min(S.shape[1], len(voiced))
    S, v, p = S[:, :n], voiced[:n], f0[:n]
    V = S[:, v].mean(1)
    db = lambda a, b: 10 * np.log10(V[(f >= a) & (f < b)].sum() / V.sum() + 1e-9)
    harm = librosa.effects.harmonic(y)
    hnr = 10 * np.log10((harm ** 2).sum() / (((y - harm) ** 2).sum() + 1e-9))
    st = 12 * np.log2(p[v] / np.nanmedian(p[v]))
    mel = librosa.power_to_db(librosa.feature.melspectrogram(S=S[:, v], sr=sr, n_fft=1024, n_mels=40)).mean(1)
    return dict(hz=np.nanmedian(p[v]), move=np.nanstd(st), centroid=float((V * f).sum() / V.sum()), mid=db(1000, 3000), hi=db(3000, 8000), hnr=hnr, sec=len(y) / sr, voiced=v.mean() * 100, tone=mel - mel.mean())


ref, _ = embed(sys.argv[1])
R = traits(sys.argv[1])
print(f"{'clip':26} same  tone-gap    Hz  move centroid  1-3k   3-8k   hnr  voiced   sec")
for p in sys.argv[1:]:
    t, (e, _) = traits(p), embed(p)
    gap = np.sqrt(((t["tone"] - R["tone"]) ** 2).mean())
    print(f"{'/'.join(p.split('/')[-2:]):26} {float(ref @ e):.2f}   {gap:5.1f}   {t['hz']:4.0f}  {t['move']:4.1f}   {t['centroid']:5.0f}  {t['mid']:5.1f}  {t['hi']:5.1f}  {t['hnr']:4.1f}   {t['voiced']:3.0f}%   {t['sec']:4.1f}")
