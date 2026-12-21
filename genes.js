/* generated fish = random morph + random painting palette + random behaviour, on one of the hand-painted fish */
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,lab=c=>{const[r,g,b]=c.map(linear),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,x=f((.4124*r+.3576*g+.1805*b)/.9505),y=f(.2126*r+.7152*g+.0722*b),z=f((.0193*r+.1192*g+.9505*b)/1.089);return[116*y-16,500*(x-y),200*(y-z)]};
// three paintings from the design sheets that are not in the palette file; colours read from the art
PAINTINGS.push([101,'The Great Wave off Kanagawa','Katsushika Hokusai','about 1831',['#184877','#ece9e3','#041d40','#66829d'],['Prussian blue','Foam','Deep sea','Spray'],'East and South Asian'],[102,'Water Lilies','Claude Monet','about 1906',['#716a7f','#ceb9b6','#363a54','#ece0da'],['Lilac shade','Blush','Pond','Petal']],[103,'Las Meninas','Diego Velázquez','1656',['#61261d','#cba27d','#200c0b','#eed8be'],['Crimson brown','Tan','Shadow','Ivory']]);
const DRAW=PAINTINGS.filter(p=>p[0]!==90);       // 90 and 93 are the same work with the same colours
// paintings that have their own hand-painted fish keep it, untouched
const OWN={56:['starry_betta','starry_white'],7:['mona_lisa'],25:['night_watch'],101:['blue_wave','great_wave_gold'],102:['water_lilies'],103:['las_meninas']};
const ART_=['starry_betta','starry_white','mona_lisa','night_watch','las_meninas','water_lilies','blue_wave','great_wave_gold','blue_gold_koi','girl_with_guitar'];
// the painting's colours take over the six inks of the art, dark for dark and light for light, so the brushwork still reads
function inks(art,p,r){const C=p[4].map(h=>lab(hex(h))).sort((a,b)=>a[0]-b[0]),n=C.length;let s=0;const z=art.ink.reduce((a,x)=>a+x[3],0),ix=art.ink.map(x=>{const m=(s+x[3]/2)/z;s+=x[3];return Math.min(n-1,m*n|0)});
  if(r()<.5&&n>3){const a=1+(r()*(n-2)|0),b=a+1<n-1?a+1:a-1;for(let i=0;i<6;i++)ix[i]=ix[i]===a?b:ix[i]===b&&b>0?a:ix[i]}
  return art.ink.map((x,i)=>{const c=C[ix[i]];return[.78*c[0]+.22*x[0],c[1]*1.06,c[2]*1.06]})}
function breed(seed,want={}){const r=rng(seed*2654435761>>>0),one=a=>a[r()*a.length|0],m=one(Object.keys(MORPHS)),p=one(DRAW),b=one(Object.keys(MOODS)),a=r(),morph=want.morph||m,painting=want.painting?PAINTINGS.find(x=>x[0]===want.painting):p,own=OWN[painting[0]];
  const art=own?own[a*own.length|0]:ART_[a*ART_.length|0];return{seed,morph,name:MORPHS[morph].name||morph,painting,mood:want.mood||b,art,own:!!own,colours:painting[4]}}
// the art comes in two sizes: 4096 px when the fish is drawn large enough to need it and the device can hold it, 2048 px otherwise
const LOADED={};
const loadArt=(n,hd)=>{const key=n+(hd?'_hd':'');return LOADED[key]||(LOADED[key]=new Promise((ok,no)=>{let k=3;const a={name:n,hd},done=()=>{if(--k===0){a.d=window.ART[n];ok(a)}},pic=(q,u)=>{const i=a[q]=new Image();i.onload=()=>i.decode?i.decode().then(done,done):done();i.onerror=no;i.src=u};pic('im',`art/${key}.webp`);pic('edge',`art/${key}_edge.png`);if(window.ART?.[n])done();else{const s=document.createElement('script');s.onload=done;s.onerror=no;s.src=`art/${n}.js`;document.head.append(s)}}).catch(e=>{delete LOADED[key];throw e}))};
