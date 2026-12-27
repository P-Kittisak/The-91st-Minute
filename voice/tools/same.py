"""How much each file sounds like the same person as the first one (cosine of speaker embeddings; above ~0.86 is the same speaker).
Usage: same.py reference.wav file.wav ..."""
import sys

import librosa
import torch
from transformers import AutoFeatureExtractor, WavLMForXVector

PATH = "E:/AI-Models/wavlm-sv"
fx, model = AutoFeatureExtractor.from_pretrained(PATH), WavLMForXVector.from_pretrained(PATH).eval()


def embed(path):
    y, _ = librosa.load(path, sr=16000)
    with torch.no_grad():
        return torch.nn.functional.normalize(model(**fx(y, sampling_rate=16000, return_tensors="pt")).embeddings, dim=-1)[0]


ref = embed(sys.argv[1])
for p in sys.argv[2:]:
    print(f"same {float(ref @ embed(p)):.3f}  {p.split('/')[-1]}")
