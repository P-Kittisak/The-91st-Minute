"""Judge every new take, keep the best one per line and list the lines that still need another take.
Usage: judge.py <next takes per failed line> [only this character]      Results: voice/output/dub/{judged.jsonl,best.json,todo.json}"""
import concurrent.futures as cf
import difflib
import glob
import json
import os
import re
import subprocess
import sys

import librosa
import numpy as np
import pykakasi
import torch
from transformers import WhisperForConditionalGeneration, WhisperProcessor

from quality import HOP, measure, problems, trim
from reading import clear, kana_heard
from same import embed
from steady import NEEDS, VERSION, beyond, crackle

DUB = "E:/Project AI/date-receipt/voice/output/dub/"
ROOT = "E:/Project AI/date-receipt/voice/"
WHISPER = "E:/AI-Models/whisper-large-v3-turbo"
script = {l["id"]: l for l in json.load(open(ROOT + "script.json", encoding="utf-8"))}
kks = pykakasi.kakasi()
D = "〇一二三四五六七八九"


def number(m):
    n = int(m.group())
    if n >= 10000 or n == 0:
        return "ゼロ" if n == 0 else m.group()
    out = ""
    for unit, name in ((1000, "千"), (100, "百"), (10, "十"), (1, "")):
        d, n = divmod(n, unit)
        if d:
            out += ("" if d == 1 and name else D[d]) + name
    return out


TENS = ["", "じゅう", "にじゅう", "さんじゅう", "よんじゅう", "ごじゅう", "ろくじゅう", "ななじゅう", "はちじゅう", "きゅうじゅう"]
COUNTS = {"分": ["っぷん", "いっぷん", "にふん", "さんぷん", "よんぷん", "ごふん", "ろっぷん", "ななふん", "はっぷん", "きゅうふん"],
          "本": ["っぽん", "いっぽん", "にほん", "さんぼん", "よんほん", "ごほん", "ろっぽん", "ななほん", "はっぽん", "きゅうほん"]}


