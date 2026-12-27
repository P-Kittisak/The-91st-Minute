"""Check spoken lines without ears: what Whisper hears, how far that is from the script, pitch, pace and silence.
Usage: check.py jobs.json"""
import difflib
import json
import re
import sys

import librosa
import numpy as np
import torch
from transformers import WhisperForConditionalGeneration, WhisperProcessor

PATH = "E:/AI-Models/whisper-large-v3-turbo"
jobs = json.load(open(sys.argv[1], encoding="utf-8"))
proc = WhisperProcessor.from_pretrained(PATH)
model = WhisperForConditionalGeneration.from_pretrained(PATH, dtype=torch.float16).to("cuda")
plain = lambda s: re.sub(r"[^ก-๙ぁ-んァ-ヶー一-龯]", "", s).replace("ๆ", "")
sys.stdout.reconfigure(encoding="utf-8")
for j in jobs:
    y, _ = librosa.load(j["out"], sr=16000)
    x = proc(y, sampling_rate=16000, return_tensors="pt").input_features.to("cuda", torch.float16)
    with torch.no_grad():
        ids = model.generate(x, language=j.get("lang", "th"), task="transcribe", max_new_tokens=200)
    heard = proc.batch_decode(ids, skip_special_tokens=True)[0].strip()
    match = difflib.SequenceMatcher(None, plain(j["text"]), plain(heard)).ratio()
    f0 = librosa.yin(y, fmin=80, fmax=500, sr=16000)
    rms = librosa.feature.rms(y=y)[0]
    n = min(len(f0), len(rms))
    voiced = f0[:n][(rms[:n] > 0.03) & (f0[:n] < 480)]
    f = np.median(voiced) if len(voiced) else 0
    spread = 12 * np.log2(np.percentile(voiced, 90) / np.percentile(voiced, 10)) if len(voiced) else 0
    loud = np.where(rms > 0.01)[0]
    trail = len(y) / 16000 - (loud[-1] * 512 / 16000 if len(loud) else 0)
    print(f"{j['out'].split('/')[-1]:26} match {match:.2f}  pitch {f:.0f}Hz spread {spread:.1f}st  {len(y) / 16000:.1f}s  {len(plain(j['text'])) / (len(y) / 16000):.0f}ch/s  tail {trail:.1f}s  | {heard}")
