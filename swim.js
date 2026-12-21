/* A swimming betta: thrust, drag, momentum and braking decide how it moves (port of the motion kit).
   Lengths are body lengths, time is seconds, angles are radians. x right, y down, z toward the viewer.
   heading 0 = facing left, 90 = facing the viewer, 180 = facing right. */
const HZ=240,DT=1/HZ,STRIDE=.70,DRAG=.62,PI=Math.PI,TAU=2*PI,rad=d=>d*PI/180,clamp=(x,a,b)=>x<a?a:x>b?b:x,smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x)),bell=(x,p=.38)=>x<=0||x>=1?0:Math.sin(PI*x**(Math.log(.5)/Math.log(p)))**1.5,wrap=a=>((a+PI)%TAU+TAU)%TAU-PI,ease=(a,b,t)=>a+(b-a)*(1-Math.exp(-DT/t));
const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const RING=512;
class Swimmer{
  constructor(seed,pos,deg,light=1){
    const r=this.r=rng(seed+11);this.p=[...pos];this.v=[0,0,0];this.yaw=rad(deg);this.pitch=0;this.light=light;   // light: short fins turn and stop more easily
    Object.assign(this,{n:0,wave:0,fq:0,f_:0,a_:0,bend:0,phL:0,phR:2,rowL:.7,rowR:.7,bL:0,bR:0,tuck:0,fold:0,open:0,roll:0,q:0,att:0,gill:0,mouth:0,puff:0,nod:0,lag:.4,yr:0,u:0,eye:null,E:[0,0,1],food:null,act:''});
    this.nz=Array.from({length:8},()=>r()*9);this.home=[...pos];this.H={yaw:new Float32Array(RING).fill(this.yaw),wave:new Float32Array(RING),amp:new Float32Array(RING),bend:new Float32Array(RING),lag:new Float32Array(RING).fill(.4)};
    this.floor=1;this.gz={x:0,a0:0,a1:0,t0:-9,next:1,way:1}}
  get t(){return this.n*DT}
  h(){const c=Math.cos(this.pitch);return[-Math.cos(this.yaw)*c,-Math.sin(this.pitch),Math.sin(this.yaw)*c]}
  snout(){const h=this.h(),p=this.p;return[p[0]+h[0]*.43,p[1]+h[1]*.43,p[2]+h[2]*.43]}
  step({f=0,amp=1,turn=0,pitch=null,push=[0,0,0],bend=null,brake=0,kick=0,row=null,gill=0,mouth=0,puff=0,nod=0,spread=0,look=null,beats=0,pk=5.5,gain=1,stiff=false}={}){
    const s=this,t=s.t;s.f_=ease(s.f_,f,.045);s.a_=ease(s.a_,f>0?amp:0,f>0?.05:.11);s.wave+=TAU*s.f_*DT;s.fq=ease(s.fq,f,.16);
    const h=s.h(),sd=[Math.sin(s.yaw),0,Math.cos(s.yaw)],v=s.v,u=v[0]*h[0]+v[1]*h[1]+v[2]*h[2],sp=Math.hypot(...v);s.u=u;
    const ut=STRIDE*s.f_*s.a_**.8,pulse=1-.65*Math.cos(2*s.wave),bb=Math.max(s.bL,s.bR),cd=DRAG*(1+.5*s.gill+.9*bb-.25*s.fold)*(.55+.45*s.light);
    const a=cd*ut*ut*pulse*gain+kick-cd*u*Math.abs(u)-.16*u-1.5*bb*Math.sign(u)*Math.min(1,Math.abs(u)*3)+push[0];
    const l=[v[0]-u*h[0],v[1]-u*h[1],v[2]-u*h[2]],nl=Math.hypot(...l),up=-push[1]-.55*(1-s.tuck)*(s.rowL*Math.sin(s.phL)+s.rowR*Math.sin(s.phR));
    for(let i=0;i<3;i++){v[i]+=(a*h[i]-l[i]*(2.4+5.5*nl)+(i===1?up:0)+sd[i]*push[2])*DT;s.p[i]+=v[i]*DT}
    s.yr=ease(s.yr,turn,.018);s.yaw+=s.yr*DT;
    s.q+=(pitch!==null?pk*pk*(pitch-s.pitch)-2*pk*s.q:-9*s.pitch-6*s.q)*DT;s.pitch+=s.q*DT;
    s.bend=ease(s.bend,bend===null?clamp(.16*s.yr,-.75,.75):bend,bend===null?.030:.012);
    s.lag=clamp(ease(s.lag,stiff?.10:Math.min(.40,.75/Math.max(sp,.4)),stiff?.08:.25),s.lag-1.1*DT,s.lag+.28*DT);          // never grows so fast that the tail would relive an old turn
    s.fold=ease(s.fold,clamp((u-.35)/1.7,0,1)**.8*.95*(1-spread),.12);s.open=ease(s.open,Math.max(gill,.75*brake,.45*Math.min(1,Math.abs(s.yr)/2)),.22);s.gill=ease(s.gill,gill,.13);
    s.tuck=ease(s.tuck,clamp((u-.40)/.5,0,1)*(1-brake),.07);s.bL=ease(s.bL,clamp(brake,0,1),.035);s.bR=ease(s.bR,clamp(brake,0,1),.035);
    const w=clamp(Math.abs(s.yr)/1.6,0,1),e=Math.min(1,(Math.abs(push[0])+Math.abs(push[1])+Math.abs(push[2]))/.5),base=row===null?.55+.35*e+.10*Math.sin(t*1.3+s.nz[0]):row,o=Math.sign(s.yr)*w;
    s.rowL=ease(s.rowL,clamp(base*(1+.45*o),.12,1.15),.12);s.rowR=ease(s.rowR,clamp(base*(1-.45*o),.12,1.15),.12);
    const b=(beats?beats*1.45:2.65+.55*e+.5*w+clamp(-1.6*v[1],-.6,.8))*(1+.10*Math.sin(t*.9+s.nz[1])),d=push[0]<-.12?-1:1;s.phL+=TAU*b*DT*d;s.phR+=TAU*b*(1+.05*Math.sin(t*.5+s.nz[2]))*DT*d;
    s.roll=ease(s.roll,clamp(-.10*s.yr,-.26,.26)*Math.min(1,.4+sp)+rad(1.3)*Math.sin(t*1.1+s.nz[3]),.12);
    s.mouth=ease(s.mouth,mouth,.010);s.puff=ease(s.puff,puff,.030);s.nod=ease(s.nod,nod,.012);
    s.att=ease(s.att,look?1:0,look?.03:.06);if(look){let E=look==='viewer'?[0,0,1]:[look[0]-s.p[0]-h[0]*.28,look[1]-s.p[1]-h[1]*.28,look[2]-s.p[2]-h[2]*.28];const m=Math.hypot(...E)+1e-9;s.E=E.map(x=>x/m)}
    const F=s.food;if(F&&F.on){for(let i=0;i<3;i++)F.v[i]+=((i===1?F.sink:0)-F.v[i])*3*DT;const n=s.snout(),m=n.map((x,i)=>x-F.p[i]),D=Math.hypot(...m);if(s.mouth>.25&&D<.30){const k=150*s.mouth*Math.max(.05,1-D/.32)**2*DT/(D+1e-6);for(let i=0;i<3;i++)F.v[i]+=m[i]*k}for(let i=0;i<3;i++)F.p[i]+=F.v[i]*DT;if(F.p[1]>s.floor){F.p[1]=s.floor;F.v=[0,0,0]}if(s.mouth>.2&&D<.045)F.on=false}
    s.gaze();s.n++;const i=s.n&RING-1,H=s.H;H.yaw[i]=s.yaw;H.wave[i]=s.wave;H.amp[i]=s.a_;H.bend[i]=s.bend;H.lag[i]=s.lag}
  gaze(){const g=this.gz,t=this.t,r=this.r;if(t-g.t0<.05){const p=(t-g.t0)/.05;g.x=g.a0+(g.a1-g.a0)*p*p*(3-2*p);return}     // eyes hold, then snap
    g.x=clamp(g.x-this.yr*DT*(Math.abs(g.x)<.3?1:0),-.35,.35);if(t>g.next){g.a0=g.x;g.a1=Math.abs(this.yr)>.25?clamp(-Math.sign(this.yr)*.22*r(),-.3,.3):g.way*(.05+.16*r());if(r()<.45)g.way*=-1;g.t0=t;g.next=t+.35+r()*1.6}}
  at(a,t){const x=clamp(this.n+(t-this.t)*HZ,this.n-RING+2,this.n),i=Math.floor(x),k=x-i,p=a[i&RING-1];return k?p+(a[i+1&RING-1]-p)*k:p}
  hold({target=null,k=1.1,cap=.30,drift=.05,vy=0}={}){const q=target||this.home,n=this.nz,t=this.t,v=this.v,a=[k*(q[0]+drift*Math.sin(.8*t+n[4])-this.p[0])-v[0],k*(q[1]+.7*drift*Math.sin(.63*t+n[5])-this.p[1])-(v[1]-vy),k*(q[2]+drift*Math.sin(.7*t+n[6])-this.p[2])-v[2]];a[1]+=2.4*vy;const h=this.h();
    return[clamp(a[0]*h[0]+a[1]*h[1]+a[2]*h[2],-cap,cap),clamp(-a[1],-cap,cap),clamp(a[0]*Math.sin(this.yaw)+a[2]*Math.cos(this.yaw),-cap*.5,cap*.5)]}
  rest(k=.35){this.home=this.p.map((x,i)=>x+this.v[i]*k)}
  gulp(t,M){let m=0;for(const[b,d,a]of M)m=Math.max(m,a*smooth((t-b)/(.30*d))*smooth((b+d-t)/(.38*d)));return m}
  *hover(sec,{look=null,pitch=null,drop=0,mouth=[]}={}){this.rest();const t0=this.t,e=t0+sec;while(this.t<e){const t=this.t,k=smooth((t-t0)/.6);this.home[1]+=drop*DT*k;this.step({f:.9,amp:.13,gain:0,turn:.10*Math.sin(.7*t+this.nz[7])+.06*Math.sin(1.9*t+this.nz[1]),pitch:(pitch===null?rad(3)-.5*drop:pitch)+rad(2)*Math.sin(.5*t+this.nz[2]),push:this.hold({cap:.30+2*Math.abs(drop),vy:drop*k*smooth((e-t)/.5)}),look,mouth:this.gulp(t-t0,mouth),puff:this.gulp(t-t0-.35,mouth),spread:1});yield}}
  *turn(deg,{sec=0,look=null,drop=0}={}){const a=rad(deg),T=sec||(.45+Math.abs(deg)*.0098)*(.8+.2*this.light),n=T*HZ|0,A=.5773;this.rest(.3);for(let i=0;i<n;i++){const x=i/n;this.home[1]+=drop*DT;this.step({f:x<.45?1.1:.9,amp:.35*bell(x,.3)+.10,gain:.5,turn:a/T*bell(x)/A,pitch:rad(2),push:this.hold({cap:.22}),look,spread:1});yield}}
  *face(deg,q){const d=wrap(rad(deg)-this.yaw)*180/PI;if(Math.abs(d)>6)yield*this.turn(d,q)}
  *escape(deg,power=1,coast=.8,up=0){const a=rad(deg),g=Math.sign(a),s=this,n1=.125*HZ|0,n2=.14*HZ|0,n4=.42*HZ*power|0;
    for(let i=0;i<n1;i++){const x=i/n1;s.step({turn:.62*a/.125*1.57*Math.sin(PI*Math.min(1,x*.92+.06)),bend:g*1.75*smooth(x*1.05),pitch:.4*up,pk:14,row:1,brake:.4,stiff:true});yield}
    for(let i=0;i<n2;i++){const x=i/n2;s.step({f:3.5,amp:.5,gain:0,turn:.38*a/.14*1.57*Math.sin(PI*x),bend:g*(1.75-2.75*smooth(x)),stiff:true,kick:17*power*Math.sin(PI*Math.min(1,x*1.02)),pitch:up,pk:14});yield}
    for(let i=0;i<24;i++){s.step({f:5.5,amp:.7,gain:.6*power,bend:-g*(1-smooth(i/24)),pitch:up,stiff:true});yield}
    for(let i=0;i<n4;i++){const x=i/n4;s.step({f:5.6*(1-.45*x),amp:1-.35*x,gain:power,pitch:up});yield}
    const e=s.t+coast;while(s.t<e){s.step({pitch:.3*up});yield}}
  steer(aim,cap,k=3.2){const d=aim.map((x,i)=>x-this.p[i]),er=wrap(Math.atan2(d[2],-d[0])-this.yaw);return[clamp(k*er,-cap,cap),er,Math.atan2(-d[1],Math.max(Math.hypot(d[0],d[2]),.15)),Math.hypot(...d)]}
  *go(to,speed=.8,{stop=true,near=.35,look=null,style='glide',max=14,wmax=2.6}={}){const s=this,e=s.t+max;let on=true,w0=s.wave;
    while(s.t<e){let[w,er,pt,d]=s.steer(to,wmax);const h=s.h(),u=s.v[0]*h[0]+s.v[1]*h[1]+s.v[2]*h[2],al=Math.max(0,Math.cos(er));if(d<near+(stop?.42*u*u/(.9+u):0))break;pt=clamp(pt,-rad(32),rad(32));
      if(style==='row'){s.step({f:.9,amp:.12,gain:0,turn:w,pitch:pt*.7,push:[clamp(2.2*(speed*al-u),-.5,.5),clamp(1.6*(-(to[1]-s.p[1])*.6+s.v[1]),-.3,.3),0],look});yield;continue}
      if(style==='glide'){if(on&&(u>speed*1.22||s.wave-w0>TAU*2.6))on=false;else if(!on&&u<speed*.72){on=true;w0=s.wave}}
      let f=on||style==='steady'?clamp(speed*1.42/STRIDE,1.1,8):0;if(Math.abs(er)>1)f=Math.min(f,1.4);
      s.step({f,amp:f?(.45+.55*al)*Math.min(1,.62+.3*speed):0,turn:w,pitch:pt*Math.min(1,.35+Math.max(u,0)),look});yield}
    if(stop)yield*s.brake()}
  *brake(to=.10,sec=1){const e=this.t+sec;while(this.t<e&&this.u>to){this.step({brake:1,pitch:rad(4),spread:1});yield}this.home=[...this.p]}
  *back(sec=1.2,speed=.25,look=null){const e=this.t+sec;while(this.t<e){this.step({f:.8,amp:.12,gain:0,push:[clamp(3*(-speed-this.u),-.6,.6),0,0],row:1,beats:2.3,pitch:rad(4),look,spread:1});yield}this.home=[...this.p]}
  *still(sec,q={}){const e=this.t+sec;while(this.t<e){this.step({...q,push:q.hold?this.hold():q.push});yield}}
  *hunt(){const s=this,F=s.food,t0=s.t;let st=null;s.home=[...s.p];while(s.t-t0<.22){s.step({f:.9,amp:.12,gain:0,push:s.hold(),look:F.p});yield}
    const e=s.t+30;while(s.t<e&&F.on){const m=s.snout(),D=Math.hypot(...F.p.map((x,i)=>x-m[i])),[w,er]=s.steer(F.p,3.2,4),q=F.p.map((x,i)=>x-s.p[i]),hd=Math.hypot(q[0],q[2]),pt=clamp(Math.atan2(-q[1],Math.max(.2,hd)),-1,1),u=s.u,al=Math.max(0,Math.cos(er))**2;
      if(D>.75){const on=u<Math.min(1.5,.7+.6*D)*al&&Math.abs(er)<1.1;s.step({f:on?3:0,amp:on?.85*al:0,turn:w,pitch:pt,push:[0,clamp(-.9*q[1],-.5,.5),0],look:F.p})}
      else{const gap=D-.19,v=clamp(1.6*gap,-.15,.45)*al;s.step({f:.9,amp:.10,gain:0,turn:clamp(5*er,-2.5,2.5),pitch:pt,push:[clamp(4*(v-u),-.9,.8),clamp(4*(s.v[1]-F.v[1])-2.4*F.v[1]-1.5*(q[1]+Math.sin(pt)*hd/Math.max(.3,Math.cos(pt))),-1.1,1.1),0],look:F.p,spread:1,brake:u>.5?.5:0,pk:7});if(D<.27&&(Math.abs(er)<.2||hd<.42)&&st===null)st=s.t;else if(st!==null&&D>.34)st=null}
      if(st!==null&&s.t-st>.3&&F.on){yield*s.strike();if(!F.on)break;st=null}yield}
    F.on=false;s.home=[...s.p];for(const k of[10,7])yield*s.chew(k===10?1:.65,k)}
  *strike(){const s=this,F=s.food,g=s.r()<.5?1:-1;for(let i=0;i<24;i++){s.step({bend:g*.85*smooth(i/24),push:s.hold({target:s.p,cap:.4}),look:F.p,pitch:s.pitch,row:.4,pk:9});yield}
    let o=null;const n=.26*HZ|0;for(let i=0;i<n;i++){const x=i/n,m0=s.snout(),D=F.on?Math.hypot(...F.p.map((y,j)=>y-m0[j])):0;if(o===null&&(D<.185||x>.18))o=s.t;const q=o===null?-1:s.t-o,m=q<0?0:F.on||q<.06?smooth(q/.045):smooth((.17-q)/.09),qv=F.p.map((y,j)=>y-s.p[j]);
      s.step({bend:g*(.85-1.6*smooth(x/.45)+.75*smooth((x-.45)/.55)),f:4,amp:x<.6?.5:0,gain:0,kick:x<.42?9.5*Math.sin(PI*x/.42):0,turn:F.on?2*s.steer(F.p,4)[0]:0,mouth:m,nod:rad(9)*m,puff:q>0?smooth((q-.07)/.06):0,brake:smooth((x-.5)/.25),pitch:F.on?Math.atan2(-qv[1],Math.max(.2,Math.hypot(qv[0],qv[2]))):s.pitch,look:F.on?F.p:null,pk:10});yield}
    const m=s.mouth;for(let i=0;i<96;i++){const q=i/96;s.step({mouth:m*(1-smooth(q/.22)),puff:1-smooth(q/.55),brake:1-smooth((q-.45)/.5),nod:rad(5)*(1-q),pitch:s.pitch*.97,push:[-.35*(1-q),0,0],spread:1});yield}s.home=[...s.p]}
  *chew(sec,deg){const n=sec*HZ|0;for(let i=0;i<n;i++){const x=i/n,c=Math.sin(TAU*7.3*i*DT),e=smooth(x/.12)*smooth((1-x)/.2);this.step({f:.9,amp:.12,gain:0,nod:rad(deg)*e*Math.max(0,c),mouth:.2*e*Math.max(0,-c),puff:.35*e*Math.max(0,c),push:this.hold(),pitch:rad(6),spread:1});yield}}
  *flare(sec=3,side=false,beats=0){const s=this;s.rest(.2);const t0=s.t;while(s.t-t0<sec){const t=s.t-t0,g=smooth(t/.45)*smooth((sec-t)/.6),k=side&&beats&&t>.9&&t<.9+beats/1.6?1:0;s.step({f:k?1.6:.9,amp:k?.95:.12,gain:.25*k,gill:g,spread:1,push:s.hold({cap:.5,k:2.2,drift:.03}),brake:.35*k,turn:.12*Math.sin(1.3*t),bend:(side?.30*Math.sin(1.5*t):.16*Math.sin(1.7*t))*g,pitch:rad(5),look:side?null:'viewer'});yield}}
}
/* ---------------- character: every fish gets a temperament, then its own small variations on it */
const MOODS={
  Calm:{say:'drifts, sinks and rises slowly',pace:.55,deep:[-.9,.2],w:{drift:5,float:5,wander:3,look:1,flare:.2,show:.3,dart:.1,back:.5,peek:1}},
  Curious:{say:'keeps coming over to look at you',pace:.8,deep:[-.7,.8],w:{drift:2,float:1.5,wander:3,look:5,flare:.3,show:.4,dart:.3,back:1.5,peek:3}},
  Bold:{say:'flares its gills at anything, you included',pace:.95,deep:[-.3,.8],w:{drift:1.5,float:1,wander:2.5,look:1.5,flare:4,show:3,dart:.7,back:.5,peek:.5}},
  Playful:{say:'zigzags, darts and doubles back',pace:1.2,deep:[-1.3,.6],w:{drift:1,float:1,wander:5,look:1.5,flare:.4,show:.6,dart:4,back:1,peek:1}},
  Shy:{say:'stays further back and startles easily',pace:.75,deep:[-2.6,-1.1],w:{drift:4,float:2,wander:3,look:.6,flare:0,show:.2,dart:1.6,back:2.5,peek:2}},
  Graceful:{say:'makes long glides and wide, slow turns',pace:.8,deep:[-1.2,.4],w:{drift:1.5,float:3,wander:6,look:1,flare:.2,show:1.5,dart:0,back:.3,peek:.6}},
  Showy:{say:'turns side-on and spreads every fin',pace:.75,deep:[-.5,.5],w:{drift:1.5,float:1.5,wander:2.5,look:1.5,flare:1.2,show:6,dart:.3,back:.5,peek:.5}}};
