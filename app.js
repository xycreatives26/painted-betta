{
const $=i=>document.getElementById(i),root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const css=c=>`rgb(${c.map(v=>Math.round(clamp(v,0,1)*255)).join()})`,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const hsv=([r,g,b])=>{const m=Math.max(r,g,b),d=m-Math.min(r,g,b);let h=0;if(d)h=m===r?((g-b)/d+6)%6:m===g?(b-r)/d+2:(r-g)/d+4;return[h/6,m?d/m:0,m]};
const rgb=(h,s,v)=>[5,3,1].map(n=>{const k=(n+h*6)%6;return v-v*s*clamp(Math.min(k,4-k),0,1)});
// ---------- the backgrounds: near = colour right behind the fish, time = how well each part of the day suits it
const DAY=['early morning','daytime','early evening','evening','late night'],part=h=>h>=5&&h<9?0:h>=9&&h<16?1:h>=16&&h<19?2:h>=19&&h<23?3:4;
const BG=[
 {n:'Gallery wall',lit:0,near:()=>[.96,.95,.92],time:[1,.92,.6,.2,.1],say:'a plain wall lets every colour show as painted'},
 {n:'Colour wash',lit:0,near:f=>mix(f.pal.reduce((s,c)=>s.map((v,k)=>v+c[k]/f.pal.length),[0,0,0]),[.92,.91,.88],.45),time:[.95,.9,.85,.3,.2],say:'the painting’s own colours fill the room'},
 {n:'Light box',lit:0,near:()=>[.99,.99,.98],time:[.7,1,.5,.2,.1],say:'light shines through the fins'},
 {n:'Dark gallery',lit:1,near:()=>[.36,.36,.36],time:[.2,.62,.95,.85,.6],say:'one spotlight keeps the colours true'},
 {n:'Backlit glow',lit:1,near:f=>mix([.03,.03,.05],f.glow,.62),time:[.2,.2,.95,1,.75],say:'the light comes from the painting itself'},
 {n:'Deep water',lit:1,near:f=>rgb(f.hue,.4*f.sat,.34),time:[.1,.4,.85,.85,1],say:'the water takes the painting’s main colour'},
 {n:'Moonlit water',lit:1,near:()=>[.25,.35,.46],time:[.2,.4,.8,.85,1],say:'soft light falls from above'}];
const stand=(f,b)=>{const B=lab(b.near(f));return f.c.reduce((s,c,i)=>{const L=lab(c);return s+f.w[i]*Math.min(1,Math.hypot(L[0]-B[0],L[1]-B[1],L[2]-B[2])/48)},0)};
// a light box washes out pale fin edges
const pale=f=>f.c.reduce((s,c,i)=>s+(lab(c)[0]>73?f.w[i]:0),0);
const suggest=(f,h)=>{let best=0,top=-1;BG.forEach((b,i)=>{const s=.42*b.time[part(h)]+.58*stand(f,b)-(b.n==='Light box'?.2*pale(f):0);if(s>top)top=s,best=i});return best};
const thumb=(i,f)=>{const g=css(f.glow),w=0;return['linear-gradient(#f3f0e9,#dedbd2)',`linear-gradient(150deg,${css(mix(f.pal[0],[1,1,1],.5))},${css(mix(f.pal[2],[1,1,1],.4))},${css(mix(f.pal[1],[1,1,1],.5))})`,'radial-gradient(circle at 50% 43%,#fff 25%,#c9cdd3)','radial-gradient(circle at 50% 40%,#68686b,#1f1f22 75%)',`radial-gradient(circle at 50% 43%,${g} 4%,#0b0c11 72%)`,`radial-gradient(circle at 50% 43%,${css(rgb(f.hue,.4*f.sat,.42))},${css(rgb(f.hue,.62*f.sat,.1))} 78%)`,'linear-gradient(#6b9ccb,#33516b 35%,#0c1720)'][i]};
// ---------- one fish and its colours, as the backgrounds need them
const study=b=>{const f={...b,c:b.colours.map(hex),w:b.colours.map(()=>1/b.colours.length),pal:b.painting[4].map(hex)};while(f.pal.length<5)f.pal.push(f.pal[f.pal.length%b.painting[4].length]);
  const H=f.pal.map(hsv),viv=H.map((q,i)=>Math.max(.03,q[1]*q[2])*(i===0?2.2:i===1?1.3:1)),h0=H[viv.indexOf(Math.max(...viv))];f.hue=h0[0];f.sat=Math.min(1,h0[1]*2.2);       // a grey painting gets grey water
  const s=H.map(([h,s,v])=>{const d=Math.min(Math.abs(h-h0[0]),1-Math.abs(h-h0[0]))*2;return v**1.5*(.35+d*Math.min(1,s*2.2)+.25*(1-s))}),a=f.pal[s.indexOf(Math.max(...s))],m=Math.max(...a);f.glow=mix(a.map(v=>v/m),[1,.98,.94],.25);return f};
// ---------- state
let keep={};try{keep=JSON.parse(localStorage.paintedBetta||'{}')}catch(e){}
const s={seed:0,want:{},mine:false,pick:Number.isInteger(keep.pick)&&BG[keep.pick]?keep.pick:-1,hour:null,fed:!!keep.fed};
const now=()=>new Date(),hourNow=()=>s.hour??now().getHours()+now().getMinutes()/60;
const shift=()=>{const d=now(),a=new Date(d);a.setMinutes(0,0,0);if(d.getHours()>=18)a.setHours(18);else if(d.getHours()>=6)a.setHours(6);else{a.setDate(a.getDate()-1);a.setHours(18)}return a};
const turnNo=()=>{const a=shift();return Math.round(Date.UTC(a.getFullYear(),a.getMonth(),a.getDate())/864e5)*2+(a.getHours()>=18?1:0)};
s.seed=turnNo();let fish=study(breed(s.seed));
const chosen=()=>s.pick<0?suggest(fish,hourNow()):s.pick;
// ---------- the water behind it
const VS='attribute vec3 pos;varying vec2 q;void main(){q=pos.xy*.5+.5;q.y=1.-q.y;gl_Position=vec4(pos.xy,0.,1.);}';
const FS=`precision highp float;varying vec2 q;uniform vec2 R;uniform float T,M,flare,dim,cy,cx;uniform int A,B;uniform vec3 P[5],G,LO,HI;uniform vec2 sh;uniform sampler2D V;
#define C vec2(cx,cy)
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float al(vec2 px){vec2 u=px/R;return texture2D(V,vec2(u.x,1.-u.y)).r*step(0.,u.x)*step(u.x,1.);}
float soft(vec2 px,float r){float s=0.,a=hash(q*R)*6.28;for(int i=0;i<32;i++){float f=float(i)+.5;s+=al(px+r*sqrt(f/32.)*vec2(cos(f*2.4+a),sin(f*2.4+a)));}return s/32.;}
float spot(vec2 px,vec2 c,float r,float p){return exp(-pow(length(px-c)/(1.414*r),p));}
vec3 ground(int k,vec2 px){
  float w=min(R.x,R.y*(R.x>R.y?.86:.62)),y=px.y/R.y;vec2 c=C*R;
  if(k==0){float d=length((px-c)/vec2(R.x*.75,R.y*.42));return vec3(.965,.953,.925)-.07*clamp(d-.35,0.,1.2);}
  if(k==1){vec3 s=vec3(0.);float n=0.;for(int i=0;i<5;i++){float f=float(i);vec2 o=vec2(.5+.46*sin(f*2.1+.6+T*.05),.5+.46*cos(f*1.7+T*.04))*R;float g=exp(-dot(px-o,px-o)/(2.*w*w*.22));s+=P[i]*g;n+=g;}s/=n+.0001;float g=dot(s,vec3(.333));return (g+(s-g)*.8)*.55+vec3(.925,.91,.878)*.45;}
  if(k==2)return vec3(.77,.784,.808)+spot(px,c,w*.62,2.2)*vec3(.243,.223,.196);
  if(k==3){float cone=clamp(1.-abs(px.x-cx*R.x)/(w*.11+px.y*.42),0.,1.)*clamp(1.-y/.75,0.,1.);return vec3(.118,.118,.13)+spot(px,C*R,w*.56,2.4)*.245+cone*.06;}
  if(k==4){float b=1.+.05*sin(T*.7)+.10*flare;return vec3(.027,.031,.047)+G*(spot(px,c,w*.30,2.)*.66+spot(px,c,w*.61,1.7)*.30)*b*dim;}
  if(k==5){float d=length((px-c)/vec2(w*.75,R.y*.42));vec3 o=LO+(HI-LO)*pow(clamp(1.-d*.8,0.,1.),1.5);float r=sin(px.x/w*9.+T*.11)*sin(px.x/w*4.3-T*.07+1.);return o+r*.035*clamp(1.-y*1.3,0.,1.);}
  vec3 o=vec3(.018,.04,.07)+spot(px,vec2(.5*R.x,-.06*R.y),R.y*.56,2.)*vec3(.275,.38,.5);float s=0.;
  for(int i=0;i<6;i++){float f=float(i),x=.5+.17*sin(f*2.3+T*.03),a=.4*sin(f*1.9+.5+T*.05);float d=(px.x/R.x-x-a*(y+.05)*R.y/R.x)/(.05+.05*fract(f*.37)+y*.06);s+=exp(-d*d)*(.35+.6*fract(f*.61));}
  return o+s*pow(clamp(1.-y/.8,0.,1.),1.3)*vec3(.10,.13,.16)*.85*dim;}
void main(){vec2 px=q*R;vec3 bg=mix(ground(A,px),ground(B,px),M);bg+=(hash(px)-.5)*.004;float w=min(R.x,R.y*(R.x>R.y?.86:.62));if(sh.x>.01)bg*=1.-sh.x*soft(px-vec2(.018,.05)*w,.02*w+sh.y*w);gl_FragColor=vec4(bg,1.);}`;
const LAY=`precision highp float;varying vec2 q;uniform sampler2D V;uniform vec2 R;uniform float grain;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}void main(){vec2 p=q*R;gl_FragColor=vec4(texture2D(V,vec2(q.x,1.-q.y)).rgb+(h(p)+h(p+71.)-1.)*.006+(h(floor(p*.6))-.5)*grain,1.);}`;
// how each background lights the fish: colour, [through the fins, body, rim, from above], shadow [strength, softness]
const light=k=>{const hi=rgb(fish.hue,.4*fish.sat,.4),m=Math.max(...hi);return[[[1,.99,.96],[0,1,0,0],[.20,.030]],[[1,.99,.96],[0,1,0,0],[.12,.05]],[[1,.99,.96],[.75,.90,.20,0],[0,.03]],[[1,.957,.886],[.15,1.05,.10,0],[.45,.030]],[fish.glow,[1,.82,.75,0],[0,.03]],[mix(hi.map(v=>v/m),[1,1,1],.6),[.35,.95,.35,0],[0,.03]],[[.81,.886,1],[.5,.90,.45,1],[0,.03]]][k]};
const cv=$('sea'),room={x:1.5,top:-1.5,low:1.1};let gl,betta,PG,PL,quad,shadow,small,S=130,cy=.47,cx=.5,ox=0,oy=0,drop=1,swim=null,brain=null,leaving=0,from=chosen(),to=from,t0=-9,last=0,acc=0,slow=0,frames=0,ready=false;
const fail=m=>{$('load').hidden=false;$('load').textContent=m};
const boot=()=>{
  gl=cv.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)return fail('This browser can’t draw the betta. Try another browser.');
  try{betta=new Betta(gl);PG=program(gl,VS,FS,['pos']);PL=program(gl,VS,LAY,['pos'])}catch(e){console.log(e);return fail('This phone’s graphics can’t draw the betta. Try another browser.')}
  quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),gl.STATIC_DRAW);
  const t=gl.createTexture(),f=gl.createFramebuffer(),d=gl.createRenderbuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);for(const q of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,512,512);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);{const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);for(const q of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);small={t,f}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);shadow={t,f};
  size();return arrive()};
