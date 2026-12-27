"""Speak a list of lines with VoxCPM2.
Usage: E:/AI-Models/VoxCPM2/.venv/Scripts/python.exe say.py jobs.json
Each job: {"out", "text", "seed", "style"?, "ref"?, "refText"?, "cfg"?, "steps"?}
style alone designs a new voice; ref keeps an existing one, and refText (what ref says) copies it most closely."""
import json
import os
import sys
import time

os.environ.update(HF_HUB_OFFLINE="1", TQDM_DISABLE="1")
import numpy as np
import soundfile as sf
import torch

from voxcpm import VoxCPM

jobs = json.load(open(sys.argv[1], encoding="utf-8"))
t = time.time()
# torch.compile needs triton, which the AMD Windows build does not support.
model = VoxCPM("E:/AI-Models/VoxCPM2/model", zipenhancer_model_path=None, enable_denoiser=False, optimize=False)
rate = model.tts_model.sample_rate
print(f"loaded in {time.time() - t:.0f}s on {next(model.tts_model.parameters()).device}, {rate} Hz", flush=True)
for j in jobs:
    t = time.time()
    torch.manual_seed(j.get("seed", 1))
    text = f"({j['style']}){j['text']}" if j.get("style") else j["text"]
    close = {"prompt_wav_path": j["ref"], "prompt_text": j["refText"]} if j.get("refText") else {}
    wav = model.generate(text=text, reference_wav_path=j.get("ref"), cfg_value=j.get("cfg", 2.0), inference_timesteps=j.get("steps", 10), **close)
    wav = np.asarray(wav, dtype=np.float32)
    os.makedirs(os.path.dirname(j["out"]) or ".", exist_ok=True)
    sf.write(j["out"], wav, rate)
    print(f"{j['out']}  {len(wav) / rate:.1f}s of sound in {time.time() - t:.1f}s  peak {np.abs(wav).max():.2f}  vram {torch.cuda.max_memory_allocated() / 2**30:.1f}G", flush=True)
