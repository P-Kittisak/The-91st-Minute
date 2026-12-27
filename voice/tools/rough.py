"""Repair and measure every take of the voices that need it. judge.py runs this first, then listens to the repaired sound, and publish.py
puts that same sound in the game. Results: voice/output/dub/fixed/<take>.wav and rough.json {take: measurements}
Usage: rough.py [at most this many programs at once]"""
import concurrent.futures as cf
import ctypes
import glob
import json
import os
import sys

DUB = "E:/Project AI/date-receipt/voice/output/dub/"


def measure_take(path):
    import librosa
    import soundfile as sf
    from quality import clean_low, measure, trim
    from rate import rate
    from steady import VERSION, roughness, steady
    take = os.path.basename(path)[:-4]
    y, _ = librosa.load(path, sr=48000)
    y = steady(clean_low(trim(y, measure(y))))
    sf.write(f"{DUB}fixed/{take}.wav", y, 48000, subtype="PCM_16")
    return take, dict(roughness(y), **rate(y), version=VERSION)


if __name__ == "__main__":
    from steady import NEEDS, VERSION
    k = ctypes.windll.kernel32
    k.SetPriorityClass(k.GetCurrentProcess(), 0x4000)  # below normal, so the voice model and the player's programs go first
    log = DUB + "rough.json"
    os.makedirs(DUB + "fixed", exist_ok=True)
    done = json.load(open(log, encoding="utf-8")) if os.path.exists(log) else {}
    done = {take: r for take, r in done.items() if r.get("version") == VERSION}
    new = [p for w in NEEDS for p in sorted(glob.glob(f"{DUB}takes/{w}-*.wav")) if os.path.basename(p)[:-4] not in done]
    with cf.ProcessPoolExecutor(int(sys.argv[1]) if len(sys.argv) > 1 else 8) as pool:
        for i, (take, r) in enumerate(pool.map(measure_take, new, chunksize=2), 1):
            done[take] = r
            if i % 20 == 0 or i == len(new):
                json.dump(done, open(log + ".part", "w", encoding="utf-8"))
                os.replace(log + ".part", log)
    print(f"measured {len(new)} takes, {len(done)} in all")