const arrive=()=>dress().then(k=>{if(k){if(!swim)enter();ready=true}});
const full=()=>Math.min(Math.max(2,devicePixelRatio||1),3,Math.sqrt(8.3e6/(cv.clientWidth*cv.clientHeight||1)));
const size=()=>{const r=full()*drop,w=Math.round(cv.clientWidth*r),h=Math.round(cv.clientHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}};
let was=0,calm=0;const pace=d=>{slow=slow?slow*.95+d*.05:d;if(++calm<70)return;calm=0;if(was){if(slow>was*.88)drop/=.8;was=0;if(drop>1)drop=1;calm=-3000}else if(slow>.0215&&full()*drop>1.25){was=slow;drop*=.8;slow=0;calm=-20}};
// fetch the painted fish, then reshape and recolour it; a newer choice cancels an older one
let turn=0;// first the light version, so the fish arrives quickly; then the 4096 px one, swapped in unnoticed
const wantHd=()=>gl&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=8192&&Math.min(cv.clientWidth/2.75,cv.clientHeight/2.35)*full()>560&&!navigator.connection?.saveData;
const dress=()=>{const n=++turn,b=fish,put=a=>{if(n!==turn||!betta)return false;betta.make(a,b.morph,b.own?null:inks(a.d,b.painting,rng(b.seed+3)));$('load').hidden=true;return true},hd=wantHd();return loadArt(b.art).then(a=>{const k=put(a);if(k&&hd)loadArt(b.art,true).then(put).catch(()=>{});return k}).catch(e=>{console.log(e);if(n===turn)fail('The betta didn’t load. Check your connection, then try again.');return false})};
const enter=()=>{fit();const sd=fish.seed%2?1:-1;swim=new Swimmer(fish.seed,[sd*((sd>0?room.right:room.left)+.9),0,-.35],sd>0?0:180,MORPHS[fish.morph].soft);brain=mind(swim,fish.mood,room);leaving=0;if(still)for(let i=0;i<HZ*4;i++)brain.next()};
const change=()=>{if(!ready){if(betta)arrive();return}loadArt(fish.art).catch(()=>{});if(!swim||still){dress().then(k=>{if(k){enter();setBg()}});return}if(leaving)return;leaving=1;const d=Math.cos(swim.yaw)<0?1:-1,g=swim.go([d*((d>0?room.right:room.left)+3),swim.p[1]*.6,swim.p[2]],2.1,{stop:false,max:1.7,wmax:4});swim.food=null;brain=(function*(){yield*g;leaving=2;for(;;){swim.step({});yield}})()};
// portrait: the fish swims above the panel; landscape: beside it. With no panel open it has the whole screen
const fit=()=>{const W=cv.clientWidth,H=cv.clientHeight,wide=matchMedia('(orientation:landscape) and (min-width:560px)').matches,p=document.querySelector('.tray.on')||document.querySelector('.low.on'),pw=p&&wide?p.offsetWidth:0,ph=p&&!wide?p.offsetHeight:0,w=W-pw,h=Math.max(H*.3,H-ph);
  const s0=wide?Math.min(w/3.1,H/2.6):Math.min(W/2.75,h/(p?2.2:2.6)),x0=w/2/W,y0=(ph?h*.52:H*(wide?.5:.47))/H,e=still||frames<3?1:.1;cy+=(y0-cy)*e;cx+=(x0-cx)*e;S+=(s0-S)*e;
  const z=swim?6/(6-swim.p[2]):1,out=p&&swim&&leaving<1&&frames>3;        // while a panel is open the view follows the fish just enough to keep it clear of the words
  room.x=w/S/2;room.low=Math.max(.10,(h-cy*H)/S-.80);room.top=-Math.max(.10,cy*H/S-.84);room.right=W*(1-cx)/S;room.left=W*cx/S;const tx=out?clamp(swim.p[0]*z,-room.x*.72,room.x*.72)-swim.p[0]*z:0,ty=out?clamp(swim.p[1]*z,-9,room.low)-swim.p[1]*z:0;ox+=(tx-ox)*.08;oy+=(ty-oy)*.08};
