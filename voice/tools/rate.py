"""Two listening-test models that give a voice clip the marks people would: NISQA (1-5 overall, and how coloured it sounds) and
Microsoft's DNSMOS (1-5 for the speech itself). Usage: rate.py file ..."""
import sys

sys.path.insert(0, "E:/AI-Models/voice-check/pkgs")
import librosa
import numpy as np

SIG = "E:/AI-Models/voice-check/models/dnsmos_sig_bak_ovr.onnx"
_net = None


def rate(y, sr=48000):
    global _net
    import onnxruntime
    import torch
    from torchmetrics.functional.audio.nisqa import non_intrusive_speech_quality_assessment as nisqa
    if _net is None:
        o = onnxruntime.SessionOptions()
        o.intra_op_num_threads = 1
        torch.set_num_threads(1)
        _net = onnxruntime.InferenceSession(SIG, o)
    y = np.asarray(y, np.float32) / (np.abs(y).max() + 1e-9) * 0.7
    marks = nisqa(torch.tensor(y[:sr * 12]), sr).tolist()
    y = librosa.resample(y, orig_sr=sr, target_sr=16000)
    n = int(9.01 * 16000)
    while len(y) < n:
        y = np.append(y, y)
    raw = np.mean([_net.run(None, {"input_1": y[k:k + n].astype(np.float32)[None]})[0][0][0] for k in range(0, len(y) - n + 1, 16000)])
    return dict(nisqa=marks[0], colour=marks[3], speech=float(np.polyval([-0.08397278, 1.22083953, 0.0052439], raw)))


if __name__ == "__main__":
    for path in sys.argv[1:]:
        print(f"{'/'.join(path.split('/')[-2:]):34}", {k: round(v, 2) for k, v in rate(librosa.load(path, sr=48000)[0]).items()})
