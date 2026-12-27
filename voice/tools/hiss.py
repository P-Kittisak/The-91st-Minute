import sys, librosa, numpy as np
for f in sys.argv[1:]:
    y,sr=librosa.load(f,sr=48000); S=np.abs(librosa.stft(y,n_fft=2048,hop_length=480))**2/2048**2*16/3; fr=librosa.fft_frequencies(sr=sr,n_fft=2048)
    full=10*np.log10(S.sum(0)+1e-12); h=10*np.log10(S[(fr>3000)&(fr<14000)].sum(0)+1e-12); ok=full>-95
    print(f"{f:22} hiss under speech {np.percentile(full[ok],95)-np.percentile(h[ok],10):5.1f} dB")