const frame=ms=>{requestAnimationFrame(frame);if(!ready||document.hidden||gl.isContextLost())return;const t=ms/1000,dt=Math.min(.06,t-last);if(frames>90&&t-last<.2)pace(t-last);last=t;fit();size();frames++;
  if(!still||$('wake').hidden){acc=Math.min(acc+dt*HZ,20);while(acc>=1){brain.next();acc--}}if(leaving===2){leaving=3;dress().then(k=>{if(k){enter();setBg()}})}
  betta.pose(swim,swim.t);const W=cv.width,H=cv.height,X=S*W/cv.clientWidth,V=[2*X/W,2*X/H,2*cx-1+2*ox*X/W,1-2*cy-2*oy*X/H],m=smooth((t-t0)/.9),a=light(from),b=light(to),L={L:mix(a[0],b[0],m),Q:mix(a[1],b[1],m)},sh=mix(a[2],b[2],m);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.f);gl.viewport(0,0,512,512);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);betta.draw(V,L,true);
  gl.bindFramebuffer(gl.FRAMEBUFFER,small.f);gl.viewport(0,0,512,512);gl.useProgram(PG);const u=n=>PG.u(n);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);for(const i of[1,2,3])gl.disableVertexAttribArray(i);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadow.t);gl.uniform1i(u('V'),0);
  gl.uniform2f(u('R'),W,H);gl.uniform1f(u('T'),still?0:t%900);gl.uniform1i(u('A'),from);gl.uniform1i(u('B'),to);gl.uniform1f(u('M'),m);gl.uniform1f(u('flare'),swim.gill);gl.uniform1f(u('dim'),part(hourNow())===4?.78:1);gl.uniform1f(u('cy'),cy);gl.uniform1f(u('cx'),cx);gl.uniform2fv(u('sh'),sh);gl.uniform3fv(u('P[0]'),fish.pal.slice(0,5).flat());gl.uniform3fv(u('G'),fish.glow);gl.uniform3fv(u('LO'),rgb(fish.hue,.62*fish.sat,.10));gl.uniform3fv(u('HI'),rgb(fish.hue,.40*fish.sat,.40));gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(PL);gl.bindTexture(gl.TEXTURE_2D,small.t);gl.uniform1i(PL.u('V'),0);gl.uniform2f(PL.u('R'),W,H);gl.uniform1f(PL.u('grain'),.016*((from===0)*(1-m)+(to===0)*m));gl.drawArrays(gl.TRIANGLES,0,3);
  betta.draw(V,L,false,swim.gill)};
