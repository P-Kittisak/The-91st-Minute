"""Check the published mp3s for noise. Usage: final_check.py [line ids]   (no ids = every file, about a minute)"""
import sys,glob,os,json,collections,concurrent.futures as cf
sys.stdout.reconfigure(encoding='utf-8')
R='E:/Project AI/date-receipt/'
sys.path.insert(0,R+'voice/tools')
import librosa,numpy as np
from quality import measure,problems,rumble
def one(p):
    y,_=librosa.load(p,sr=48000); m=measure(y); m['rumble']=rumble(y)
    return os.path.basename(p)[:-4],m,problems(m)+(['low hum'] if m['rumble']>-60 else []),float(np.abs(y).max()),float(np.abs(y[:240]).max()),float(np.abs(y[-240:]).max())
if __name__=='__main__':
    with cf.ProcessPoolExecutor(10) as ex: rows=list(ex.map(one,[q for q in sorted(glob.glob(R+'public/voice/*.mp3')) if len(sys.argv)<2 or os.path.basename(q)[:-4] in sys.argv[1:]]))
    by=collections.defaultdict(list)
    for r in rows: by[r[0].split('-')[0]].append(r)
    for w,x in by.items():
        f=lambda k:round(float(np.median([r[1][k] for r in x])),2)
        print(w,len(x),'hiss',f('hiss'),'worst',round(min(r[1]['hiss'] for r in x)),'grain',f('grain'),'fuzz',f('fuzz'),'low hum',f('rumble'),'worst',round(max(r[1]['rumble'] for r in x)),'floor',f('floor'),'worst floor',round(max(r[1]['floor'] for r in x)),'peak',round(max(r[3] for r in x),2),'edge',round(max(max(r[4],r[5]) for r in x),3))
    for r in rows:
        if r[2]: print(r[0],r[2],'grain',round(r[1]['grain'],2),'fuzz',round(r[1]['fuzz']),'hum',round(r[1]['hum']),'low hum',round(r[1]['rumble']),'floor',round(r[1]['floor']),'sec',round(r[1]['sec'],1))
