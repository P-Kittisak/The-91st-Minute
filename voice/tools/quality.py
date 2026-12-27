"""Finds hiss, hum, bursts and stray sounds in a spoken line, and trims stray sounds off its ends.
Usage: quality.py file.wav ...   (prints measurements and what is wrong)"""
import sys

import librosa
import numpy as np
from scipy.signal import butter, sosfiltfilt

HOP = 480  # 10 ms at 48 kHz
db = lambda x: 10 * np.log10(x + 1e-12)


def runs(mask):
    edges = np.flatnonzero(np.diff(np.concatenate([[0], mask.astype(int), [0]])))
    return list(zip(edges[::2], edges[1::2]))


def segments(level, speech):
    """Stretches of sound, joined when the gap between them is under 120 ms."""
    out = []
    for a, b in runs(level > speech - 38):
        if out and a - out[-1][1] < 12:
            out[-1][1] = b
        else:
            out.append([a, b])
    return out


def clean_low(y, sr=48000):
    """Remove what lies below any of the voices. Mina's reference carries a 60 Hz mains hum that every take copied."""
    return sosfiltfilt(butter(8, 100, "highpass", fs=sr, output="sos"), y)


def rumble(y, sr=48000):
    """Level of 40-80 Hz against the voice. A clean mp3 sits near -70 dB (mp3 noise), the hum sat near -45."""
    S = np.abs(librosa.stft(np.pad(y, (0, max(0, 24576 - len(y)))), n_fft=24576, hop_length=2400)) ** 2
    f = librosa.fft_frequencies(sr=sr, n_fft=24576)
    voice = S[(f >= 100) & (f < 3800)].sum(0)
    return float(db(np.median(S[(f >= 40) & (f < 80)].sum(0)[voice > voice.max() * .05])) - db(voice[voice > voice.max() * .05].mean()))


def measure(y, sr=48000):
    y = y / (np.abs(y).max() + 1e-9) * 0.8
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=HOP)) ** 2 / 2048 ** 2 * 16 / 3
    f = librosa.fft_frequencies(sr=sr, n_fft=2048)
    level = db(S.sum(0))
    speech = np.percentile(level, 95)
    f0, voiced, _ = librosa.pyin(librosa.resample(y, orig_sr=sr, target_sr=16000), fmin=120, fmax=700, sr=16000, hop_length=160, frame_length=1024)
    n = min(len(level), len(voiced))
    S, level, voiced, f0 = S[:, :n], level[:n], voiced[:n], f0[:n]
    segs = segments(level, speech)
    band = lambda a, b: S[(f >= a) & (f < b)]

    hiss = speech - np.percentile(db(band(3000, 14000).sum(0)), 10)
    vowels = voiced & (level > speech - 15)
    hi = band(4000, 8000)[:, vowels] + 1e-14
    grain = float(np.median(np.exp(np.log(hi).mean(0)) / hi.mean(0))) if vowels.any() else 1.0
    low = band(150, 1000)[:, vowels].sum(0) + 1e-14
    # How loud the noisy part of the treble is under a vowel. A dark voice may be grainy there without anyone hearing it.
    fuzz = float(np.median(db(hi.sum(0) / low))) + 10 * np.log10(grain) if vowels.any() else 0.0
    quiet = np.ones(n, bool)
    for a, b in segs:
        quiet[max(0, a - 8):b + 12] = False
    hum = -99.0
    if quiet.sum() >= 15:
        p = db(S[:, quiet].mean(1))
        smooth = np.array([np.median(p[max(0, i - 12):i + 13]) for i in range(len(p))])
        tone = (p - smooth > 12) & (f > 45)
        hum = float(p[tone].max() - speech) if tone.any() else -99.0
    floor = float(np.median(level[quiet]) - speech) if quiet.any() else -99.0
    # Speech has almost nothing above 17 kHz, so a spike there is a click or a glitch.
    top = db(band(17000, 23000).sum(0)) - speech
    clicks = sum(1 for a, b in runs(top > -34) if b - a <= 4)
    mid = band(150, 3500) + 1e-14
    flat = np.exp(np.log(mid).mean(0)) / mid.mean(0)
    treble = band(3000, 24000).sum(0) / (S.sum(0) + 1e-14)

    def spoken(a, b):
        """The pitch tracker misses some real words, so clear harmonics or a clean s or sh also count as speech."""
        return bool(voiced[a:b].mean() > 0.1 or np.percentile(flat[a:b], 25) < 0.12 or treble[a:b].mean() > 0.6)

    return dict(hiss=float(hiss), grain=grain, fuzz=float(fuzz), hum=hum, floor=floor, clicks=clicks, hz=float(np.nanmedian(f0[voiced])) if voiced.any() else 0.0,
                segs=[(int(a), int(b), spoken(a, b), float(level[a:b].max() - speech)) for a, b in segs], sec=len(y) / sr)


def problems(m):
    out = []
    if m["hiss"] < 55: out.append("hiss")
    if m["grain"] > 0.25 or (m["grain"] > 0.09 and m["fuzz"] > -33): out.append("fuzz")
    if m["hum"] > -58: out.append("hum")
    if m["floor"] > -48: out.append("noisy pauses")
    if m["clicks"]: out.append("click")
    for i, (a, b, v, loud) in enumerate(m["segs"]):
        edge = i in (0, len(m["segs"]) - 1)
        if not edge and not v and b - a > 5 and loud > -24: out.append("burst")
    return out


def trim(y, m):
    """Cuts silence, and breaths or knocks that sit apart from the words, off both ends."""
    segs = list(m["segs"])
    stray = lambda s: not s[2] and s[1] - s[0] < 60 or s[1] - s[0] < 5
    while len(segs) > 1 and stray(segs[0]): segs.pop(0)
    while len(segs) > 1 and stray(segs[-1]): segs.pop()
    y = y[max(0, segs[0][0] - 4) * HOP:(segs[-1][1] + 10) * HOP].copy()
    k = 720
    y[:k] *= np.linspace(0, 1, k)
    y[-3 * k:] *= np.linspace(1, 0, 3 * k)
    return y


if __name__ == "__main__":
    for p in sys.argv[1:]:
        y, _ = librosa.load(p, sr=48000)
        m = measure(y)
        print(f"{'/'.join(p.split('/')[-2:]):28} hiss {m['hiss']:5.1f} grain {m['grain']:.2f} fuzz {m['fuzz']:.0f} hum {m['hum']:6.1f} floor {m['floor']:6.1f} clicks {m['clicks']} segs {len(m['segs'])} {[(s[0], s[1], round(s[3])) for s in m['segs'] if not s[2]]}  {problems(m) or 'ok'}")
