"""How much each file sounds like the same person as the first one, using a speaker-recognition model (ECAPA).
Usage: same.py reference.wav file.wav ...      Higher is closer; see docs/PROGRESS.md for the pass mark."""
import sys

import librosa
import numpy as np
import torch
from speechbrain.lobes.features import Fbank
from speechbrain.lobes.models.ECAPA_TDNN import ECAPA_TDNN

PATH = "E:/AI-Models/ecapa/embedding_model.ckpt"
net = ECAPA_TDNN(80, channels=[1024, 1024, 1024, 1024, 3072], kernel_sizes=[5, 3, 3, 3, 1], dilations=[1, 2, 3, 4, 1], attention_channels=128, lin_neurons=192)
net.load_state_dict(torch.load(PATH, map_location="cpu", weights_only=True))
net.eval()
fbank = Fbank(n_mels=80)


def embed(path):
    y, _ = librosa.load(path, sr=16000)
    y, _ = librosa.effects.trim(y, top_db=35)
    with torch.no_grad():
        f = fbank(torch.tensor(y)[None])
        return torch.nn.functional.normalize(net(f - f.mean(1, keepdim=True)).flatten(), dim=0), y


def pitch(y):
    f0, voiced, _ = librosa.pyin(y / np.abs(y).max(), fmin=120, fmax=600, sr=16000)
    return np.nanmedian(f0) if voiced.any() else 0


if __name__ == "__main__":
    ref, y = embed(sys.argv[1])
    print(f"reference {pitch(y):.0f}Hz")
    for p in sys.argv[2:]:
        e, y = embed(p)
        print(f"same {float(ref @ e):.2f}  {pitch(y):4.0f}Hz  {'/'.join(p.split('/')[-2:])}")
