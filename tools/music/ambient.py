# The three original ambient pieces: still, calm, gallery (writes out/<name>.wav)
import numpy as np,os
os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('out',exist_ok=True)
from scipy.signal import fftconvolve,butter,sosfiltfilt,sosfilt
SR=48000;T=190;N=SR*T;R=np.random.default_rng(7);TAU=2*np.pi
hz=lambda m:440*2**((m-69)/12)
def flt(x,f,kind,o=2):return sosfiltfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=0)
def verb(sec,bright,seed,pre=.03):
    r=np.random.default_rng(seed);n=int(sec*SR);t=np.arange(n)/SR;o=np.zeros((n,2))
    for lo,hi,k in((60,400,1.),(400,1500,.85),(1500,4000,.55*bright),(4000,9000,.28*bright)):o+=flt(r.standard_normal((n,2)),(lo,hi),'band')*np.exp(-6.9*t/(sec*k+.01))[:,None]*(.9 if lo<1500 else .6)
    o*=np.minimum(1,t/.04)[:,None];o/=np.sqrt((o**2).sum(0));return np.vstack([np.zeros((int(pre*SR),2)),o])
PERIOD=60                                         # each piece is a one-minute pattern played three times
def put(b,x,at,g=1.,pan=0.):
    for k in range(3):put1(b,x,at+k*PERIOD,g*(1,.94,.97)[k],pan)
def put1(b,x,at,g,pan):
    i=int(at*SR);x=x[:max(0,len(b)-i)];a=(pan+1)*np.pi/4;b[i:i+len(x)]+=x[:,None]*g*np.array([np.cos(a),np.sin(a)])*1.414
def tone(d):return np.arange(int(d*SR))/SR
def pad(m,d,at=5.,rel=6.,bright=1.):            # several slightly detuned soft voices per note, each breathing on its own
    t=tone(d+rel);e=np.minimum(1,t/at);e=e*e*(3-2*e);r=np.clip((d+rel-t)/rel,0,1);e*=r*r*(3-2*r);o=np.zeros((len(t),2));f=hz(m)
    for c in(-5,-1.5,2,5.5):
        ph=R.uniform(0,TAU);w=f*2**(c/1200);v=TAU*w*t+.8*np.sin(TAU*R.uniform(.06,.14)*t+ph)
        x=sum(np.sin(k*v+ph*k)*a for k,a in((1,1.),(2,.28*bright),(3,.11*bright),(4,.04*bright)))*(1+.22*np.sin(TAU*R.uniform(.05,.11)*t+ph));p=R.uniform(-.7,.7);a=(p+1)*np.pi/4;o+=x[:,None]*[np.cos(a),np.sin(a)]
    return o*e[:,None]/4
def addst(b,x,at,g):
    for k in range(3):addst1(b,x,at+k*PERIOD,g)
def addst1(b,x,at,g):i=int(at*SR);x=x[:max(0,len(b)-i)];b[i:i+len(x)]+=x*g
def kalimba(m,d=5.):
    t=tone(d);f=hz(m);x=np.sin(TAU*f*t)*np.exp(-t/1.25)+.22*np.sin(TAU*2*f*t+.4)*np.exp(-t/.5)+.10*np.sin(TAU*5.6*f*t)*np.exp(-t/.10)+.04*np.sin(TAU*8.9*f*t)*np.exp(-t/.04);return x*np.minimum(1,t/.005)*np.clip((d-t)/.4,0,1)
def gong(f,d=8.,soft=1.,low=False):               # knobbed gong, padded mallet: a clear pitch with uneven overtones that beat slowly
    t=tone(d);x=np.zeros(len(t))
    for r,a,k in((1,1,2.6),(1.0035,.45,2.2),(1.99,.30,1.5),(2.74,.14*soft,.8),(3.02,.10*soft,.7),(4.16,.05*soft,.4),(5.43,.025*soft,.25)):x+=a*np.sin(TAU*f*r*t+R.uniform(0,TAU))*np.exp(-t/(k*(2.0 if low else 1.)))
    return x*(1-np.exp(-t/(.03 if low else .010)))*np.clip((d-t)/1.,0,1)
def flute(notes):                                # [pitch in cents, seconds]: one breath, gliding between notes
    d=sum(n[1] for n in notes)+.9;t=tone(d);tm=np.cumsum([0]+[n[1] for n in notes]);c=np.full(len(t),float(notes[0][0]))
    for n,a in zip(notes[1:],tm[1:]):c+=(n[0]-c[-1])*(lambda z:z*z*(3-2*z))(np.clip((t-a+.05)/.13,0,1))
    e=np.minimum(1,t/.35)*np.clip((d-t)/.9,0,1)**1.3;vib=np.clip((t-.7)/1.2,0,1)*11*np.sin(TAU*4.6*t+.4*np.sin(.9*t));f=146.83*2*2**((c+vib-22*np.exp(-t/.09))/1200);ph=np.cumsum(f)/SR*TAU
    n=flt(R.standard_normal(len(t)),(500,3200),'band');return e*(np.sin(ph)+.16*np.sin(2*ph+.5)+.07*np.sin(3*ph)+.16*n*(.55+.45*np.sin(ph)))*(1+.10*np.sin(TAU*4.6*t))
