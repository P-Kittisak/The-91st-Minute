"""Takes the crackle out of a voice, and measures how much there is.

The voice model cannot draw clean treble for a high, soft voice such as Mina's: above 2 kHz each cycle of a vowel comes out
different from the one before, and the ear hears that as a cracked, hoarse sound. Speaking the line again does not help, because
the model's own decoder adds it every time. steady() averages every cycle with the three on each side of it, following the pitch,
so what repeats (the voice) stays and what does not (the crackle) sinks. Words, pitch and consonants without a pitch are left alone.

Usage: steady.py file ...   (prints the measurements)    or    steady.py --fix in.wav out.wav"""
import sys

sys.path.insert(0, "E:/AI-Models/voice-check/pkgs")  # praat-parselmouth, kept outside the voice model's own packages
import librosa
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, hilbert, resample_poly, savgol_filter, sosfiltfilt

HOP = 120  # 2.5 ms at 48 kHz
NEEDS = {"mina"}  # the voices that are repaired
VERSION = 2  # raise it when the repair changes: rough.py and judge.py then do every take again


def band(y, lo, hi, sr=48000, order=4):
    return sosfiltfilt(butter(order, (lo, hi), "band", fs=sr, output="sos"), y)


def pitch(y, sr=48000):
    """Pitch every 2.5 ms, 0 where there is none."""
    import parselmouth
    p = parselmouth.Sound(np.asarray(y, float), sr).to_pitch_ac(time_step=HOP / sr, pitch_floor=120, pitch_ceiling=700, very_accurate=True)
    i = np.interp(np.arange(len(y) // HOP + 1) * HOP / sr, p.xs(), np.arange(len(p.xs())))
    return p.selected_array["frequency"][np.clip(np.round(i).astype(int), 0, p.n_frames - 1)]


def stretches(on, least=6):
    e = np.flatnonzero(np.diff(np.concatenate([[0], on.astype(int), [0]])))
    return [(a, b) for a, b in zip(e[::2], e[1::2]) if b - a >= least]


def periods(y, sr=48000):
    """Cycle length in samples for every 2.5 ms, fine enough to line up the treble of neighbouring cycles."""
    f = pitch(y, sr)
    z = band(y, 300, 6000, sr)
    z = np.concatenate([[0], np.diff(z)]) * 4 + z * 0.3  # lift the treble so it has a say
    z2 = resample_poly(z, 2, 1)

    def at(t):
        t = np.clip(t * 2, 0, len(z2) - 2)
        i = t.astype(int)
        return z2[i] * (1 - t + i) + z2[i + 1] * (t - i)

    T = np.zeros(len(f))
    off = np.linspace(-0.05, 0.05, 51)
    jump = np.abs(off[:, None] - off[None]) * 12
    for a, b in stretches(f > 0):
        base = sr / median_filter(f[a:b], 5, mode="nearest")
        n = np.arange(a, b) * HOP
        w = int(np.median(base) * 1.25)
        k = np.arange(-w, w + 1, 2)
        lag = base[:, None] * (1 + off)[None]
        c = np.empty(lag.shape)
        for s in range(0, len(n), 200):
            m, half = n[s:s + 200, None, None] + k[None, None], lag[s:s + 200, :, None] / 2
            A, B = at(m - half), at(m + half)
            c[s:s + 200] = (A * B).sum(-1) / np.sqrt((A ** 2).sum(-1) * (B ** 2).sum(-1) + 1e-12)
        c = uniform_filter1d(c, 3, axis=0, mode="nearest") - np.abs(off) * 0.5
        # The smoothest path through the likeness of every possible cycle length.
        best, back = c[0], []
        for row in c[1:]:
            q = best[None] - jump
            j = q.argmax(1)
            back.append(j)
            best = q[np.arange(len(off)), j] + row
        path = [int(best.argmax())]
        for j in reversed(back):
            path.append(int(j[path[-1]]))
        T[a:b] = gaussian_filter1d(base * (1 + off[path[::-1]]), 1.5, mode="nearest")
    return T


_q = np.arange(257)[:, None] / 256
_d = np.arange(-7, 9)[None] - _q
SINC = np.sinc(_d) * np.cos(np.pi * _d / 16.5) ** 2
SINC /= SINC.sum(1, keepdims=True)


def read(x, t):
    """x between its samples."""
    t = np.clip(t, 8, len(x) - 10)
    i = t.astype(int)
    r = np.round((t - i) * 256).astype(int)
    return sum(x[i + j - 7] * SINC[r, j] for j in range(16))


def steady(y, sr=48000, reach=3, low=300, depth=1.0):
    """The repaired sound. reach: cycles to each side; low: everything under this many Hz stays as it is; depth: 0 to 1."""
    pad = sr // 10
    y = np.pad(np.asarray(y, float), pad)
    T = periods(y, sr)
    good = np.flatnonzero(T > 0)
    if len(good) < 8:
        return y[pad:-pad]
    n = np.arange(len(y))
    cycle = np.interp(n, good * HOP, T[good])
    inside = np.zeros(len(y), bool)
    for a, b in stretches(T > 0):
        inside[a * HOP:b * HOP] = True
    high = y - sosfiltfilt(butter(4, low, "low", fs=sr, output="sos"), y)
    mid = band(y, 250, 3500, sr)
    around = lambda v: uniform_filter1d(v, int(np.median(T[good]) * 1.5), mode="constant")
    here = around(mid ** 2) + 1e-10
    total, weight = high.copy(), np.ones(len(y))
    for way in (-1, 1):
        t = n.astype(float)
        for k in range(1, reach + 1):
            t = t + way * np.interp(t + way * np.interp(t, n, cycle) / 2, n, cycle)
            other = read(mid, t)
            like = around(mid * other) / np.sqrt(here * (around(other ** 2) + 1e-10))
            fits = (t > 0) & (t < len(y) - 1) & inside & inside[np.clip(t.astype(int), 0, len(y) - 1)]
            # A cycle from another sound does not look alike, so it does not count.
            w = uniform_filter1d((1 - k / (reach + 1)) * np.clip((like - 0.55) / 0.35, 0, 1) * fits, 96)
            total += w * read(high, t)
            weight += w
    # In z and j the hiss above 4.5 kHz is as loud as what lies under it, in a vowel it is far softer. That hiss is part of the word: keep it.
    loud = lambda v: uniform_filter1d(v ** 2, 480) + 1e-12
    hiss = 10 * np.log10(loud(sosfiltfilt(butter(4, 4500, "high", fs=sr, output="sos"), y)) / loud(band(y, 1000, 4000, sr)))
    vowel = minimum_filter1d(np.clip(-hiss / 6, 0, 1), 720)
    use = uniform_filter1d(uniform_filter1d(inside * vowel, 480), 240) * depth
    return (y + use * (total / weight - high))[pad:-pad]


# The four voices nobody complained about: the median of their 238 lines, and the value nine lines in ten stay inside.
LIMITS = dict(jumps=(2.0, 3.7), treble=(0.135, 0.233), top=(0.333, 0.388), flutter=(0.110, 0.126), tremble=(1.08, 1.63), uneven=(1.83, 2.39), hnr=(17.3, 15.4), cpps=(10.4, 9.05))


def jumps(y, points, sr=48000):
    """Percent of cycles that stand 20% above the line through the three before and the three after: the ticks of a crackling voice."""
    from parselmouth.praat import call
    t = np.array([call(points, "Get time from index", k + 1) for k in range(call(points, "Get number of points"))])
    high = np.array([np.abs(y[int(a * sr):int(b * sr) + 1]).max() if b - a < 0.01 else 0 for a, b in zip(t[:-1], t[1:])])
    if len(high) < 40: return 0.0
    x = np.array([-3, -2, -1, 1, 2, 3])
    k = np.arange(4, len(high) - 4)
    k = k[(high[k] > 0.12 * high.max()) & (np.lib.stride_tricks.sliding_window_view(high, 9)[k - 4] > 0).all(1)]
    return 100 * float(np.mean(high[k] > 1.2 * high[k[:, None] + x].mean(1))) if len(k) else 0.0  # the line's height in the middle is the mean


def roughness(y, sr=48000):
    """treble, top: how unlike neighbouring cycles are at 2.2-4.5 and 4.5-8 kHz (0 = the same, 1 = nothing in common).
    flutter: how much 2.2-4.5 kHz trembles at 30-150 times a second. tremble (dB): how far the loudness of 1-6 kHz strays from a smooth
    curve in the worst tenth of the vowels, away from the edges of syllables. jumps (%): see above. uneven (%): how much louder or softer a cycle is than its neighbours,
    apart from a steady rise or fall. hnr, cpps (dB): how far the voice stands above its own noise."""
    import parselmouth
    from parselmouth.praat import call
    y = np.asarray(y, float) / (np.abs(y).max() + 1e-9) * 0.7
    s = parselmouth.Sound(y, sr)
    p = s.to_pitch_ac(time_step=0.005, pitch_floor=120, pitch_ceiling=700, very_accurate=True)
    points = call([s, p], "To PointProcess (cc)")
    h = s.to_harmonicity_cc(time_step=0.005, minimum_pitch=120).values[0]
    cepstrum = call(s, "To PowerCepstrogram", 120, 0.002, 5000, 50)
    ticks = jumps(y, points, sr)
    out = dict(uneven=100 * call([s, points], "Get shimmer (apq3)", 0, 0, 0.0001, 0.02, 1.3, 1.6), hnr=float(np.median(h[h > -150])),
               cpps=call(cepstrum, "Get CPPS", False, 0.02, 0.0005, 120, 700, 0.05, "Parabolic", 0.001, 0.05, "Straight", "Robust"))
    out["jumps"] = ticks
    q = 24000
    y = np.pad(librosa.resample(y, orig_sr=sr, target_sr=q), 2400)
    p = parselmouth.Sound(y, q).to_pitch_ac(time_step=0.0025, pitch_floor=120, pitch_ceiling=700, very_accurate=True)
    f, n = p.selected_array["frequency"], np.round(p.xs() * q).astype(int)
    r = np.sqrt(np.convolve(y ** 2, np.ones(240) / 240, "same"))
    ok = (f > 0) & (r[n] > np.percentile(r[n], 95) * 0.1) & (n > 1300) & (n < len(y) - 1300)
    N, T = n[ok], q / f[ok]
    lags = np.round(T[:, None] * np.linspace(0.94, 1.06, 25)).astype(int)
    w = np.arange(130)
    for name, lo, hi in (("treble", 2200, 4500), ("top", 4500, 8000)):
        z = band(y, lo, hi, q)
        like = np.empty(len(N))
        for c in range(0, len(N), 400):
            t = N[c:c + 400, None, None] - 130 + w
            A, B = z[t], z[t + lags[c:c + 400, :, None]]
            like[c:c + 400] = ((A * B).sum(-1) / np.sqrt((A ** 2).sum(-1) * (B ** 2).sum(-1) + 1e-14)).max(1)
        out[name] = float(np.median(1 - like))
        if name == "treble":
            e = np.abs(hilbert(z))
            fast = np.sqrt(np.convolve(band(e, 30, 150, q, 2) ** 2, np.ones(480) / 480, "same"))
            out["flutter"] = float(np.median((fast / (np.abs(sosfiltfilt(butter(2, 20, "low", fs=q, output="sos"), e)) + 1e-3))[N]))
    # Loudness every ms, against a smooth curve through the 41 ms around it.
    L = 10 * np.log10(np.maximum(sosfiltfilt(butter(3, 140, "low", fs=q, output="sos"), band(y, 1000, 6000, q) ** 2), 1e-10))[::q // 1000]
    voiced = f[np.clip(np.searchsorted(p.xs(), np.arange(len(L)) / 1000), 0, len(f) - 1)] > 0
    inside = minimum_filter1d((voiced & (L > np.percentile(L, 97) - 25)).astype(int), 41) > 0
    out["tremble"] = np.percentile(np.abs(L - savgol_filter(L, 41, 2))[inside], 90) if inside.sum() > 60 else 0
    return {k: float(v) for k, v in out.items()}


def beyond(r, room=0.0):
    """The measures on which a line is rougher than nine in ten lines of the other characters. room asks for more: 1 = no rougher than usual."""
    return [k for k, (usual, limit) in LIMITS.items() if (r[k] - limit + room * (limit - usual)) * (limit - usual) > 0]


def crackle(r):
    """One number: 0 = as clean as the other characters usually are, 1 = as rough as their roughest tenth."""
    return float(np.mean([(r[k] - usual) / (limit - usual) for k, (usual, limit) in LIMITS.items()]))


if __name__ == "__main__":
    import soundfile as sf
    if sys.argv[1] == "--fix":
        sf.write(sys.argv[3], steady(librosa.load(sys.argv[2], sr=48000)[0]), 48000)
    else:
        for path in sys.argv[1:]:
            r = roughness(librosa.load(path, sr=48000)[0])
            print(f"{'/'.join(path.split('/')[-2:]):34} crackle {crackle(r):5.2f} ", *[f"{k} {v:.3f}" if v < 1 else f"{k} {v:.1f}" for k, v in r.items()], beyond(r) or "ok")
