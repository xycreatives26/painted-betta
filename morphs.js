/* The 12 forms of the morph chart, as outlines for the painted fins. Seen from a point near the tail (0.82 along the body), each pair is
   [direction in degrees, distance in body lengths]: 0 = straight back, -90 = up, 90 = down. No outline = the fins exactly as painted.
   cut = [how deep the web is cut back between rays, degrees per ray, sharpness, 0]; soft = how far the fins trail; sheet = extra ruffles. */
const line=(...k)=>x=>{if(x<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(x<=k[i][0]){const[a,p]=k[i-1],[b,q]=k[i];let t=(x-a)/(b-a);t=t*t*(3-2*t);return p+(q-p)*t}return k[k.length-1][1]},
  to=(k,...a)=>{const f=line(...a);return(x,p)=>p+(f(x)-p)*k};          // k = 1: exactly this outline, less = keeps some of the painted raggedness
const MORPHS={
  Veiltail:{soft:1.25,droop:.34,shape:to(.92,[-135,.34],[-110,.46],[-80,.62],[-45,.84],[-15,1.14],[15,1.30],[38,1.18],[62,.84],[95,.62],[135,.5])},
  Halfmoon:{soft:1,shape:to(.8,[-135,.44],[-110,.62],[-85,.78],[-50,.95],[0,1.02],[50,.97],[80,.84],[105,.68],[135,.52])},
  Delta:{soft:.95,shape:to(.95,[-135,.30],[-112,.42],[-84,.46],[-66,.46],[-57,.46],[-46,.92],[0,.90],[46,.92],[57,.50],[70,.52],[100,.46],[135,.42])},
  Crowntail:{soft:.95,cut:[.50,6.4,.50,0],shape:to(.7,[-135,.50],[-100,.72],[-60,.92],[0,1.02],[60,.94],[100,.74],[135,.56])},
  'Double tail':{soft:1.05,shape:to(.95,[-135,.36],[-100,.60],[-66,.70],[-40,.92],[-22,1.0],[-9,.86],[0,.34],[9,.86],[24,1.02],[46,.92],[72,.74],[100,.60],[135,.5])},
  Plakat:{soft:.6,shape:to(.95,[-135,.22],[-112,.33],[-84,.37],[-62,.34],[-53,.36],[-42,.66],[0,.72],[42,.66],[53,.38],[66,.42],[95,.35],[135,.30])},
  Rosetail:{soft:1.1,sheet:1.5},
  HMPK:{name:'Halfmoon plakat',soft:.65,shape:to(.92,[-135,.26],[-112,.38],[-90,.46],[-68,.62],[-35,.70],[0,.72],[35,.70],[68,.62],[90,.50],[112,.42],[135,.36])},
  Dumbo:{soft:.9,pectoral:1.7,shape:to(.9,[-135,.28],[-110,.42],[-80,.46],[-66,.50],[-52,.80],[0,.84],[52,.80],[68,.54],[100,.46],[135,.40])},
  Spadetail:{soft:.95,shape:to(.96,[-135,.28],[-110,.42],[-72,.46],[-46,.56],[-22,.74],[-7,1.0],[0,1.10],[7,1.0],[22,.74],[46,.56],[72,.48],[105,.44],[135,.40])},
  'Round tail':{soft:.8,shape:to(.96,[-135,.24],[-110,.36],[-80,.38],[-60,.38],[-48,.60],[-24,.76],[0,.81],[24,.76],[48,.60],[60,.40],[85,.40],[135,.34])},
  Combtail:{soft:1.1,cut:[.24,6.4,.8,0],shape:to(.7,[-135,.44],[-100,.64],[-55,.88],[0,1.04],[40,1.04],[70,.86],[100,.68],[135,.5])}};