def piano(m,vel=.5,d=9.):
    f=hz(m);t=tone(d);B=.00028*2**((m-60)/14);x=np.zeros(len(t));K=min(14,int(7500/f));dk=3.6*2**(-(m-60)/22)
    for k in range(1,K+1):
        w=f*k*np.sqrt(1+B*k*k);a=(1/k**(1.15+1.1*(1-vel)))*(abs(np.sin(np.pi*k/8.2))+.12);q=dk/(1+.28*(k-1));e=.72*np.exp(-t/(q*.45))+.28*np.exp(-t/(q*1.9))
        for c in(-.6,.5):x+=.5*a*e*np.sin(TAU*w*2**(c/1200)*t+R.uniform(0,TAU))
    h=flt(R.standard_normal(len(t)),(120,900),'band')*np.exp(-t/.018)*.10*vel;return(x+h)*(1-np.exp(-t/.004))*np.clip((d-t)/1.2,0,1)*vel
def finish(dry,wet,ir,name,amt,extra=None):
    w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1);x=dry+amt*w
    if extra is not None:x=x+extra
    x=flt(x,35,'high');x=flt(x,9500,'low');x=x[:185*SR];t=np.arange(len(x))/SR;x*=(np.clip(t/3.5,0,1)**1.5*np.clip((185-t)/7,0,1)**1.5)[:,None]
    x/=np.abs(x).max()*1.12;from scipy.io import wavfile;wavfile.write('out/'+name+'.wav',SR,(x*32767).astype('<i2'))
# 1. Still water: D major colours, one slow chord every 15 s
def still():
    d=np.zeros((N,2));w=np.zeros((N,2))
    for i,ch in enumerate(([38,50,57,64,66],[35,47,57,62,66],[43,50,59,66,69],[33,45,52,59,64])):
        for m in ch:x=pad(m,13.5,4.5,6.5,.8 if m>60 else 1.);g=.20 if m<45 else .15 if m<60 else .085;addst(d,x,i*15,g*.6);addst(w,x,i*15,g)
    for at,m,g in((6,78,.7),(7.6,81,.5),(13,74,.6),(18.5,78,.6),(20.2,76,.45),(26.5,86,.35),(31.5,81,.6),(33,78,.5),(34.9,74,.5),(41,85,.33),(46.5,76,.6),(48.3,81,.5),(53,78,.45)):x=kalimba(m);p=R.uniform(-.45,.45);put(d,x,at,g*.11,p);put(w,x,at,g*.18,p)
    finish(d,w,verb(5.5,.7,1),'still',.9)
# 2. Filipino calm: eight small gongs in a row, a deep gong, a bamboo flute
def calm():
    d=np.zeros((N,2));w=np.zeros((N,2));base=146.83*2;C=[-1200+700,-1200+935,0,218,492,705,930,1204];g=lambda i:base*2**(C[i]/1200)
    for m in(38,45,50,57):
        for k in(0,28):x=pad(m,27,6,7,.7);addst(d,x,k,.085);addst(w,x,k,.13)
    for at in(4,20,36,52):x=gong(73.4*(1 if at%32<10 else .75),11,.3,True);put(d,x,at,.17,-.1);put(w,x,at,.20,-.1)
    q=[(5,2),(6.5,4),(8,5),(10.5,4),(13,3),(15,2),(21,5),(22.5,6),(24,5),(26,4),(28.5,3),(31,4),(37,2),(38.5,3),(40,5),(42.5,7),(45,6),(47,5),(50,4),(53,2)]
    for at,i in q:
        x=gong(g(i),7,.7);v=R.uniform(.75,1);p=(i-3.5)*.13;put(d,x,at+R.uniform(-.03,.03),.095*v,p);put(w,x,at,.13*v,p)
        if R.random()<.35:put(w,gong(g(max(0,i-3)),6,.5),at+.5,.06,p)
    for at,n in((11,[(705,1.6),(930,.8),(705,2.2)]),(17,[(492,1.2),(218,2.4)]),(32.5,[(930,1.2),(1204,2.2),(930,.7),(705,1.6)]),(48,[(492,1.),(705,1.2),(218,.9),(0,2.6)])):x=flute(n);put(d,x,at,.050,.15);put(w,x,at,.10,.15)
    finish(d,w,verb(4.8,.65,2),'calm',.9)
# 3. Gallery piano: an original slow piece; wide rolled chords, a short singing line above
def gallery():
    d=np.zeros((N,2));w=np.zeros((N,2))
    bars=[([44,51,60,63,67],[(1.6,75),(3.4,79)]),([41,48,56,60,67],[(1.8,77),(3.7,75)]),([37,49,56,60,65],[(1.5,72),(3.2,75),(4.4,77)]),([39,46,58,61,65],[(2.0,70)]),([44,51,60,63,70],[(1.6,79),(3.3,82)]),([36,48,55,63,67],[(1.7,80),(3.6,79)]),([37,49,56,63,65],[(1.5,77),(3.0,75),(4.3,72)]),([39,51,56,61,65],[(2.1,73)]),([44,51,58,60,67],[(1.8,72),(3.9,75)])]
    for b,(ch,me) in enumerate(bars):
        at=1.+b*6.1
        for j,m in enumerate(ch):x=piano(m,.40 if j else .48,9.5);t0=at+j*.34+R.uniform(0,.03);p=(m-60)/60;put(d,x,t0,.30,p);put(w,x,t0,.20,p)
        for q,m in me:x=piano(m,R.uniform(.40,.50),8);put(d,x,at+q+.4+R.uniform(-.04,.04),.40,.1);put(w,x,at+q+.4,.32,.1)
    for i,ch in enumerate(([44,56],[37,49],[44,56],[37,49])):
        for m in ch:addst(w,pad(m,13,5,6,.5),i*15,.035)
    finish(d,w,verb(3.8,.6,4),'gallery',.75)
still();calm();PERIOD=57;gallery()
