"""How was it really read? Hears a line in kana only, piece by piece between the pauses, so a kanji cannot hide a wrong reading
(市場 as shijō instead of ichiba). judge.py uses it to pick the take that reads the line best. A mistake that every take makes
needs a person or an agent: spell that word in kana in script.json. The script's own readings come from a converter that is
sometimes wrong itself, so not every difference printed here is a mistake.
Usage: reading.py mina        (the chosen take of every line of a character)
       reading.py id ...      (every take of these lines)"""
import difflib
import json
import os
import re
import sys

import librosa
import numpy as np
import pykakasi
import torch
from transformers import WhisperForConditionalGeneration, WhisperProcessor

DUB = "E:/Project AI/date-receipt/voice/output/dub/"
WHISPER = "E:/AI-Models/whisper-large-v3-turbo"
kks = pykakasi.kakasi()
_model = None


def model():
    """Whisper, and the word pieces it may not use."""
    global _model
    if _model is None:
        proc = WhisperProcessor.from_pretrained(WHISPER)
        net = WhisperForConditionalGeneration.from_pretrained(WHISPER, dtype=torch.float16).to("cuda").eval()
        # Word pieces are spelled in bytes, each shown as one printable character; this maps them back.
        plain = [*range(33, 127), *range(161, 173), *range(174, 256)]
        back = {**{chr(b): b for b in plain}, **{chr(256 + n): b for n, b in enumerate(b for b in range(256) if b not in plain)}}
        spell = [bytes(back.get(c, 0) for c in proc.tokenizer.convert_ids_to_tokens(i)) for i in range(50257)]
        # Kana are E3 81-83 xx in UTF-8 and every common kanji begins with E4-E9, so these bytes can spell kana and nothing else.
        kana = {0xE3, *range(0x80, 0xC0)}
        ban = [i for i, b in enumerate(spell) if not set(b) <= kana or b"\xe3\x80\x8c" in b or b"\xe3\x80\x8d" in b]
        _model = proc, net, ban
    return _model


def pieces(y, sr=48000):
    """The line cut at every pause over 0.25 s."""
    e = np.sqrt(np.convolve(y ** 2, np.ones(960) / 960, "same"))[::480]
    on = np.flatnonzero(e > e.max() * 0.02)
    cut = [on[0], *[k for a, b in zip(on[:-1], on[1:]) if b - a > 25 for k in (a, b)], on[-1]]
    return [y[max(0, a * 480 - 4800):b * 480 + 4800] for a, b in zip(cut[::2], cut[1::2]) if b - a > 8]


@torch.no_grad()
def kana_heard(path):
    proc, net, ban = model()
    y, _ = librosa.load(path, sr=48000)
    ys = [librosa.resample(p, orig_sr=48000, target_sr=16000) for p in pieces(y)]
    x = proc(ys, sampling_rate=16000, return_tensors="pt").input_features.to("cuda", torch.float16)
    say = lambda x, **k: [t.strip() for t in proc.batch_decode(net.generate(x, language="ja", task="transcribe", max_new_tokens=60, suppress_tokens=ban, **k), skip_special_tokens=True)]
    out = say(x)
    for i, t in enumerate(out):
        if re.search(r"(.{1,4}?)\1{4,}", re.sub(r"[、。 ]", "", t)):  # it got stuck repeating itself
            out[i] = say(x[i:i + 1], no_repeat_ngram_size=3)[0]
    return " ".join(out)


def sound(s):
    """Hiragana as pronounced: long vowels alike, particles as said."""
    s = "".join(x["hira"] for x in kks.convert(s))
    s = re.sub(r"[^ぁ-ん]", "", s.replace("わたし", "あたし").replace("づ", "ず").replace("を", "お"))
    s = re.sub(r"(?<=[おこそとのほもよろごぞどぼぽょ])う", "お", s)
    return re.sub(r"(?<=[えけせてねへめれげぜでべぺ])い", "え", s).replace("は", "わ").replace("へ", "え")


def clear(ja, heard):
    """1 = every syllable heard as written."""
    return difflib.SequenceMatcher(None, sound(ja), sound(heard), autojunk=False).ratio()


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    script = json.load(open(DUB + "../../script.json", encoding="utf-8"))
    best = json.load(open(DUB + "best.json", encoding="utf-8"))
    whole = len(sys.argv) == 2 and any(l["who"] == sys.argv[1] for l in script)
    for l in script:
        if l["who"] == sys.argv[1] if whole else l["id"] in sys.argv[1:]:
            takes = [best[l["id"]]["take"]] if whole else sorted(f[:-4] for f in os.listdir(DUB + "takes") if f.startswith(l["id"] + "."))
            for take in takes:
                fixed = f"{DUB}fixed/{take}.wav"
                got = kana_heard(fixed if os.path.exists(fixed) else f"{DUB}takes/{take}.wav")
                a, b = sound(l["ja"]), sound(got)
                diff = [f"{a[i:j] or '-'}>{b[k:m] or '-'} (…{a[max(0, i - 3):j + 2]}…)" for t, i, j, k, m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if t != "equal"]
                if diff or not whole:
                    print(take, f"{clear(l['ja'], got):.2f}", " ".join(diff) or "same", "|", l["ja"], "|", got)
