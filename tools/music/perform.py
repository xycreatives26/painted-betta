# Plays the piano pieces from their scores on recorded piano notes, with pedal and gentle timing.
# Usage: python3 perform.py [bach clair satie traum moon iliili]   (writes out/<name>.wav)
import bisect
import numpy as np,mido,soundfile as sf,os,sys
from scipy.signal import resample_poly,fftconvolve,butter,sosfiltfilt
from scipy.io import wavfile
SR=48000;os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('out',exist_ok=True);NAME=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];R=np.random.default_rng(5);C={}
def samp(m,v):
    if (m,v) in C:return C[m,v]
    b=min((n for n in range(21,109) if NAME[n%12] in('C','D#','F#','A')),key=lambda n:abs(n-m));x,r=sf.read(f'samples/v{v}/package/audio/{NAME[b%12]}{b//12-1}v{v}.ogg',always_2d=True)
    if r!=SR:x=resample_poly(x,SR,r,axis=0)
    e=np.abs(x).max(1);i=max(0,int(np.argmax(e>e.max()*.02))-60);x=x[i:]
    if b!=m:
        p=2**((m-b)/12);t=np.arange(0,len(x)-2,p);k=t.astype(int);f=(t-k)[:,None];x=x[k]*(1-f)+x[k+1]*f
    a=x[:int(.8*SR)];x=x/(np.sqrt((a**2).mean())+1e-9)*.05;x[:24]*=np.linspace(0,1,24)[:,None];C[m,v]=x;return x
def mix(notes,T):                                  # [start s, pitch, loudness 0-1, sounding until s]
    o=np.zeros((int(T*SR),2))
    for s,m,g,e in notes:
        x=samp(m,3 if g<.45 else 5 if g<.8 else 8);i=int(s*SR);n=min(len(x),int((e-s+1.2)*SR),len(o)-i)
        if n<=0:continue
        t=np.arange(n)/SR;env=np.where(t<e-s,1,np.exp(-(t-(e-s))/.16));o[i:i+n]+=x[:n]*(env*g)[:,None]
    return o
def finish(o,name,water=.010):
    r=np.random.default_rng(9);n=int(3.4*SR);t=np.arange(n)/SR;ir=np.zeros((n,2));bp=lambda x,a,b:sosfiltfilt(butter(2,(a,b),'band',fs=SR,output='sos'),x,axis=0)
    for a,b,k,g in((90,500,1,.8),(500,2000,.85,.8),(2000,7000,.45,.4)):ir+=g*bp(r.standard_normal((n,2)),a,b)*np.exp(-6.9*t/(3.0*k))[:,None]
    ir*=np.minimum(1,t/.03)[:,None];ir/=np.sqrt((ir**2).sum(0));w=np.stack([fftconvolve(o[:,c],ir[:,c])[:len(o)] for c in(0,1)],1);x=o+.42*np.vstack([np.zeros((1200,2)),w[:-1200]])
    x=sosfiltfilt(butter(1,6500,'low',fs=SR,output='sos'),x,axis=0);x/=np.sqrt((x**2).mean());x*=.07
    N=len(x);tt=np.arange(N)/SR;W=np.zeros((N,2))
    for c in(0,1):
        q=r.standard_normal(N);k=np.arange(0,N/SR+6,5);W[:,c]=(bp(q,130,600)+.25*bp(q,700,2200))*(.65+.35*np.interp(tt,k,r.uniform(-1,1,len(k))))
    s=6.
    while s<N/SR-6:
        for j in range(r.integers(1,4)):
            z=np.arange(int(.16*SR))/SR;f=r.uniform(330,800)*(1+z*r.uniform(1.5,4));b=np.sin(np.cumsum(f)/SR*2*np.pi)*np.exp(-z/.035)*np.minimum(1,z/.004)*np.clip((.16-z)/.02,0,1);i=int((s+j*.12)*SR);a=r.uniform(.2,.8);W[i:i+len(b)]+=b[:,None]*[a*.5,(1-a)*.5]
        s+=r.uniform(5,11)
    x+=W*water;x*=(np.clip(tt/1.5,0,1)*np.clip((N/SR-tt)/5,0,1))[:,None];wavfile.write('out/'+name+'.wav',SR,np.clip(x*32767*.9,-32767,32767).astype('<i2'))
    print(name,round(N/SR),'s')
def midi(f):
    m=mido.MidiFile(f);O=[]
    for h,t in enumerate(m.tracks[1:]):
        a=0;on={}
        for e in t:
            a+=e.time;b=a/m.ticks_per_beat
            if e.type=='note_on' and e.velocity:on[e.note]=b
            elif e.type in('note_off','note_on') and e.note in on:O.append((on.pop(e.note),b,e.note,h))
    return sorted(O)
