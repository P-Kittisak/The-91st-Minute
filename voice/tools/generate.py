"""Speak every line in voice/output/dub/todo.json. Usage: generate.py [shard of]"""
import json
import os
import re
import sys
import time

os.environ.update(HF_HUB_OFFLINE="1", TQDM_DISABLE="1")
import numpy as np
import soundfile as sf
import torch

from voxcpm import VoxCPM

ROOT = "E:/Project AI/date-receipt/voice/"
shard, of = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, 1)
jobs = json.load(open(ROOT + "output/dub/todo.json", encoding="utf-8"))[shard::of]
refs = json.load(open(ROOT + "refs/refs.json", encoding="utf-8"))
model = VoxCPM("E:/AI-Models/VoxCPM2/model", zipenhancer_model_path=None, enable_denoiser=False, optimize=False)
print("loaded", flush=True)
start, sound = time.time(), 0
for i, j in enumerate(jobs, 1):
    out = f"{ROOT}output/dub/takes/{j['id']}.{j['seed']}.wav"
    if os.path.exists(out):
        continue
    torch.manual_seed(j["seed"])
    ref = f"{ROOT}refs/{j['who']}.wav"
    letters = len(re.sub(r"[、。…？「」\s]", "", j["ja"]))
    wav = np.asarray(model.generate(text=j["ja"], prompt_wav_path=ref, prompt_text=refs[j["who"]], reference_wav_path=ref, max_len=int((letters * 0.45 + 5) * 6.25)), dtype=np.float32)
    sf.write(out + ".part", wav, model.tts_model.sample_rate, format="WAV")
    os.replace(out + ".part", out)
    sound += len(wav) / 48000
    print(f"{i}/{len(jobs)} {time.time() - start:.0f}s for {sound:.0f}s of sound", flush=True)