function*mind(s,mood,room){
  const M=MOODS[mood],r=s.r,R=(a,b)=>a+(b-a)*r(),w={};for(const k in M.w)w[k]=M.w[k]*R(.6,1.5);const pace=M.pace*R(.88,1.14);
  const pick=()=>{let z=0;for(const k in w)z+=w[k];let q=r()*z;for(const k in w)if((q-=w[k])<0)return k;return'drift'};
  const gulps=n=>r()<.45?[[R(.4,Math.max(.5,n-1.6)),R(.8,1.1),R(.3,.6)]]:[],deep=()=>R(...M.deep),right=()=>Math.cos(s.yaw)<0,spot=side=>{const z=deep(),k=1-z/6;return[side*R(.12,.62)*room.x*k,R(room.top,room.low)*k,z]};
  const keepIn=function*(){const k=1-s.p[2]/6;if(s.p[1]>room.low*k+.15)yield*s.hover(1.6,{drop:-.28});else if(s.p[1]<room.top*k-.15)yield*s.hover(1.6,{drop:.28})};
  const sideOn=function*(){const x=s.p[0];yield*s.face(x>.15?180:x<-.15?0:right()?180:0)};
  const wander=function*(k=1){const side=s.p[0]>0?-1:1,to=spot(side);yield*s.go(to,pace*k*R(.85,1.2),{style:r()<.2*(1.3-pace)?'row':'glide',near:.3,wmax:mood==='Graceful'?1.7:2.6})};
  let last='';if(!(s.food&&s.food.on)&&s.t<1){s.act='wander';yield*wander()}
  for(;;){if(s.food&&s.food.on){s.act='feed';yield*s.hunt();continue}
    let k=pick();if(k===last&&r()<.7)k=pick();last=s.act=k;
    if(k==='drift'){const n=R(2,4.5);yield*s.hover(n,{mouth:gulps(n)})}
    else if(k==='float'){const n=R(2.2,4),d=(s.p[1]>(room.top+room.low)/2?-1:1)*R(.10,.26);yield*s.hover(n,{drop:d,mouth:gulps(n)})}
    else if(k==='wander'){yield*wander();yield*s.hover(R(.4,1.4))}
    else if(k==='look'){if(r()<.6)yield*s.go([s.p[0]*.5,clamp(s.p[1],room.top*.6,room.low*.6),Math.min(M.deep[1],1)],pace*.8,{near:.3,look:'viewer'});yield*s.face(90+R(-8,8),{look:'viewer'});const n=R(1.4,3);yield*s.hover(n,{look:'viewer',mouth:gulps(n)});if(r()<.35)yield*s.back(R(.8,1.4),.22,'viewer');yield*sideOn()}
    else if(k==='flare'){yield*s.face(90+R(-16,16),{look:'viewer'});yield*s.flare(R(2,3.4));yield*sideOn()}
    else if(k==='show'){yield*sideOn();yield*s.flare(R(2.6,4.2),true,r()<.7?1+(r()*3|0):0);yield*s.hover(R(.5,1.2))}
    else if(k==='dart'){const t=spot(s.p[0]>0?-1:1),a=s.steer(t,9)[1]*180/PI;yield*s.escape(Math.abs(a)<25?25*(Math.sign(a)||1):a,R(.45,.8)*(.6+.4*pace),.35,clamp((s.p[1]-t[1])*.4,-.3,.3));yield*s.go(t,pace*1.3,{near:.4})}
    else if(k==='back'){yield*s.back(R(.8,1.6),R(.16,.28));yield*s.hover(R(.6,1.5))}
    else if(k==='peek'){const a=R(35,70)*(right()?-1:1);yield*s.turn(a,{look:'viewer'});yield*s.hover(R(1,2.2),{look:'viewer'});yield*(r()<.5?sideOn():s.turn(-a))}
    yield*keepIn();if(Math.abs(s.p[0])>room.x*1.15*(1-s.p[2]/6))yield*wander()}}