// ---------- the page around it
const pad=h=>new Date(2000,0,1,Math.floor(h),Math.round(h%1*60)).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const setBg=()=>{const n=chosen();if(n!==to){from=to;to=n;t0=still?-9:performance.now()/1000}root.classList.toggle('lit',!!BG[n].lit)};
const add=(el,v,t,on)=>{const o=document.createElement('option');o.value=v;o.textContent=t;o.selected=on;el.append(o)};
for(const k in MORPHS)add($('morph'),k,MORPHS[k].name||k);for(const g of['Filipino','Southeast Asian','East and South Asian','European and American']){const o=document.createElement('optgroup');o.label=g;const key=p=>p[1].replace(/^(The|La|Las|El) /,'');for(const p of DRAW.filter(p=>(p[6]||'European and American')===g).sort((a,b)=>key(a).localeCompare(key(b))))add(o,p[0],`${p[1]}, ${p[2]}`);$('painting').append(o)}for(const k in MOODS)add($('temper'),k,k);
const paint=()=>{
  const p=fish.painting,h=hourNow(),g=suggest(fish,h);if(!leaving)setBg();
  $('title').textContent=p[1];$('title').classList.toggle('long',p[1].length>26);$('by').textContent=`${p[2]}, ${p[3]}`;$('kind').textContent=fish.name;$('mood').textContent=`${fish.mood}: ${MOODS[fish.mood].say}.${s.fed?'':' Tap the water to feed it.'}`;
  $('dots').replaceChildren(...p[4].map((c,i)=>{const e=document.createElement('i');e.style.background=c;e.title=p[5][i]||c;return e}));$('morph').value=fish.morph;$('painting').value=p[0];$('temper').value=fish.mood;
  $('home').hidden=!s.mine;$('home').textContent=shift().getHours()===6?'Back to this morning’s':'Back to tonight’s';
  $('why').textContent=`${s.pick<0?'Suggested now':'Suggestion'}: ${BG[g].n}. It suits ${DAY[part(h)]}, and ${BG[g].say}.`;
  $('picks').innerHTML=[`<button id="pick-auto" data-i="-1" aria-pressed="${s.pick<0}"><b style="background:${thumb(g,fish)}"></b>Suggested</button>`,...BG.map((b,i)=>`<button id="pick-${i}" data-i="${i}" aria-pressed="${s.pick===i}"><b style="background:${thumb(i,fish)}"></b>${b.n}</button>`)].join('');
  $('hour').value=h;$('clock').textContent=pad(h)+(s.hour===null?', now':'');tick()};
