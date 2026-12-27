"""Keep how a line is spoken but give it a reference's timbre (Chatterbox voice conversion, MIT).
Usage: convert.py reference.wav in.wav out.wav [in out ...]
Output is 24 kHz and carries Chatterbox's inaudible AI watermark."""
import importlib.util
import sys
import types

import soundfile as sf
import torch

# The package's own __init__ pulls in the text-to-speech models and their extra dependencies; only conversion is needed here.
spec = importlib.util.find_spec("chatterbox")
package = types.ModuleType("chatterbox")
package.__path__ = list(spec.submodule_search_locations)
sys.modules["chatterbox"] = package
from chatterbox.vc import ChatterboxVC  # noqa: E402

torch.backends.cudnn.enabled = False  # one convolution fails in MIOpen on this AMD card
model = ChatterboxVC.from_local("E:/AI-Models/chatterbox", "cuda")
model.set_target_voice(sys.argv[1])
for a, b in zip(sys.argv[2::2], sys.argv[3::2]):
    wav = model.generate(a).squeeze(0).numpy()
    sf.write(b, wav, model.sr)
    print(f"{b}  {len(wav) / model.sr:.1f}s", flush=True)
