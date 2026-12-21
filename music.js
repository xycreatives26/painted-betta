{
// Music: real-piano performances and three ambient pieces, matched to the time of day, over a quiet loop of water.
const $=i=>document.getElementById(i),WHEN=['Early morning','Daytime','Early evening','Evening','Late night'];
const PIECES={
 bach:['Prelude in C major','J. S. Bach'],clair:['Clair de lune','Claude Debussy'],satie:['Gymnopédie No. 1','Erik Satie'],traum:['Träumerei','Robert Schumann'],
 moon:['Moonlight Sonata, first movement','Ludwig van Beethoven'],iliili:['Ili-ili Tulog Anay','Ilonggo lullaby'],still:['Still water','Slow chords and kalimba'],calm:['Filipino calm','Small gongs and bamboo flute'],gallery:['Gallery piano','Slow solo piano']};
const DAY=[['bach','still'],['clair','still','gallery'],['satie','gallery'],['traum','calm'],['moon','iliili','still']];      // the first one opens each part of the day
const GAP=20;                                                                                                              // seconds of water alone between pieces
let pref={};try{pref=JSON.parse(localStorage.paintedBettaMusic||'{}')}catch(e){}
const m={on:false,want:!!pref.on,pick:PIECES[pref.pick]?pref.pick:'auto',vol:pref.vol>=0&&pref.vol<=1?pref.vol:.7,now:null,part:-1,i:0,timer:0,turn:0,bad:false};
const save=()=>{try{localStorage.paintedBettaMusic=JSON.stringify({on:m.want,pick:m.pick,vol:m.vol})}catch(e){}};
const part=()=>{const d=new Date(),h=window.painted?.s.hour??d.getHours()+d.getMinutes()/60;return h>=5&&h<9?0:h>=9&&h<16?1:h>=16&&h<19?2:h>=19&&h<23?3:4};
let ctx,el,fade,master,sea;const got={};
const get=n=>got[n]||(got[n]=fetch(`music/${n}.mp3`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(e=>{delete got[n];throw e}));
const ramp=(g,v,s)=>{const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(v,t+s)};
const wait=s=>new Promise(r=>setTimeout(r,s*1000));
// a moment of silence, played inside the first tap, so phones allow the later pieces to start by themselves
const hush=()=>{const n=800,b=new Uint8Array(44+n).fill(128),v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt());w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))};
const build=()=>{
  ctx=new(window.AudioContext||window.webkitAudioContext)();el=new Audio();el.preload='auto';fade=ctx.createGain();master=ctx.createGain();sea=ctx.createGain();fade.gain.value=sea.gain.value=0;master.gain.value=m.vol**1.6;
  ctx.createMediaElementSource(el).connect(fade);fade.connect(master);sea.connect(master);master.connect(ctx.destination);
  el.src=hush();el.play().catch(()=>{});el.onended=()=>{if(!m.now)return;m.now=null;show();later()};
  get('water').then(b=>ctx.decodeAudioData(b.slice(0))).then(b=>{const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.4;s.loopEnd=48.4;s.connect(sea);s.start();if(m.on)ramp(sea,1,4)}).catch(()=>{})};
const later=()=>{clearTimeout(m.timer);m.timer=setTimeout(()=>m.on&&!document.hidden&&play(),GAP*1000)};
const choose=()=>{if(m.pick!=='auto')return m.pick;const p=part();if(p!==m.part){m.part=p;m.i=0}const l=DAY[p];return l[m.i++%l.length]};
const play=async()=>{
  clearTimeout(m.timer);const n=++m.turn,id=choose(),load=get(id);load.catch(()=>{});show(id);
  if(m.now){ramp(fade,0,2);await wait(2.1);if(n!==m.turn)return}
  m.now=null;
  try{const b=await load;if(n!==m.turn)return;if(m.url)URL.revokeObjectURL(m.url);m.url=URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}));el.src=m.url;fade.gain.cancelScheduledValues(0);fade.gain.value=0;await el.play();if(n!==m.turn)return;m.now=id;m.bad=false;ramp(fade,1,1.5);show();for(const k in got)if(k!==id&&k!=='water')delete got[k]}
  catch(e){if(n!==m.turn||e.name==='AbortError')return;console.log(e);m.bad=true;show();later()}};
const on=()=>{m.on=m.want=true;if(!ctx)build();ctx.resume();clearTimeout(m.stopping);ramp(sea,1,4);if(m.now&&el.paused&&!el.ended){el.play().catch(()=>{});ramp(fade,1,2)}else if(!m.now)play();else ramp(fade,1,2);save();show()};
const off=()=>{m.on=m.want=false;m.turn++;clearTimeout(m.timer);if(ctx){ramp(fade,0,.8);ramp(sea,0,.8);clearTimeout(m.stopping);m.stopping=setTimeout(()=>{el.pause();ctx.suspend()},900)}save();show()};
// ---------- the button and the list
$('pieces').innerHTML=`<button id="m-auto" data-m="auto"><b>Follow the time of day</b><span>A piece for each part of the day</span></button>`+Object.entries(PIECES).map(([k,p])=>`<button id="m-${k}" data-m="${k}"><b>${p[0]}</b><span>${p[1]}. ${WHEN.filter((w,i)=>DAY[i].includes(k)).map((w,i)=>i?w.toLowerCase():w).join(', ')}</span></button>`).join('');
const show=next=>{
  const p=PIECES[m.now||next];$('sound').setAttribute('aria-pressed',m.on);$('sound').setAttribute('aria-label',m.on?'Turn music off':'Turn music on');$('sound').title=m.on?'Music is on':'Music is off';$('playing').textContent=m.on?'Turn music off':'Turn music on';
  $('what').textContent=!m.on?'Music is off.':m.bad?'The music didn’t load. Check your connection; it will try again soon.':m.now?`Playing ${p[0]}.`:p?`${p[0]} is on its way.`:'Quiet water. The next piece comes soon.';
  for(const b of $('pieces').children)b.setAttribute('aria-pressed',b.dataset.m===m.pick)};
$('sound').onclick=$('playing').onclick=()=>m.on?off():on();
$('pieces').onclick=e=>{const b=e.target.closest('button');if(!b)return;m.pick=b.dataset.m;m.part=-1;save();if(!m.on){if(m.now){m.now=null;el.pause()}on()}else play()};
$('vol').value=m.vol*100;$('vol').oninput=e=>{m.vol=e.target.value/100;if(ctx)master.gain.setTargetAtTime(m.vol**1.6,ctx.currentTime,.05);save()};
// left on last time: browsers stay silent until the first touch, so it starts with that
if(m.want){const go=e=>{if(m.on||!m.want||e.target.closest?.('#sound,#trayMusic'))return end();on();if(ctx.state!=='closed')end()},end=()=>['click','touchend','keydown'].forEach(k=>removeEventListener(k,go,true));['click','touchend','keydown'].forEach(k=>addEventListener(k,go,true))}
document.addEventListener('visibilitychange',()=>{if(!ctx||!m.on)return;if(document.hidden){clearTimeout(m.timer);el.pause();ctx.suspend()}else{ctx.resume();if(m.now)el.play().catch(()=>{});else play()}});
setInterval(()=>{if(m.on&&!document.hidden&&m.pick==='auto'&&m.part>=0&&part()!==m.part)play()},2000);            // the day moved on: cross over to its own piece
show();window.paintedMusic={m,get state(){return{ctx:ctx?.state,t:el?.currentTime,d:el?.duration,fade:fade?.gain.value,sea:sea?.gain.value,paused:el?.paused}},get nodes(){return{ctx,master,el}}};
}