const tick=()=>{const a=shift(),b=new Date(a);b.setHours(a.getHours()+12);const m=Math.max(1,Math.ceil((b-now())/6e4));$('next').textContent=`${s.mine?'Your own mix':a.getHours()===6?'This morning’s betta':'Tonight’s betta'}. The next one comes in ${m>=60?Math.floor(m/60)+' h ':''}${m%60} min.`;if(!s.mine&&ready&&turnNo()!==s.seed){s.seed=turnNo();hatch()}};
const save=()=>{try{localStorage.paintedBetta=JSON.stringify({pick:s.pick,fed:s.fed})}catch(e){}window.claude?.hot?.snapshot(()=>({...s}))};
const hatch=()=>{fish=study(breed(s.seed,s.want));paint();change();save()};
const trays=[['openFish','trayFish'],['openBg','trayBg'],['openMusic','trayMusic']],shut=()=>trays.forEach(([b,t])=>{if($(t).classList.contains('on')){$(t).classList.remove('on');root.classList.remove('picking');$(t).inert=true;$(b).setAttribute('aria-expanded',false);$(b).focus({preventScroll:true})}});
trays.forEach(([b,t])=>$(b).onclick=()=>{shut();paint();$(t).classList.add('on');root.classList.add('picking');$(t).inert=false;$(b).setAttribute('aria-expanded',true);$(t).querySelector('[data-shut]').focus({preventScroll:true});});
const more=o=>{$('label').classList.toggle('on',o);$('label').inert=!o;$('more').setAttribute('aria-expanded',o);$('more').setAttribute('aria-label',o?'Hide details':'About this betta');if(o)paint();else shut()};$('more').onclick=()=>more(!$('label').classList.contains('on'));
document.querySelectorAll('[data-shut]').forEach(b=>b.onclick=shut);addEventListener('keydown',e=>e.key==='Escape'&&(document.querySelector('.tray.on')?shut():$('label').classList.contains('on')&&(more(false),$('more').focus())));
cv.onclick=e=>{if(document.querySelector('.tray.on'))return shut();if(!swim||leaving||still)return;const z=clamp(swim.p[2],-1.6,.5),k=(6-z)/6/S;swim.food={p:[(e.clientX-cx*cv.clientWidth-ox*S)*k,(e.clientY-cy*cv.clientHeight-oy*S)*k,z],v:[0,0,0],sink:.22,r:.030,on:true};swim.floor=(cv.clientHeight*(1-cy))*k+.4;brain=mind(swim,fish.mood,room);if(!s.fed){s.fed=true;paint();save()}};
$('dice').onclick=()=>{s.seed=1+Math.floor(Math.random()*2e9);s.want={};s.mine=true;hatch()};$('home').onclick=()=>{s.seed=turnNo();s.want={};s.mine=false;hatch()};
const swap=()=>{s.want={morph:$('morph').value,painting:+$('painting').value,mood:$('temper').value};s.mine=true;const m=fish.mood;fish=study(breed(s.seed,s.want));if(betta&&!leaving)ready?dress():arrive();if(swim&&!leaving){swim.light=MORPHS[fish.morph].soft;if(m!==fish.mood){swim.food=null;brain=mind(swim,fish.mood,room)}}paint();save()};for(const k of['morph','painting','temper'])$(k).onchange=swap;
// the two round buttons stay faint until a mouse or finger comes close (a finger leaves no hover, so they linger a moment); shown briefly at the start
let dim=0;const near=(on,s)=>{clearTimeout(dim);root.classList.toggle('near',on);if(on&&s)dim=setTimeout(()=>root.classList.remove('near'),s*1000)};near(true,4);
for(const k of['pointermove','pointerdown'])addEventListener(k,e=>{const c=[$('more'),$('sound')].some(b=>{const q=b.getBoundingClientRect();return q.width&&Math.hypot(e.clientX-q.x-q.width/2,e.clientY-q.y-q.height/2)<70});if(c)near(true,e.pointerType==='mouse'?0:3);else if(e.pointerType==='mouse'&&!dimStart())near(false)},{passive:true});
const born=performance.now(),dimStart=()=>performance.now()-born<4000;document.documentElement.addEventListener('pointerleave',e=>e.pointerType==='mouse'&&near(false));
$('wake').onclick=()=>{$('wake').hidden=true};
$('picks').onclick=e=>{const b=e.target.closest('button');if(!b)return;s.pick=+b.dataset.i;const id=b.id;paint();$(id).focus({preventScroll:true});save()};
$('hour').oninput=e=>{s.hour=+e.target.value;paint();save()};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false});cv.addEventListener('webglcontextrestored',()=>boot());
const start=d=>{if(d&&Number.isInteger(d.seed)&&d.mine)Object.assign(s,{seed:d.seed,want:d.want||{},mine:true});if(d&&d.pick!==undefined)s.pick=d.pick;if(d&&d.hour!=null)s.hour=d.hour;fish=study(breed(s.seed,s.want));from=to=chosen();paint();$('wake').hidden=!still;boot();requestAnimationFrame(frame)};
setInterval(()=>s.hour===null&&!document.querySelector('.tray.on')?paint():tick(),30000);
window.painted={s,get view(){return{S,cx,cy,drop,full:full(),px:[cv.width,cv.height],room,slow}},get fish(){return fish},get swim(){return swim},get slow(){return slow}};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
}