def clock(total,bpm,bar,slow):                    # beat -> seconds: unhurried, leaning back at phrase ends
    g=np.arange(0,total+8,.05);q=60/bpm*(1+.025*np.sin(g/bar*.9)+.02*np.sin(g/bar*2.3+1))
    for b,w,k in slow:q*=1+k*np.exp(-((g-b)/w)**2)
    return lambda b:float(np.interp(b,g,np.r_[0,np.cumsum(q[:-1]*.05)]))+.8
def satie():
    A=midi('scores/satie.mid');P=[(0,39,0),(0,31,39),(39,47,70)];S=[]       # both endings, as printed
    for a,b,to in P:S+=[(s-a*3+to*3,e-a*3+to*3,m,h) for s,e,m,h in A if a*3<=s<b*3]
    t=clock(234,63,3,[(39*3-1,2,.22),(231,4,.35),(12,1.5,.06),(60,2,.08),(177,2,.08)]);L=[]
    for s,e,m,h in S:
        same=[x for x in S if abs(x[0]-s)<.01 and x[3]==0];top=h==0 and m==max(x[2] for x in same) and (e-s<1.9 or m>=71);bar=int(s//3)
        g=.80 if top else .34 if h==0 else .46;g*=(.93+.07*np.sin(s/13))*R.uniform(.95,1.05);k=[x[2] for x in same].index(m)*.010 if h==0 else 0
        L.append((t(s)+k+R.uniform(-.006,.006)+(.012 if top else 0),m,g,max(t((bar+1)*3)+.12,t(e)) if bar<77 else t(234)+5))
    finish(mix(L,t(234)+8),'satie',0)
def bach():
    A=midi('scores/bach.mid');t=clock(140,52,4,[(136,3,.45),(92,2,.06),(132,3,.12)]);L=[]
    for s,e,m,h in A:
        bar=int(s//4);p=s%2;sw=.88+.12*np.sin(np.pi*min(1,bar/34)*1.0);g=(.60 if p<.1 else .44 if p<.3 else .40 if h==0 and p%1<.1 else .36)*sw*R.uniform(.94,1.06)
        L.append((t(s)+R.uniform(-.007,.007),m,g,t((bar+1)*4)+.08 if bar<34 else t(140)+4))
    finish(mix(L,t(140)+7),'bach',0)
def lullaby():                                     # traditional melody; this setting is new
    E4,F4,G4,A4,B4,C5,D5,E5,F5,A5=64,65,67,69,71,72,74,76,77,81
    mel=[[E4,A4,C5],[E5],[A5,E5,D5],[C5],[E5,D5,C5],[B4],[D5,F5,E5],[A4],[A4,A4,A4],[F5],[D5,E5,F5],[E5],[A4,C5,E5],[D5],[C5,B4,E5],[A4]]
    ch=[(45,52,60),(45,52,60),(41,53,57),(45,52,60),(45,52,57),(40,52,55),(38,53,57),(45,52,60),(41,53,57),(38,50,57),(43,50,59),(48,55,60),(45,52,60),(43,50,59),(40,52,55),(45,52,60)]
    echo={1:(64,69),3:(64,69),5:(67,71),7:(64,69),9:(65,69),11:(67,72)};under={2:72,4:72,6:69,10:71,14:67};N=[];b=0
    def left(c,b,g=.33,w=1.):N.extend([(b,c[0],.42*w,b+3),(b+1,c[1],g*w,b+3),(b+2,c[2],g*w,b+3)])
    for c,x in(((45,52,60),(76,)),((41,53,57),(72,)),((45,52,60),(71,)),((40,52,55),(67,))):left(c,b);N.append((b,x[0],.42,b+3));b+=3
    for v in(0,1):
        for i,(m,c) in enumerate(zip(mel,ch)):
            left(c,b)
            for j,p in enumerate(m):
                N.append((b+j,p,.78 if i%4!=3 else .70,b+3))
                if v and j==0 and i in under:N.append((b,under[i],.30,b+3))
            if i in echo:
                for j,p in enumerate(echo[i]):N.append((b+1+j,p+(12 if v else 0),.30,b+3))
            b+=3
        if v==0:left((41,53,57),b);N.append((b,72,.40,b+3));b+=3;left((40,52,55),b);N.append((b,71,.38,b+3));b+=3
    end=b
    for c,m in(((41,53,57),[C5]),((43,50,59),[B4]),((45,52,60),[A4])):
        left(c,b,.28,.85);N.append((b,m[0],.50,b+3));b+=3
    N.extend([(b,33,.30,b+6),(b+.5,57,.26,b+6),(b+1,64,.26,b+6),(b+1.5,71,.26,b+6),(b+2,76,.24,b+6)])
    assert all(n[1]%12 in(0,2,4,5,7,9,11) for n in N);print('lullaby notes in scale',len(N))
    t=clock(b+6,62,3,[(11,1.5,.10)]+[(12+o+k*12-1,1.2,.13) for o in(0,54) for k in(1,2,3,4)]+[(end+8,4,.28)])
    finish(mix([(t(s)+R.uniform(-.007,.007)+(.010 if g>.6 else 0),m,g*R.uniform(.95,1.05),t(e)+.10) for s,m,g,e in N],t(b+6)+5),'iliili',0)
def tempo(total,bpm,pts,bar,slow):              # pts: (beat, bpm) joined smoothly
    g=np.arange(0,total+12,.05);k=np.interp(g,[p[0] for p in pts],[p[1] for p in pts]);q=60/k*(1+.022*np.sin(g/bar*.8)+.018*np.sin(g/bar*2.1+1))
    for b,w,a in slow:q*=1+a*np.exp(-((g-b)/w)**2)
    c=np.r_[0,np.cumsum(q[:-1]*.05)];return lambda b:float(np.interp(b,g,c))+.8
def pedal(A,total,step,shift=0):                # change the pedal when the harmony changes, not on a fixed clock
    P=[0.];held=[]
    for b in np.arange(shift,total,step):
        new=[m for s,e,m,h in A if b-.06<=s<b+step-.06];cur=[m for s,e,m,h in A if P[-1]-.13<=s<b-.06];low=[m for m in new if m<74]
        if not new or not cur:continue
        bass=min(cur);clash=any(abs(x%12-y%12) in(1,11) for x in low for y in cur if y<74);nb=[m for s,e,m,h in A if abs(s-b)<.07 and m<55 and m%12!=bass%12 and m<bass+9]
        if clash or nb:P.append(float(b))
    return P+[total+9]
def perform(A,total,t,P,name,mel,g_mel,g_acc,g_bass,env,tail,maxped=6.):
    L=[];on={}
    for s,e,m,h in A:on.setdefault(round(s,2),[]).append((m,h))
    for s,e,m,h in A:
        same=on[round(s,2)];up=[x for x,k in same if k==0];is_m=mel(s,e,m,h,up);low=min(x for x,k in same);v=np.interp(s,*env)
        g=(g_mel if is_m else g_bass if m==low and m<52 else g_acc)*v*R.uniform(.95,1.05);roll=sorted(x for x,k in same).index(m)*.007;end=P[bisect.bisect_right(P,s+.06)]
        off=max(t(e),min(t(end)+.10,t(s)+maxped)) if end<total+1 else t(total)+4;L.append((max(0,t(s)+roll+R.uniform(-.006,.006)+(.010 if is_m else 0)),m,g,off))
    print(name,len(L),'notes; pedal changes',len(P)-1);finish(mix(L,t(total)+tail),name,0)
def moon():
    A=midi('scores/moon.mid');T=276;t=tempo(T,50,[(0,50),(272,50)],4,[(16,2,.06),(164,3,.10),(92,2,.06),(270,4,.25)])
    env=([0,16,60,110,130,160,168,220,250,276],[.85,.9,1,1.05,1.12,.95,.85,1,.8,.6])
    perform(A,T,t,pedal(A,T,1),'moon',lambda s,e,m,h,up:h==0 and m>=59 and m==max(up) and (e-s>.36 or abs(s%1-.75)<.02),.76,.33,.42,env,7)
def clair():
    A=midi('scores/clair.mid');T=324;b=4.5;t=tempo(T,60,[(0,56),(14*b,56),(26*b,60),(27*b,72),(36*b,74),(40*b,80),(42*b,74),(43*b,64),(50*b,60),(51*b,57),(T,52)],b,[(14*b-1,2,.15),(26*b-1,3,.18),(43*b-1,2,.15),(51*b-2,3,.2),(T-6,5,.35)])
    env=([0,14*b,18*b,24*b,26*b,36*b,41*b,43*b,51*b,65*b,T],[.78,.75,.85,.98,.75,.85,1.05,.78,.70,.66,.5])
    perform(A,T,t,pedal(A,T,1.5),'clair',lambda s,e,m,h,up:h==0 and m==max(up) and (e-s>.3 or m>=70),.80,.36,.42,env,7)
def traum():
    A=midi('scores/traum.mid');S=[x for x in A if x[0]<32.4]                     # pickup + bars 1-8
    B=[(s,min(e,32.5),m,h) for s,e,m,h in S]+[(s+32,e+32,m,h) for s,e,m,h in A if s>.5]
    B=sorted(B);T=129;t=tempo(T,58,[(0,56),(T,56)],4,[(31,2,.35),(63,2,.35),(97-1,2,.12),(119,1.6,.45),(127,2.5,.5),(17,1.5,.08)])
    env=([0,16,32,48,64,80,96,112,119,124,T],[.8,.85,.75,.82,.75,.88,.78,.85,.95,.72,.55])
    perform(B,T,t,pedal(B,T,1),'traum',lambda s,e,m,h,up:h==0 and m==max(up),.80,.40,.42,env,7)
ALL=dict(bach=bach,clair=clair,satie=satie,traum=traum,moon=moon,iliili=lullaby)
if __name__=='__main__':
    for k in sys.argv[1:] or ALL:ALL[k]()
