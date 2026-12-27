"""One steady gain per clip (no compressor, so pauses stay quiet). Usage: level.py in.wav out.wav [...]"""
import sys, numpy as np, soundfile as sf
for a,b in zip(sys.argv[1::2],sys.argv[2::2]):
    y,sr=sf.read(a); y=y.mean(1) if y.ndim>1 else y
    f=sr//50; r=np.array([np.sqrt((y[i:i+f]**2).mean()) for i in range(0,len(y)-f,f)]); r=r[r>r.max()*0.1]
    g=min(0.11/np.sqrt((r**2).mean()), 0.89/np.abs(y).max()); n=int(sr*.02); y=y*g; y[:n]*=np.linspace(0,1,n); y[-n:]*=np.linspace(1,0,n)
    sf.write(b,np.concatenate([y,np.zeros(int(sr*.15))]),sr,subtype='PCM_16')
