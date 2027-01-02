(()=>{
const fig=document.querySelector('.red-piloto'),c=fig.querySelector('canvas').getContext('2d'),btn=fig.querySelector('button'),title=fig.querySelector('strong');
c.scale(2,2);
const blue='#204ee2',ink='#0b1526',orange='#df622b',tau=Math.PI*2;
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
let seed=79;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const stages=[
 [0,(document.documentElement.lang==='en'?"A shipper requests transport":'El generador busca transporte para su carga')],
 [3,(document.documentElement.lang==='en'?"Agents compare the route and cargo type":'Los agentes comparan la ruta y el tipo de carga')],
 [7,(document.documentElement.lang==='en'?"One carrier matches both criteria":'Una transportadora coincide en ambos criterios')],
 [10,(document.documentElement.lang==='en'?"The shipper accepts the introduction":'El generador acepta la presentación')],
 [12,(document.documentElement.lang==='en'?"The carrier also agrees":'La transportadora también acepta')],
 [14,(document.documentElement.lang==='en'?"Introduced. Capacity still needs confirmation.":'Se presentan las dos empresas. Falta confirmar el cupo.')]
];
const A=[161,224],B=[559,224],M=[360,224];
const chain=[A,[208,207],[247,232],[299,205],M];
const branches=[
 [M,[394,161],[452,158],[500,104],[559,104]],
 [M,[417,245],[463,216],[508,235],B],
 [M,[403,286],[445,316],[492,300],[559,344]]
];
const background=[];
for(const side of [0,1]){
 const pts=[];
 for(let i=0;i<86;i++){
  const x=rand()*184+136,y=rand()*296+75;
  pts.push([side?720-x:x,y]);
 }
 for(let i=0;i<pts.length;i++)for(let j=0;j<i;j++)
  if(Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])<44)background.push([pts[i],pts[j]]);
}
function dot([x,y],r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function line(a,b,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
function label(text,x,y,size,col=ink){
 c.font='600 '+size+'px "Instrument Sans",Arial';c.textAlign='center';c.lineWidth=7;c.strokeStyle='white';c.strokeText(text,x,y);c.fillStyle=col;c.fillText(text,x,y)
}
function symbol(truck){
 const el=document.createElement('canvas');el.width=240;el.height=190;const p=el.getContext('2d');p.scale(2,2);
 p.fill(new Path2D(truck?'M4 20H73V64H4Z M77 32H99L115 51V70H77Z M5 66H112V71H5Z':'M3 32L60 5L117 32V39H3Z M10 42H110V87H10Z'));
 if(truck){
  p.clearRect(82,38,15,14);
  for(const x of [23,51,95]){p.beginPath();p.arc(x,74,10,0,tau);p.fill();p.clearRect(x-3,71,6,6)}
 }else{p.clearRect(40,52,40,36);for(let i=0;i<4;i++)p.fillRect(44,55+8*i,32,4)}
 const pixels=p.getImageData(0,0,240,190).data;p.clearRect(0,0,120,95);
 p.font='bold 5px monospace';
 for(let y=1;y<95;y+=4)for(let x=1;x<120;x+=3){
  if(pixels[4*(2*y*240+2*x)+3]){p.fillStyle=rand()<.5?blue:ink;p.fillText('01+x#='[Math.floor(rand()*6)],x,y+2)}
 }
 return el
}
const truck=symbol(true),warehouse=symbol(false);
function pulse(path,u,color,width){
 for(let i=1;i<path.length;i++){
  const v=Math.min(1,Math.max(0,u*(path.length-1)-i+1));if(!v)break;
  const a=path[i-1],b=path[i],p=[a[0]+v*(b[0]-a[0]),a[1]+v*(b[1]-a[1])];
  line(a,p,color,width);dot(a,3.6,color);
  if(v<1){dot(p,12,'#204ee229');dot(p,5,color);dot(p,2,'white')}
 }
}
function agent(pos,active,accepted,t){
 const color=active?blue:'#8395b3';
 if(active)dot(pos,24+4*Math.sin(5*t),'#204ee218');
 dot(pos,18,color);dot(pos,15,'white');dot(pos,10,color);
 if(accepted){
  const [x,y]=pos;line([x-5,y],[x-1,y+4],'white',2.4);line([x-1,y+4],[x+6,y-4],'white',2.4)
 }else dot(pos,3,'white')
}
function paint(t){
 c.clearRect(0,0,720,448);c.lineCap='round';c.lineJoin='round';
 const selected=t>=7,joined=t>=14;
 const msg=stages.filter(([start])=>t>=start).pop()[1];if(title.textContent!==msg)title.textContent=msg;
 c.globalAlpha=1-ease((t-18)/1.0);
 for(const [a,b] of background){line(a,b,'#dce7fc',.85);dot(a,1.8,'#abc2f0')}
 label((document.documentElement.lang==='en'?"Shippers":'Generadores de carga'),152,42,25);label((document.documentElement.lang==='en'?"Carriers":'Transportadoras'),576,42,25);
 for(const y of [104,224,344]){
  c.save();if(y!==224)c.globalAlpha*=.36;
  c.drawImage(warehouse,19,y-42,103,82);line([122,y],[161,y],blue,1.8);c.restore();
  if(y!==224)agent([161,y],false,false,t);
  c.save();if(selected&&y!==224)c.globalAlpha*=.28;
  c.drawImage(truck,600,y-42,106,84);line([559,y],[600,y],blue,1.8);c.restore();
 }
 for(const path of [chain,...branches])pulse(path,1,'#b6caf6',1.5);
 pulse(chain,ease((t-.45)/2.55),blue,3);
 branches.forEach((path,i)=>{
  c.save();if(selected&&i!==1)c.globalAlpha*=.18;
  pulse(path,ease((t-3-i*.25)/1.8),blue,2.8);
  if(t>5&&!selected)pulse([...path].reverse(),ease((t-5-i*.12)/1.7),ink,2);
  c.restore();
  agent(path[4],t>=4.8+i*.25&&(!selected||i===1),i===1&&t>=12,t);
 });
 if(t>10)pulse(chain,ease((t-10)/1.85),orange,2.7);
 if(t>12)pulse([...branches[1]].reverse(),ease((t-12)/1.85),orange,2.7);
 if(joined){
  const path=chain.concat(branches[1].slice(1));
  pulse(path,1,blue,3.5);pulse(path,(t-14)%2/2,orange,2);
 }
 agent(A,true,t>=10,t);
 dot(M,30,'#fff');dot(M,23,t>=3?orange:ink);dot(M,9,'white');
 label('ÁTICA',360,184,24,ink);
 if(selected){
  label((document.documentElement.lang==='en'?"Other route":'Otra ruta'),474,78,21,'#42536b');label((document.documentElement.lang==='en'?"Other cargo":'Otra carga'),468,375,21,'#42536b');
  label((document.documentElement.lang==='en'?"Route and cargo match":'Ruta y carga compatibles'),362,292,21,blue)
 }
 label(t>=10?(document.documentElement.lang==='en'?"Accepts":'Acepta'):(document.documentElement.lang==='en'?"Request":'Solicitud'),150,413,23,t>=10?blue:ink);
 label(t>=12?(document.documentElement.lang==='en'?"Accepts":'Acepta'):(document.documentElement.lang==='en'?"Offer":'Oferta'),575,413,23,t>=12?blue:ink);
 c.globalAlpha=1;
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let t=reduced.matches?16:0,on=!reduced.matches,visible=false,last,id;
function tick(now){t=(t+Math.max(0,Math.min(.12,(now-last)/1000)))%19;last=now;paint(t);id=requestAnimationFrame(tick)}
function sync(){cancelAnimationFrame(id);btn.textContent=on?'Ⅱ':'▶';btn.setAttribute('aria-label',on?(document.documentElement.lang==='en'?"Pause animation":'Pausar animación'):(document.documentElement.lang==='en'?"Play animation":'Reproducir animación'));paint(t);if(on&&visible){last=performance.now();id=requestAnimationFrame(tick)}}
btn.onclick=()=>{on=!on;sync()};
reduced.onchange=()=>{on=false;t=16;sync()};
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;document.body.classList.toggle("viendo-red",visible);sync()},{threshold:.12}).observe(fig);
document.fonts.ready.then(sync);sync();
})();
