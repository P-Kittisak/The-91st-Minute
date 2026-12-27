"""Trim, level and encode the best take of every line into public/voice. Usage: publish.py"""
import concurrent.futures as cf
import glob
import json
import os
import subprocess

import librosa
import numpy as np
import soundfile as sf

from quality import clean_low, measure, trim
from steady import NEEDS

ROOT = "E:/Project AI/date-receipt/"
DUB = ROOT + "voice/output/dub/"
FFMPEG = glob.glob("C:/Users/User/AppData/Local/Microsoft/WinGet/Packages/*FFmpeg*/*/bin/ffmpeg.exe")[0]


def level(y, sr=48000):
    """One steady gain per clip: no compressor, so pauses stay as quiet as they were recorded."""
    f = sr // 50
    r = np.array([np.sqrt((y[i:i + f] ** 2).mean()) for i in range(0, max(1, len(y) - f), f)])
    talk = r[r > r.max() * 0.1]
    return y * min(0.11 / np.sqrt((talk ** 2).mean()), 0.89 / np.abs(y).max())


def publish(r):
    if r["id"].split("-")[0] in NEEDS:
        y, _ = librosa.load(f"{DUB}fixed/{r['take']}.wav", sr=48000)  # already trimmed and repaired by rough.py
    else:
        y, _ = librosa.load(f"{DUB}takes/{r['take']}.wav", sr=48000)
        y = clean_low(y if r["whole"] else trim(y, measure(y)))
    y = level(y)
    wav = f"{DUB}final/{r['id']}.wav"
    sf.write(wav, y, 48000, subtype="PCM_16")
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-ar", "44100", "-b:a", "80k", f"{ROOT}public/voice/{r['id']}.mp3"], check=True)
    return len(y) / 48000


if __name__ == "__main__":
    best = json.load(open(DUB + "best.json", encoding="utf-8"))
    os.makedirs(ROOT + "public/voice", exist_ok=True)
    os.makedirs(DUB + "final", exist_ok=True)
    with cf.ProcessPoolExecutor(8) as pool:
        secs = list(pool.map(publish, best.values(), chunksize=4))
    for p in glob.glob(ROOT + "public/voice/*.mp3"):
        if os.path.basename(p)[:-4] not in best:
            os.remove(p)
    print(f"{len(secs)} lines, {sum(secs) / 60:.1f} minutes, {sum(os.path.getsize(p) for p in glob.glob(ROOT + 'public/voice/*.mp3')) / 1e6:.1f} MB")
