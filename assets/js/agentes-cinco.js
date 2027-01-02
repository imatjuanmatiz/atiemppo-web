(()=>{
const geo={"95":[[-74.08368,4.65296],[-74.08052,4.62832],[-74.10698,4.59866],[-74.18532,4.59643],[-74.22354,4.57615],[-74.24721,4.54188],[-74.26971,4.54234],[-74.27835,4.53047],[-74.29737,4.54955],[-74.32115,4.52852],[-74.35714,4.52431],[-74.3868,4.46458],[-74.37955,4.44193],[-74.40249,4.37716],[-74.43247,4.36625],[-74.46214,4.32993],[-74.50193,4.34384],[-74.52446,4.32554],[-74.54437,4.34714],[-74.59893,4.32858],[-74.62147,4.30542],[-74.65863,4.30759],[-74.72597,4.25002],[-74.86896,4.25219],[-74.95579,4.21306],[-74.97522,4.22154],[-75.00061,4.27249],[-75.07231,4.32494],[-75.08818,4.32325],[-75.19106,4.42269],[-75.29064,4.40509],[-75.31507,4.41836],[-75.35972,4.41025],[-75.41084,4.44328],[-75.50379,4.43381],[-75.56729,4.48073],[-75.56701,4.50018],[-75.59248,4.52973],[-75.60791,4.51634],[-75.61258,4.52802],[-75.63384,4.52989],[-75.6947,4.48875],[-75.72626,4.4068],[-75.75714,4.39521],[-75.75557,4.3778],[-75.78032,4.36546],[-75.7912,4.33784],[-75.82371,4.33088],[-75.8537,4.342],[-75.95174,4.242],[-75.95292,4.25064],[-75.98125,4.23317],[-76.05213,4.24105],[-76.07613,4.26171],[-76.11691,4.25669],[-76.17433,4.17082],[-76.17902,4.06845],[-76.20276,4.05347],[-76.24254,3.97989],[-76.31376,3.89298],[-76.39645,3.89764],[-76.41047,3.8841],[-76.44159,3.88813],[-76.45331,3.87247],[-76.50899,3.87745],[-76.57296,3.85094],[-76.60061,3.81898],[-76.62794,3.81025],[-76.65552,3.75691],[-76.71713,3.78246],[-76.75802,3.77779],[-76.8082,3.86372],[-76.85307,3.85778],[-76.85526,3.87418],[-76.87338,3.86617],[-76.95672,3.88668],[-76.99118,3.86583],[-77.01018,3.88126]],"98":[[-74.08368,4.65296],[-74.05808,4.67911],[-74.02771,4.85989],[-74.03759,4.88079],[-74.0089,4.93111],[-74.01674,4.93818],[-74.00352,4.99521],[-73.99285,4.99437],[-73.96949,5.04117],[-73.91711,5.0959],[-73.90018,5.15726],[-73.87972,5.17682],[-73.87932,5.20227],[-73.85396,5.24507],[-73.81787,5.25472],[-73.80626,5.28475],[-73.81535,5.29918],[-73.75615,5.42453],[-73.77419,5.43624],[-73.76645,5.44876],[-73.77561,5.47448],[-73.81385,5.45391],[-73.83692,5.50979],[-73.82357,5.55267],[-73.838,5.60603],[-73.76564,5.67802],[-73.7328,5.77043],[-73.69858,5.8046],[-73.68856,5.85459],[-73.67831,5.85427],[-73.66997,5.87751],[-73.67412,5.91838],[-73.69301,5.93547],[-73.71047,6.00089],[-73.7022,6.03272],[-73.71434,6.0843],[-73.69266,6.12875],[-73.70538,6.16787],[-73.74919,6.20439],[-73.75585,6.22612],[-73.79585,6.23127],[-73.83125,6.21648],[-73.85604,6.22474],[-73.86343,6.25781],[-73.93327,6.27962],[-73.98257,6.40454],[-74.01319,6.42665],[-74.03366,6.47907],[-74.08215,6.52311],[-73.8889,6.69922],[-73.80534,6.7951],[-73.70656,6.9464],[-73.61536,7.1184],[-73.56044,7.1304],[-73.55446,7.21926],[-73.56822,7.2498],[-73.54284,7.43296],[-73.57175,7.5661],[-73.54571,7.59251],[-73.5159,7.68218],[-73.46733,7.72286],[-73.40094,7.74496],[-73.39804,7.77663],[-73.61249,8.19867],[-73.60081,8.21633],[-73.59796,8.30486],[-73.58533,8.31928],[-73.64043,8.49236],[-73.63785,8.63955],[-73.68167,8.74696],[-73.68074,8.80457],[-73.66127,8.87583],[-73.78338,8.87777],[-73.80973,8.86359],[-73.85751,8.90996],[-73.84477,8.95447],[-73.85616,8.97413],[-73.97421,9.00096],[-74.03085,9.0477],[-74.0523,9.0295],[-74.09533,9.03495],[-74.18485,9.09639],[-74.19765,9.12927],[-74.24245,9.16353],[-74.2529,9.15048],[-74.29774,9.15328],[-74.29875,9.19556],[-74.33327,9.22106],[-74.35705,9.22745],[-74.38554,9.20621],[-74.40335,9.21082],[-74.44232,9.26717],[-74.52424,9.22435],[-74.56746,9.30278],[-74.59312,9.28307],[-74.67306,9.26843],[-74.67222,9.3018],[-74.68203,9.30629],[-74.71448,9.29117],[-74.7412,9.24443],[-74.75723,9.24454],[-74.80318,9.27371],[-74.85406,9.28369],[-74.87417,9.30828],[-74.92537,9.32078],[-74.95653,9.36068],[-75.00037,9.38835],[-75.03779,9.40643],[-75.06094,9.40164],[-75.03361,9.45011],[-75.03205,9.48217],[-75.05209,9.53879],[-75.03613,9.58385],[-75.08139,9.61783],[-75.10385,9.65598],[-75.10903,9.73459],[-75.13034,9.77492],[-75.10369,9.9229],[-75.08011,9.96277],[-75.07739,10.07462],[-75.10379,10.06569],[-75.13741,10.07718],[-75.17125,10.13324],[-75.27199,10.13695],[-75.30029,10.16283],[-75.29471,10.17923],[-75.40645,10.33056],[-75.48094,10.39407],[-75.54426,10.42671]],"114":[[-74.08368,4.65296],[-74.05808,4.67911],[-74.02771,4.85989],[-74.03759,4.88079],[-74.0089,4.93111],[-74.01674,4.93818],[-74.00352,4.99521],[-73.99285,4.99437],[-73.96949,5.04117],[-73.91711,5.0959],[-73.90018,5.15726],[-73.87972,5.17682],[-73.87932,5.20227],[-73.85396,5.24507],[-73.81787,5.25472],[-73.80626,5.28475],[-73.81535,5.29918],[-73.75615,5.42453],[-73.77419,5.43624],[-73.76645,5.44876],[-73.77561,5.47448],[-73.81385,5.45391],[-73.83692,5.50979],[-73.82357,5.55267],[-73.838,5.60603],[-73.76564,5.67802],[-73.7328,5.77043],[-73.69858,5.8046],[-73.68856,5.85459],[-73.67831,5.85427],[-73.66997,5.87751],[-73.67412,5.91838],[-73.69301,5.93547],[-73.71047,6.00089],[-73.7022,6.03272],[-73.71434,6.0843],[-73.69266,6.12875],[-73.70538,6.16787],[-73.74919,6.20439],[-73.75585,6.22612],[-73.79585,6.23127],[-73.83125,6.21648],[-73.85604,6.22474],[-73.86343,6.25781],[-73.93327,6.27962],[-73.98257,6.40454],[-74.01319,6.42665],[-74.03366,6.47907],[-74.08215,6.52311],[-73.8889,6.69922],[-73.80534,6.7951],[-73.70656,6.9464],[-73.61536,7.1184],[-73.56044,7.1304],[-73.55446,7.21926],[-73.56822,7.2498],[-73.54284,7.43296],[-73.57175,7.5661],[-73.54571,7.59251],[-73.51641,7.68164],[-73.46733,7.72286],[-73.40237,7.74261],[-73.39791,7.77591],[-73.61239,8.19827],[-73.60081,8.21633],[-73.59796,8.30486],[-73.58537,8.3196],[-73.64043,8.49236],[-73.63777,8.63915],[-73.67697,8.72091],[-73.68475,8.77859],[-73.67453,8.84346],[-73.62287,8.96063],[-73.65447,9.08679],[-73.64907,9.13618],[-73.61125,9.15249],[-73.58184,9.19211],[-73.52022,9.21565],[-73.51493,9.31142],[-73.59639,9.59201],[-73.79256,9.83086],[-73.89287,9.98302],[-73.98042,10.21026],[-74.16304,10.4838],[-74.16996,10.59137],[-74.16072,10.67018],[-74.11543,10.74196],[-74.09717,10.74994],[-74.10554,10.79612],[-74.15256,10.88066],[-74.17149,10.95751],[-74.21641,11.00635],[-74.20295,11.04088],[-74.23061,11.17488],[-74.19237,11.2088],[-74.19513,11.23209]],"land":[[-75.373223,-0.152032],[-75.801466,0.084801],[-76.292314,0.416047],[-76.57638,0.256936],[-77.424984,0.395687],[-77.668613,0.825893],[-77.855061,0.809925],[-78.855259,1.380924],[-78.990935,1.69137],[-78.617831,1.766404],[-78.662118,2.267355],[-78.42761,2.629556],[-77.931543,2.696606],[-77.510431,3.325017],[-77.12769,3.849636],[-77.496272,4.087606],[-77.307601,4.667984],[-77.533221,5.582812],[-77.318815,5.845354],[-77.476661,6.691116],[-77.881571,7.223771],[-77.753414,7.70984],[-77.431108,7.638061],[-77.242566,7.935278],[-77.474723,8.524286],[-77.353361,8.670505],[-76.836674,8.638749],[-76.086384,9.336821],[-75.6746,9.443248],[-75.664704,9.774003],[-75.480426,10.61899],[-74.906895,11.083045],[-74.276753,11.102036],[-74.197223,11.310473],[-73.414764,11.227015],[-72.627835,11.731972],[-72.238195,11.95555],[-71.75409,12.437303],[-71.399822,12.376041],[-71.137461,12.112982],[-71.331584,11.776284],[-71.973922,11.608672],[-72.227575,11.108702],[-72.614658,10.821975],[-72.905286,10.450344],[-73.027604,9.73677],[-73.304952,9.152],[-72.78873,9.085027],[-72.660495,8.625288],[-72.439862,8.405275],[-72.360901,8.002638],[-72.479679,7.632506],[-72.444487,7.423785],[-72.198352,7.340431],[-71.960176,6.991615],[-70.674234,7.087785],[-70.093313,6.960376],[-69.38948,6.099861],[-68.985319,6.206805],[-68.265052,6.153268],[-67.695087,6.267318],[-67.34144,6.095468],[-67.521532,5.55687],[-67.744697,5.221129],[-67.823012,4.503937],[-67.621836,3.839482],[-67.337564,3.542342],[-67.303173,3.318454],[-67.809938,2.820655],[-67.447092,2.600281],[-67.181294,2.250638],[-66.876326,1.253361],[-67.065048,1.130112],[-67.259998,1.719999],[-67.53781,2.037163],[-67.868565,1.692455],[-69.816973,1.714805],[-69.804597,1.089081],[-69.218638,0.985677],[-69.252434,0.602651],[-69.452396,0.706159],[-70.015566,0.541414],[-70.020656,-0.185156],[-69.577065,-0.549992],[-69.420486,-1.122619],[-69.444102,-1.556287],[-69.893635,-4.298187],[-70.394044,-3.766591],[-70.692682,-3.742872],[-70.047709,-2.725156],[-70.813476,-2.256865],[-71.413646,-2.342802],[-71.774761,-2.16979],[-72.325787,-2.434218],[-73.070392,-2.308954],[-73.659504,-1.260491],[-74.122395,-1.002833],[-74.441601,-0.53082],[-75.106625,-0.057205],[-75.373223,-0.152032]]};
const root=document.querySelector('.ag5'),nav=root.querySelector('nav'),canvas=nav.querySelector('canvas'),c=canvas.getContext('2d'),links=[...nav.querySelectorAll('a')],caption=root.querySelector('strong'),button=root.querySelector('button'),es=document.documentElement.lang==='es',pref=matchMedia('(prefers-reduced-motion: reduce)');
const messages=es?['¿Hay cierres u obras en la vía antes de despachar?','Bruno, ¿cuánto cuesta el viaje de ida y vuelta?','¿Aparece mi transportadora cuando alguien busca quién mueva su carga?','¿Cuántos camiones podría necesitar el puerto cuando llegue el buque?','Bruno, ¿cuántos viajes salieron de Bogotá hacia Cartagena?','¿Dónde quedó el acuerdo sobre los tiempos de descargue?', '¿Qué pregunta quiere resolver tu equipo?']:['Are there closures or roadworks along our route?','Bruno, how much would the round trip cost?','Does my company appear when shippers search for a carrier?','How many trucks might the port need when the ship arrives?','Bruno, how many trips left Bogotá for Cartagena?','Where did we record the unloading agreement?', 'What does your team need to know?'];
const {sin,cos,PI,hypot,exp,floor}=Math,T=PI*2,B='#204ee2',G='#087469',K='#102e72',A='#eb6727',P='#90b6fc',clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,v)=>a+(b-a)*v,mid=(a,b,v)=>[mix(a[0],b[0],v),mix(a[1],b[1],v)];
function dot(p,r,col,alpha=1){c.globalAlpha=alpha;c.fillStyle=col;c.beginPath();c.arc(...p,r,0,T);c.fill()}
function edge(a,b,w,col,alpha=1){c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
function glow(p,r,col=G){dot(p,3.3*r,col,.11);dot(p,1.85*r,col,.24);dot(p,r+1,'white');dot(p,r,col)}
function arc(p,r,a,b,col,w,opacity=1){c.globalAlpha=opacity;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(...p,r,a,b);c.stroke()}
const project=([x,y])=>[(x+73)*8,(4.2-y)*8],land=new Path2D('M'+geo.land.map(project).join('L')+'Z'),map=[],roads=['95','98','114'].map(k=>geo[k].map(project));
for(let i=-60;i<60;i+=4)for(let j=-68;j<68;j+=4)if(c.isPointInPath(land,i,j))map.push([i,j]);
let seed=35;function rand(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
const field=Array.from({length:310},(_,i)=>{const a=i*2.4,r=70*Math.sqrt((i+1)/310);return [r*cos(a),r*sin(a)]});
const shapes=[map,[],[],[],[],[]];
const lattice=Array.from({length:134},(_,j)=>{
 const y=(j+.5)/67-1,r=Math.sqrt(1-y*y),a=2.39996*j;
 return [r*cos(a),y,r*sin(a)]
});
for(let i=0;i<2;i++){
 const x=i?-30:-61,y=i?2:-52;
 for(let a=0;a<96;a+=4)for(let b=0;b<44;b+=4){
  if(hypot(Math.max(0,Math.abs(a-46)-35),Math.max(0,Math.abs(b-20)-10))<12)shapes[1].push([x+a,y+b])
 }
 for(let j=0;j<4;j++)for(let k=j;k<4;k++)shapes[1].push([x+(i?82:-2)+(i?-1:1)*k*4,y+41+j*3])
}
for(let i=0;i<5;i++)for(let j=0;j<27+i*14;j++){const a=T*j/(27+i*14),r=13+i*12;shapes[2].push([r*cos(a),r*sin(a)])}
for(let x=-68;x<70;x+=4)for(let y=9;y<37;y+=4)if(Math.abs(x)<70-(y-9)*.76)shapes[3].push([x,y]);
for(let i=0;i<5;i++)for(let j=0;j<[2,2,1,2,1][i];j++)for(let x=0;x<4;x++)for(let y=0;y<3;y++)shapes[3].push([-55+i*23+x*4,3-j*16-y*4]);
for(let i=0;i<7;i++)for(let j=0;j<4;j++)for(let k=0;k<14;k++)shapes[4].push([-64+i*19+j*4,51-k*[3,5,4,7,5,8,6][i]]);
let masks=[],W,H,R,centers=[],edges=[],points=[],small,time=0,running=!pref.matches,visible=false,last,raf,hover=-1,focus=-1,active=-2;
const weights=[1,0,0,0,0,0];
function layout(){
 const rect=nav.getBoundingClientRect(),d=Math.min(2,devicePixelRatio);W=rect.width;H=rect.height;small=matchMedia('(max-width:820px)').matches;
 canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);c.setTransform(d,0,0,d,0,0);c.lineCap='round';c.lineJoin='round';
 centers=links.map(el=>{const b=el.getBoundingClientRect(),h=parseFloat(getComputedStyle(el,'::before').height);R=Math.min(b.width*.387,h*.428);return [b.left-rect.left+b.width/2,b.top-rect.top+h*.51]});
 masks=links.slice(0,3).map(el=>{const b=el.querySelector('span').getBoundingClientRect();return [b.x-rect.x-3,b.y-rect.y-3,b.width+6,b.height+6]});
 points=[];edges=[];seed=447;
 const pairs=small?[[0,1],[1,2],[3,4],[4,5],[0,4],[1,3],[1,5],[2,4]]:[[0,1],[1,2],[2,3],[3,4],[4,5]];
 for(const [a,b] of pairs){
  const count=small?7:13,rows=small?4:7,start=points.length;
  for(let j=0;j<=count;j++)for(let k=0;k<rows;k++){
   const u=j/count,p=mid(centers[a],centers[b],u),v=(k/(rows-1)-.5);
   if(a<3&&b>=3&&small){
    // Narrow the crossing into the whitespace between the upper labels.
    const gap=(a+b-3<2?1:2)*W/3;
    p[0]=mix(p[0],gap,ease(u*3)*(1-ease((u-.72)*4)))+v*R*.18;
   }else p[1]+=v*R*(.74+.44*cos(T*u+2*a));
   const idx=points.length;
   points.push([p[0]+(rand()-.5)*R*.12,p[1]+(rand()-.5)*R*.12,rand()*T]);
   if(k)edges.push([idx-1,idx]);
   if(j){edges.push([idx-rows,idx]);if(k&&rand()>.24)edges.push([idx-rows-1,idx])}
  }
 }
 draw(0)
}
function icon(i,t,q){
 const r=weights[i],scale=R*(.011+.003*r),[x,y]=centers[i];c.save();c.translate(x,y);c.scale(scale,scale);
 const alpha=1-q;
 const bg=c.createRadialGradient(0,0,32,0,0,86);bg.addColorStop(0,'white');bg.addColorStop(1,'#ffffff00');dot([0,0],86,bg,.98*alpha);
 for(let j=0;j<72;j++){
  const a=j*T/72+t*.19+i,rr=75+2*sin(a*5+t);
  dot([cos(a)*rr,sin(a)*rr],1.03+r*.34,B,(.22+.46*r)*alpha)
 }
 const a=t*1.22+i*1.8;arc([0,0],75,a-1.3,a,G,1.6,alpha*(.3+.7*r));
 if(q<.8)glow([75*cos(a),75*sin(a)],2.9+r);
 const f=(1-cos(t*1.57))/2;
 if(i===5){
  const pts=lattice.map(([x,y,z],j)=>{
   const a=t*.61,depth=x*sin(a)+z*cos(a);
   return mid([54*(x*cos(a)-z*sin(a)),52*y+depth*9],field[j],q)
  });
  pts.forEach((p,j)=>{
   const v=Math.max(0,cos(p[0]*.068-t*3))**5;
   for(const k of [5,8,13])if(j>=k&&hypot(p[0]-pts[j-k][0],p[1]-pts[j-k][1])<29)edge(p,pts[j-k],1.1,v>.5?G:B,.25+.59*v);
   dot(p,1.7+v*1.3,v>.5?G:B,.86)
  });
  for(let j=0;j<2;j++){
   const orbit=a=>[66*cos(a),17*sin(a)+(j?1:-1)*25*cos(a)];
   for(let n=0;n<84;n++)dot(orbit(T*n/84),1.05,B,.64);
   glow(orbit(t*1.8+j*3),3.1)
  }
  glow([0,0],4,A)
 }
 shapes[i].forEach((p,j)=>{
  const target=field[j%field.length],z=j%14,k=floor(j/56);
  let pt=p;
  if(i===4)pt=mid(p,[-65+130*j/392,29-9*k+18*sin(j/39)+4*(j%4)],ease(f));
  if(i===3){const v=ease((f-.49)*2),n=j%75,g=floor(j/75)%3;
  const body=n<55?[n%11*2.14-17,floor(n/11)*4-10]:[(n-55)%5*2+8,floor((n-55)/5)*3-4];
  pt=mid(p,[body[0]+(g-1)*43,body[1]+(g===1?-16:9)],v)}
  const u=mid(pt,target,q);
  dot(u,(small?1.95:1.54)+.28*r,i===1&&p[1]>0?G:i===0?P:B,(.61+.33*r)*(.84+.16*cos(t*3+j*.12)))
 });
 if(q>.04)for(let j=13;j<field.length;j+=2){
  const heat=.5+.5*cos(field[j][0]*.064-t*5+i);
  for(const k of [8,13])edge(field[j],field[j-k],1,heat>.84?G:B,q*(.16+.54*heat));
  if(j%14===1)dot(field[j],2+2*heat,G,q)
 }
 if(q<.95){
 c.save();c.globalAlpha=alpha;
 if(i===0)roads.forEach((road,j)=>{
  for(let k=1;k<road.length;k++)edge(road[k-1],road[k],2.3,K,alpha);
  glow(road[floor(road.length*(.25+.64*((t*.19+j*.33)%1)))],3.9,A)
 });
 if(i===1)for(let j=0;j<3;j++){dot([-32+j*16,-32],3.7+sin(t*5+j), 'white',alpha);edge([-12,17+10*j],[36-j*9,17+10*j],2.9,'white',alpha)}
 if(i===2){
  const angle=t*1.6;for(let j=0;j<36;j++)edge([0,0],[60*cos(angle-j*.017),60*sin(angle-j*.017)],1.6,G,(1-j/36)*.44*alpha);
  for(const p of [[31,-32],[-32,17],[12,22],[-12,-22]]){const h=Math.max(0,cos(angle-Math.atan2(p[1],p[0])))**6;glow(p,2.6+3*h,h>.4?G:K)}
 }
 if(i===3){
  for(let j=0;j<3;j++)for(let k=0;k<29;k++)dot([-59+k*4,42+5*j+2*cos(t*4+k*.54)],1.27,G,alpha);
  const v=ease((f-.49)*2);
  for(let j=0;j<3;j++){const x=(j-1)*43,y=j===1?-16:9;
   edge([x-18,y+8],[x+16,y+8],2.6,K,v*alpha);
   for(const k of [-11,10]){dot([x+k,y+11],4.6,K,v*alpha);dot([x+k,y+11],2,'white',v*alpha)}
  }
 }
 if(i===4){const u=(t*.24)%1;glow(mid(shapes[4][floor(u*7)*56+13],[-65+130*u,29-9*floor(u*7)+18*sin(392*u/39)],ease(f)),4.5)}
 c.restore()
 }
 c.restore()
}
function draw(dt){
 const selected=focus>=0?focus:hover,step=selected>=0?selected:floor(time/4),q=selected>=0?0:ease((time-23.6)/1.35)*(1-ease((time-26.5)/1.5));
 if(active!==step){active=step;caption.textContent=messages[step];links.forEach((el,i)=>el.classList.toggle('on',step===i))}
 c.clearRect(0,0,W,H);
 const live=points.map(([x,y,a])=>[x+R*.043*sin(a+time*2),y+R*.065*cos(time*1.8+a)+R*.11*sin(14*x/W+time*2)]);
 const heat=live.map(([x,y])=>Math.max(0,cos(T*(x/W*1.34-time*.35)+y/H*1.2))**6);
 for(const [a,b] of edges){
  const v=(heat[a]+heat[b])/2;
  edge(live[a],live[b],.76+v*.8,v>.51?G:B,.16+.5*v+.14*q);
  if(v>.52)dot(mid(live[a],live[b],(time*1.65+points[a][2])%1),1.95,G,.99)
 }
 live.forEach((p,i)=>dot(p,(small?.94:1.38)+heat[i],heat[i]>.51?G:B,.56+.44*heat[i]));
 if(small)for(const box of masks)c.clearRect(...box);
 for(let i=0;i<6;i++){weights[i]=mix(weights[i],i===step?1:0,dt&&running?1-exp(-dt*6):1);icon(i,time,q)}
}
function tick(now){const dt=Math.max(0,Math.min(.1,(now-last)/1000));time=(time+dt)%28;last=now;draw(dt);raf=requestAnimationFrame(tick)}
function sync(){
 cancelAnimationFrame(raf);button.textContent=running?'Ⅱ':'▶';button.setAttribute('aria-label',running?(es?'Pausar animación':'Pause animation'):(es?'Reproducir animación':'Play animation'));draw(0);
 if(running&&visible&&!document.hidden){last=performance.now();raf=requestAnimationFrame(tick)}
}
links.forEach((el,i)=>{
 el.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=i;if(!running)draw(0)}};
 el.onpointerleave=()=>{hover=-1;if(!running)draw(0)};
 el.onfocus=()=>{focus=i;if(!running)draw(0)};el.onblur=()=>{focus=-1;if(!running)draw(0)}
});
button.onclick=()=>{running=!running;sync()};pref.onchange=()=>{running=!pref.matches;sync()};
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(nav);
new ResizeObserver(layout).observe(nav);document.addEventListener('visibilitychange',sync);document.fonts.ready.then(layout);layout();sync()
})();
