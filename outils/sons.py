"""Fabrique les deux sons : un carillon court (notification) et une version longue (alarme)."""
import numpy as np, subprocess, sys
R = 44100
def note(f, d=1.8):
    t = np.arange(int(R*d))/R
    s = sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k) for m, a, k in [(1,1,2.6),(2,.45,4),(3,.18,6),(4.02,.1,9)])
    return s*np.minimum(1, t/.004)
def joue(seq, total):
    out = np.zeros(int(R*total))
    for t, f, v in seq:
        n = note(f)*v; i = int(t*R); n = n[:len(out)-i]; out[i:i+len(n)] += n
    return out
N = dict(G4=392, C5=523.25, D5=587.33, E5=659.25, G5=783.99, A5=880, C6=1046.5)
motif = [(0,'G4'),(.16,'C5'),(.32,'E5'),(.48,'G5'),(.80,'E5'),(.96,'C6')]
def ecrit(nom, x):
    x = (x/np.abs(x).max()*.89*32767).astype('<i2')
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(R),'-ac','1','-i','-','-c:a','libvorbis','-q:a','5',nom], input=x.tobytes(), check=True)
d = sys.argv[1]
ecrit(d+'/carillon.ogg', joue([(t,N[n],.8) for t,n in motif], 2.6))
ecrit(d+'/alarme.ogg', joue([(k*2.2+t, N[n], min(1,.45+k*.08)) for k in range(12) for t,n in motif+[(1.28,'A5'),(1.44,'C6')]], 27.5))
