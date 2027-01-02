(()=>{
const fig=document.querySelector('.red-piloto'),canvas=fig.querySelector('canvas'),c=canvas.getContext('2d'),btn=fig.querySelector('button'),caption=fig.querySelector('strong'),en=document.documentElement.lang==='en',pref=matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI,hypot,exp,floor}=Math,T=PI*2,blue='#204ee2',green='#087469',orange='#ec691e',ink='#0b2147';
const mix=(a,b,u)=>a+(b-a)*u,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),blend=(a,b,q)=>[mix(a[0],b[0],q),mix(a[1],b[1],q)];
const stages=[
 [0,'Un generador necesita mover carga seca','A shipper needs to move dry freight'],
 [2.6,'Su agente comparte la solicitud con ÁTICA','The shipper sends a request to ÁTICA'],
 [5,'Tres agentes comparan origen y destino','Three agents compare the pickup and delivery points'],
 [7.6,'Dos cubren la ruta. ¿Quién lleva carga seca?','Two serve this route. Who handles dry freight?'],
 [10,'Una transportadora coincide en ruta y carga','One carrier matches both route and freight'],
 [12.8,'El generador acepta la presentación','The shipper agrees to an introduction'],
 [14.6,'La transportadora también acepta','The carrier also agrees'],
 [16.5,'ÁTICA conecta a las empresas. Falta confirmar el cupo.','ÁTICA introduces the companies. Capacity is pending.'],
 [21.5,'La red sigue abierta a nuevas solicitudes','The network stays open for new requests']
];
let seed=742;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function dot(p,r,color,a=1){c.globalAlpha=a;c.beginPath();c.arc(...p,r,0,T);c.fillStyle=color;c.fill()}
function edge(p,q,w,color,a=1){c.globalAlpha=a;c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function light(p,r,color,a=1){dot(p,r*3.1,color,a*.09);dot(p,r*1.8,color,a*.19);dot(p,r+1.7,'white',a);dot(p,r,color,a);dot(p,r*.36,'white',a)}
function text(s,x,y,size,color=ink,alpha=1){c.globalAlpha=alpha;c.font='600 '+size+'px "Instrument Sans",Arial';c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y)}
const nodes=[],links=[],adj=[];
function node(x,y,side){adj.push([]);return nodes.push({x,y,side,seed:rand()*T})-1}
function link(i,j){if(adj[i].includes(j))return;adj[i].push(j);adj[j].push(i);links.push([i,j])}
const source=node(140,225,-1),hub=node(360,225,0),targets=[node(531,145,1),node(590,220,1),node(520,302,1)];
for(const s of [-1,1]){
 for(let i=0;i<137;i++){
  const r=Math.sqrt((i+.3)/137),a=i*2.39996+rand()*.18;
  node(360+s*(177+130*r*cos(a)),225+127*r*sin(a),s)
 }
 for(let i=1;i<=3;i++)node(360+s*19*i,225+sin(i*4)*9,s)
}
for(let i=0;i<nodes.length;i++){
 const n=nodes[i];
 nodes.map((m,j)=>[j,hypot(n.x-m.x,n.y-m.y)]).filter(([j])=>j!==i).sort((a,b)=>a[1]-b[1]).slice(0,i<5?6:4).forEach(([j])=>link(i,j))
}
// Distances and paths use only edges of the displayed graph.
const depth=nodes.map(()=>Infinity),parent=[],queue=[source];depth[source]=0;
for(const a of queue)for(const b of adj[a])if(depth[b]===Infinity){depth[b]=depth[a]+1;parent[b]=a;queue.push(b)}
const paths=targets.map(j=>{const a=[];while(j!==undefined){a.unshift(j);j=parent[j]}return a});
function beam(path,amount,col,opacity,reverse=false){
 const route=reverse?path.slice().reverse():path;
 const u=amount*(route.length-1);
 for(let k=0;k<route.length-1;k++){
  const f=clamp(u-k);if(!f)break;
  const a=pts[route[k]],b=blend(a,pts[route[k+1]],f);
  edge(a,b,6,col,.11*opacity);edge(a,b,2.6,col,.91*opacity);
  if(k===floor(u))light(b,4.8,col,opacity)
 }
}
const pts=[];
function draw(t){
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,720,448);c.lineCap='round';
 const morph=ease((t-15.2)/3.1)*(1-ease((t-21.5)/2.5)),clock=T*t/24,activity=ease((t-2)/1.7)*(1-ease((t-20)/4));
 const match=ease((t-9.5)/1.2)*(1-ease((t-20)/2)),selected=targets[1];
 const isActive=[1,1-ease((t-7.1)/.6),1,1-ease((t-9.4)/.7)];
 const wave=[];
 nodes.forEach(({x,y,side,seed},i)=>{
  const f=i<5?0:1;
  pts[i]=[x+side*morph*(16-(Math.abs(x-360)-177)*.19)+f*6*sin(seed+clock*3),225+(y-225)*(1-.27*morph)+f*6*cos(seed+clock*2)];
  wave[i]=Math.max(activity*exp(-(((t-2.4-depth[i]*.147)/.52)**2)),(.38+.42*activity)*Math.max(0,cos(depth[i]*.44-clock*8+seed*.24))**6)
 });
 for(const [i,j] of links){
  const v=(wave[i]+wave[j])*.5;
  edge(pts[i],pts[j],.85+v*1.4,v>.52?green:blue,.15+.66*v);
  if(v>.42){const f=(clock*8/T+nodes[i].seed)%1;dot(blend(pts[i],pts[j],f),2.2,green,v)}
 }
 nodes.forEach(({seed},i)=>{const v=wave[i];dot(pts[i],1.45+v*2.5+seed*.15,v>.58?green:blue,.41+.59*v);if(seed<.39)light(pts[i],3+v*1.4,green,.9)});
 // Both orbital contours deform continuously into the two lobes of a lemniscate.
 function curve(u,l){
  const a=u*T,s=u<.5?1:-1,k=a%(PI),spread=l*(3.9+1.35*sin(6*a+clock*5));
  const x=mix(179-145*cos(2*k),324*sin(k),morph),y=mix(-146*sin(2*k),-141*sin(2*k),morph);
  return [360+s*(x-spread*cos(2*k)),225+s*(y-spread*sin(2*k))]
 }
 for(let l=-3;l<=3;l++){
  let prev;
  for(let j=0;j<480;j++){
   const u=j/480,p=curve(u,l);
   if(j%240)edge(prev,p,l===0?1.75:.8,blue,l===0?.78:.26);
   if(!(j%3))dot(p,l===0?1.8:1.12,blue,.65);
   prev=p
  }
 }
 for(let i=0;i<6;i++){
  const u=(t/8+i/6)%1,color=i%3===1?blue:green;
  for(let j=1;j<=22;j++){
   const v=(u-j/660+1)%1;
   if(floor(v*2)!==floor(u*2))break;
   if(floor(v*2)===floor((v+1/660)*2))edge(curve(v,0),curve(v+1/660,0),4-j*.11,color,(1-j/23)*(morph+(1-morph)*ease(Math.min(u%.5,.5-u%.5)/.025)))
  }
  light(curve(u,0),4.2,color,morph+(1-morph)*ease(Math.min(u%.5,.5-u%.5)/.025))
 }
 if(t>2.4&&t<16.8)paths.forEach((route,i)=>beam(route,clamp((t-2.4)/(3.1+i*.44)),blue,(1-match)*isActive[i+1]*.66));
 if(match){
  beam(paths[1],clamp((t-9.5)/1.6),orange,match*.96);
  if(t>12.7)beam(paths[1],clamp((t-12.7)/1.8),green,match);
  if(t>14.5)beam(paths[1],clamp((t-14.5)/1.8),green,match,true)
 }
 for(const [i,id] of [source,...targets].entries()){
  const a=1-(1-isActive[i])*.86*(1-ease((t-20)/2)),hot=(id===source||id===selected)&&match>.45;
  const color=hot?orange:green,p=pts[id];
  light(p,8+sin(clock*12+i)*1.3,color,a);
  if(hot&&t>=(i===0?12.8:14.6)){dot(p,11,green);edge([p[0]-5,p[1]],[p[0]-1,p[1]+4],2.5,'white');edge([p[0]-1,p[1]+4],[p[0]+6,p[1]-4],2.5,'white')}
 }
 dot(pts[hub],31,blue,.11);dot(pts[hub],24,'white');light(pts[hub],12,match>.45?orange:blue);
 text(en?'Shippers':'Generadores de carga',177,36,23);text(en?'Carriers':'Transportadoras',543,36,23);
 text('ÁTICA',360,63,21,blue);
 const status=t<2.6?['Solicitud','Request']:t<7.6?['Origen y destino','Origin and destination']:t<10?['Tipo de carga','Cargo type']:t<12.8?['Ruta y carga compatibles','Route and cargo match']:t<16.5?['Aceptación de ambas partes','Mutual consent']:['Red de agentes','Agent network'];
 text(status[en?1:0],360,423,24,match>.45?'#af470c':blue);
 const stage=stages.filter(a=>t>=a[0]).pop(),str=stage[en?2:1];if(caption.textContent!==str)caption.textContent=str;
 c.globalAlpha=1
}
let time=pref.matches?18.7:0,playing=!pref.matches,visible=false,last,id;
function tick(now){time=(time+Math.max(0,Math.min(.1,(now-last)/1000)))%24;last=now;draw(time);id=requestAnimationFrame(tick)}
function sync(){cancelAnimationFrame(id);btn.textContent=playing?'Ⅱ':'▶';btn.setAttribute('aria-label',playing?(en?'Pause':'Pausar'):(en?'Play':'Reproducir'));draw(time);if(playing&&visible&&!document.hidden){last=performance.now();id=requestAnimationFrame(tick)}}
btn.onclick=()=>{playing=!playing;sync()};
pref.onchange=()=>{playing=!pref.matches;time=18.7;sync()};
new IntersectionObserver(([e])=>{visible=e.isIntersecting;document.body.classList.toggle('viendo-red',visible);sync()},{threshold:.1}).observe(fig);
document.addEventListener('visibilitychange',sync);document.fonts.ready.then(sync);sync()
})();