def counted(m):
    """Whisper writes 91分; the script spells out how it is said."""
    n = int(m.group(1))
    tens = TENS[n // 10 % 10]
    return (tens[:-1] if n % 10 == 0 else tens) + COUNTS[m.group(2)][n % 10]


def kana(s):
    s = s.translate(str.maketrans("０１２３４５６７８９", "0123456789"))
    s = re.sub(r"(?<!\d)(\d{1,2})(分|本)", counted, s)
    s = re.sub(r"\d+", number, s)
    s = "".join(x["hira"] for x in kks.convert(s))
    # Readings that sound the same but are spelled differently by the converter or by Whisper.
    for a, b in (("じゅうふん", "じゅっぷん"), ("じっぷん", "じゅっぷん"), ("じゅうぷん", "じゅっぷん"), ("いちふん", "いっぷん"), ("いちぶん", "いっぷん"), ("ー", ""), ("づ", "ず"), ("を", "お"), ("は", "わ"), ("へ", "え"), ("しじょう", "いちば"), ("しちびょう", "ななびょう")):
        s = s.replace(a, b)
    return re.sub(r"[^ぁ-ん]", "", s)


def likeness(a, b):
    return difflib.SequenceMatcher(None, kana(a), kana(b), autojunk=False).ratio()


def extra(a, b):
    """True when something is heard before the first or after the last scripted word."""
    ops = difflib.SequenceMatcher(None, kana(a), kana(b), autojunk=False).get_opcodes()
    return bool(ops) and (ops[0][0] == "insert" or (ops[-1][0] == "insert" and ops[-1][4] - ops[-1][3] > 1))


proc = WhisperProcessor.from_pretrained(WHISPER)
whisper = WhisperForConditionalGeneration.from_pretrained(WHISPER, dtype=torch.float16).to("cuda")


def hear(y48):
    y = librosa.resample(y48, orig_sr=48000, target_sr=16000)
    x = proc(y, sampling_rate=16000, return_tensors="pt", return_attention_mask=True)
    with torch.no_grad():
        ids = whisper.generate(x.input_features.to("cuda", torch.float16), attention_mask=x.attention_mask.to("cuda"), language="ja", task="transcribe", max_new_tokens=200)
    text = proc.batch_decode(ids, skip_special_tokens=True)[0].strip()
    return text


def listen(path):
    y, _ = librosa.load(path, sr=48000)
    m = measure(y)
    e, _ = embed_array(y)
    return y, m, e


def embed_array(y):
    import soundfile as sf
    import tempfile
    p = tempfile.mktemp(suffix=".wav")
    sf.write(p, y, 48000)
    try:
        return embed(p)
    finally:
        os.remove(p)


# Clips the player approved by ear. Their average is what each voice should sound like.
APPROVED = {
    "rin": ["../refs/rin", "rin6/rin-b-2", "rin6/rin-b-3"],
    "mina": ["jp/mina-c-slip-1", "r12/say-15", "r12/laugh-14", "mina8/shy-y1"],
    "khwankhao": ["../refs/khwankhao", "s17/t2-1"],
    "jane": ["../refs/jane", "fix9/jane-2"],
    "nuan": ["../refs/nuan", "rin6/nuan-n2", "jp/nuan-a-slip-1"],
}
refs = {}
for who, clips in APPROVED.items():
    heard = [listen(f"{ROOT}output/{c}.wav") for c in clips]
    mean = torch.stack([e for _, _, e in heard]).mean(0)
    refs[who] = (torch.nn.functional.normalize(mean, dim=0), float(np.median([m["hz"] for _, m, _ in heard])))


def judge(path):
    name = os.path.basename(path)[:-4]
    line = script[name.split(".")[0]]
    y, m, e = listen(path)
    return name, line, y, m, e


rough = {}  # filled by rough.py: what is left of the crackle after the repair, and the marks of two listening-test models


def verdict(line, m, same, st, match, text, r=None):
    bad = problems(m)
    if r:
        bad += beyond(r, 0.35)  # some room, because the mp3 loses a little
        # Nine in ten lines of the other characters get more. The speech mark falls for short lines whatever the voice.
        if r["nisqa"] < 3.33 or r["speech"] < (3.28 if m["sec"] > 4.5 else 3.19 if m["sec"] > 2.5 else 2.9): bad.append("odd sound")
    n = len(kana(line["ja"]))
    if match < (0.9 if n > 12 else 0.75): bad.append("words")
    if same < (0.80 if m["sec"] > 2.2 else 0.62 if m["sec"] > 1.2 else 0.5): bad.append("voice")
    if abs(st) > (4 if line["who"] == "mina" else 5): bad.append("pitch")
    if extra(line["ja"], text): bad.append("extra sound")
    if m["sec"] > n / 4 + 2.5 + 0.6 * len(re.findall(r"[。…？]", line["ja"])): bad.append("slow")
    return bad


def assess(r):
    """Verdict from stored measurements, so the rules can change without listening again."""
    line = script[r["id"]]
    ref, hz = refs[line["who"]]
    m = r["m"]
    same = float(ref @ torch.tensor(r["voice"]))
    st = 12 * np.log2(m["hz"] / hz) if m["hz"] else 0.0
    left = rough.get(r["take"])
    if line["who"] in NEEDS: r["match"] = likeness(line["ja"], r["heard"])  # the wording may have changed since
    bad = verdict(line, m, same, st, r["match"], r["heard"], left)
    if line["who"] in NEEDS and not left: bad.append("not measured")
    drift = 0.02 * max(0, abs(st) - 1) * (2 if line["who"] == "mina" else 1)
    score = same + 0.6 * r["match"] - drift - 0.004 * max(0, 65 - m["hiss"]) - m["grain"] - 0.15 * len(bad)
    if left:
        score += 0.06 * (left["nisqa"] - 4) + 0.1 * (left["speech"] - 3.4) - 0.1 * (crackle(left) + 0.7) - 0.02 * left["jumps"] - 0.02 * max(0, m["hum"] + 62)
    return dict(take=r["take"], id=r["id"], score=round(score, 3), same=round(same, 3), match=round(r["match"], 3), st=round(float(st), 1),
                hiss=round(m["hiss"]), grain=round(m["grain"], 2), sec=round(m["sec"], 1), whole=r["whole"], bad=bad, heard=r["heard"])


if __name__ == "__main__":
    subprocess.run([sys.executable, ROOT + "tools/rough.py"], check=True)
    rough.update(json.load(open(DUB + "rough.json", encoding="utf-8")))
    log = DUB + "heard.jsonl"
    rows = [json.loads(l) for l in open(log, encoding="utf-8")] if os.path.exists(log) else []
    rows = [r for r in rows if script[r["id"]]["who"] not in NEEDS or r.get("version") == VERSION]
    done = {r["take"] for r in rows}
    new = [p for p in sorted(glob.glob(DUB + "takes/*.wav")) if os.path.basename(p)[:-4] not in done]
    with cf.ThreadPoolExecutor(6) as pool, open(log, "a", encoding="utf-8") as out:
        for name, line, y, m, e in pool.map(judge, new):
            fixed = line["who"] in NEEDS
            cut = librosa.load(f"{DUB}fixed/{name}.wav", sr=48000)[0] if fixed else trim(y, m)
            text = hear(cut)
            match, whole = likeness(line["ja"], text), False
            if not fixed and any(not s[2] for s in m["segs"]):
                # Something was cut off as noise: make sure it was not a word.
                t2 = hear(y)
                if likeness(line["ja"], t2) > match + 0.02:
                    text, match, whole = t2, likeness(line["ja"], t2), True
            m["sec"] = len(y if whole else cut) / 48000
            r = dict(take=name, id=line["id"], match=match, whole=whole, heard=text, m=m, voice=[round(float(v), 5) for v in e])
            if fixed: r["version"] = VERSION
            rows.append(r)
            out.write(json.dumps(r, ensure_ascii=False) + "\n")
            out.flush()
    best, count = {}, {}
    judged = [assess(r) for r in rows]
    # Among the takes that pass, the one that reads the line best: a syllable misread costs more than a small difference in sound.
    log = DUB + "read.json"
    read = json.load(open(log, encoding="utf-8")) if os.path.exists(log) else {}
    top = {}
    for r in judged:
        if script[r["id"]]["who"] in NEEDS and not r["bad"]:
            key = f"{r['take']} v{VERSION}"
            if key not in read: read[key] = kana_heard(f"{DUB}fixed/{r['take']}.wav")
            r["clear"] = round(clear(script[r["id"]]["ja"], read[key]), 3)
            top[r["id"]] = max(top.get(r["id"], 0), r["clear"])
    json.dump(read, open(log, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    for r in judged:
        if "clear" in r: r["score"] = round(r["score"] - 4 * (top[r["id"]] - r["clear"]), 3)
    for r in judged:
        count[r["id"]] = count.get(r["id"], 0) + 1
        if r["id"] not in best or (not r["bad"], r["score"]) > (not best[r["id"]]["bad"], best[r["id"]]["score"]):
            best[r["id"]] = r
    json.dump(judged, open(DUB + "judged.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(best, open(DUB + "best.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    more = int(sys.argv[1]) if len(sys.argv) > 1 else 2
    only = sys.argv[2] if len(sys.argv) > 2 else ""
    todo = [dict(id=i, who=l["who"], ja=l["ja"], seed=100 + count.get(i, 0) + k) for k in range(more) for i, l in script.items() if only in ("", l["who"]) and (i not in best or best[i]["bad"])]
    json.dump(todo, open(DUB + "todo.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump([i for i in script if i in best and best[i]["bad"]], open(ROOT + "review/unsure.json", "w", encoding="utf-8"), indent=0)
    why, passed = {}, {}
    for i, l in script.items():
        n = passed.setdefault(l["who"], [0, 0])
        n[1] += 1
        n[0] += i in best and not best[i]["bad"]
    for r in best.values():
        for b in r["bad"]:
            why[b] = why.get(b, 0) + 1
    print(f"judged {len(new)} new takes, {sum(a for a, _ in passed.values())} of {len(script)} lines pass {passed}, {len({t['id'] for t in todo})} to redo, reasons {why}")
