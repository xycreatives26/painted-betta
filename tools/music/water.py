# A seamless 48-second loop of quiet water (writes out/water.wav)
import os;os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('out',exist_ok=True)
import numpy as np;from scipy.io import wavfile
SR=44100;L=48;N=SR*L;r=np.random.default_rng(21);f=np.fft.rfftfreq(N,1/SR);t=np.arange(N)/SR;W=np.zeros((N,2))
bp=lambda a,b:1/np.sqrt((1+(a/np.maximum(f,1))**4)*(1+(f/b)**4))
def slow(lo,hi,n=7):return lo+(hi-lo)*(.5+.5*np.clip(sum(np.cos(2*np.pi*(k*t/L)+r.uniform(0,6.28))*r.uniform(.3,1) for k in range(1,n))/2.2,-1,1))
for c in(0,1):
    z=lambda a,b:np.fft.irfft(np.fft.rfft(r.standard_normal(N))*bp(a,b),N)
    W[:,c]=z(130,600)*slow(.35,1)+.25*z(700,2200)*slow(.2,1)
W/=np.sqrt((W**2).mean());s=2.
while s<L-2:
    for j in range(r.integers(1,4)):
        z=np.arange(int(.16*SR))/SR;q=r.uniform(330,800)*(1+z*r.uniform(1.5,4));b=np.sin(np.cumsum(q)/SR*6.2832)*np.exp(-z/.035)*np.minimum(1,z/.004)*np.clip((.16-z)/.02,0,1);i=int((s+j*.12)*SR);a=r.uniform(.2,.8);W[i:i+len(b)]+=b[:,None]*[a*3.,(1-a)*3.]
    s+=r.uniform(4,9)
W*=.020;W=np.vstack([W,W[:SR]]);wavfile.write('out/water.wav',SR,(W*32767).astype('<i2'));print(abs(W).max())
