(()=>{
const fig=document.querySelector('.ws-network');let c=fig.querySelector('canvas').getContext('2d');
const [toggle,replay]=fig.querySelectorAll('button'),caption=fig.querySelector('span'),bar=fig.querySelector('progress');
const en=document.documentElement.lang==='en',reduced=matchMedia('(prefers-reduced-motion: reduce)');
const blue='#204ee2',ink='#0b2147',green='#087469',orange='#ef721e';
const labels=en?['Analyze costs','Check routes','Create reports']:['Analizar costos','Revisar rutas','Crear informes'];
const captions=en?['Where could a delay affect our shipment?','We connect route data with experience','One question leads to three tasks','AI helps the team explore each one','What should we change before dispatch?']:['¿Dónde podría retrasarse el despacho?','Conectamos datos de la ruta y experiencia','Una pregunta abre tres tareas','El equipo explora cada una con IA','¿Qué ajustamos antes de despachar?'];
const {sin,cos,PI,hypot}=Math,clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,v)=>a+(b-a)*v;
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
function edge(a,b,w,col,u=1){c.beginPath();c.moveTo(...a);c.lineTo(mix(a[0],b[0],u),mix(a[1],b[1],u));c.lineWidth=w;c.strokeStyle=col;c.stroke()}
// Each sample keeps its place in the wave as it changes shape.
const samples=[];
for(let i=0;i<3;i++)for(let j=0;j<36;j++)for(let k=0;k<12;k++){
 const u=(i*36+j)/107,v=k/11,h=j/35,x=115+i*245;
 let target;
 if(i===0)target=[x-76+43*Math.floor(j/9)+3*(j%9),288-v*[60,108,88,168][Math.floor(j/9)]];
 if(i===1)target=[x+65*sin(2.5*PI*h-1.1)+(v-.5)*18,292-184*h];
 if(i===2)target=[x-73+h*[146,146,93,0,146,137,118,0,146,146,124,80][k],104+k*17];
 if(i===2&&k===3)target=[x-73+90*h,104];
 if(i===2&&k===7)target=[x-73+90*h,109];
 samples.push({i,j,k,u,v,target})
}
// Attach the lower mesh to actual moving samples in each illustration.
const nodes=[],links=[];
function connect(a,b){links.push([a,b])}
for(let col=0;col<=30;col++){
 for(let row=0;row<4;row++){
  const id=nodes.length,x=40+col*21.3+6*sin(id*72),y=348+14*sin(col*.43)+ (row-1.5)*(17+5*cos(col*.6))+5*cos(id*45);
  nodes.push({x,y,lag:col*.072+row*.045+.05*sin(id)});
  if(row)connect(id-1,id);
  if(col){
   connect(id-4,id);
   if(row&&col%2)connect(id-5,id);
   if(row<3&&!(col%2))connect(id-3,id)
  }
 }
}
for(const [sample,col] of [[48,0],[156,2],[264,4],[372,6],[438,12],[444,13],[875,23],[983,24],[1091,25],[1223,27]]){
 const id=nodes.length;
 nodes.push({sample,lag:col*.072-.12});
 connect(id,col*4);connect(id,(col+1)*4)
}
function network(t,positions,alpha){
 if(!alpha)return;
 const points=nodes.map(n=>n.sample===undefined?[n.x,n.y]:positions[n.sample]);
 const phase=(t-8.8)%3.1;
 for(const [a,b] of links){
  const u=(phase-nodes[a].lag)/(nodes[b].lag-nodes[a].lag);
  const light=Math.exp(-(((phase-(nodes[a].lag+nodes[b].lag)/2)/.31)**2));
  c.globalAlpha=alpha*(.23+.64*light);
  edge(points[a],points[b],1+light,blue);
  if(u>0&&u<1){
   c.globalAlpha=alpha;
   edge(points[a],points[b],2.4,green,u);
   dot(mix(points[a][0],points[b][0],u),mix(points[a][1],points[b][1],u),2.6,green)
  }
 }
 nodes.forEach(({lag},i)=>{
  const light=Math.exp(-(((phase-lag)/.23)**2));
  c.globalAlpha=alpha*(.6+.4*light);
  if(light>.2)dot(...points[i],10*light,'#08746925');
  dot(...points[i],2.2+2.6*light,light>.4?green:blue)
 });
 c.globalAlpha=1
}
function draw(t){
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,720,500);
 const positions=[],end=smooth((t-17.5)/2.5);
 for(const {i,j,k,u,v,target} of samples){
  const a=2*PI*u,b=v-.5,phase=t*3*PI/10+v*2.3;
  const m=smooth((t-6.5-i*.52-u*.55)/2.8)*(1-end);
  const wave=[34+652*u+21*b*sin(a*2+phase),237+92*sin(a*1.45-phase)+b*(165+64*cos(2*a-phase))+26*cos(3*a+phase)];
  const p=wave.map((z,n)=>mix(z,target[n],m)),idx=positions.length;
  const glow=Math.exp(-(((u-((t*.3+.1*v)%1.5-.25))/.09)**2));
  if(m<1){
   c.globalAlpha=(1-m)*(.13+glow*.55);
   if(idx>=12)edge(positions[idx-12],p,1,blue);
   if(k&&j%3===0)edge(positions[idx-1],p,.8,blue)
  }
  positions.push(p);
  c.globalAlpha=mix(.42+.48*v+.1*glow,.92,m);
  dot(...p,mix(1.45+glow*1.9,i===2?2:1.58,m),glow>.6?green:blue)
 }
 network(t,positions,smooth((t-9.1)/1.45)*(1-smooth((t-17.5)/1.2)));
 for(let i=0;i<3;i++){
  const x=115+245*i,f=smooth((t-9.4-i*.55)/.7)*(1-end);
  if(!f)continue;
  c.globalAlpha=f;
  if(i===1)for(const h of [0,.46,1]){
   const px=x+65*sin(2.5*PI*h-1.1),py=292-184*h;
   dot(px,py,14+3*sin(t*4),green+'25');dot(px,py,10,'white');dot(px,py,7,green)
  }
  c.font='600 23px "Instrument Sans",Arial';c.textAlign='center';c.fillStyle=ink;c.fillText(labels[i],x,447);
 }
 c.globalAlpha=1;
 const text=captions[t<3?0:t<7?1:t<10?2:t<13?3:4];if(caption.textContent!==text)caption.textContent=text;bar.value=t
}
let time=reduced.matches?14:.45,playing=!reduced.matches,visible=false,last,id;
function tick(now){time=(time+Math.max(0,Math.min(.1,(now-last)/1000)))%20;last=now;draw(time);id=requestAnimationFrame(tick)}
function sync(){cancelAnimationFrame(id);toggle.textContent=playing?'Ⅱ':'▶';toggle.setAttribute('aria-label',playing?(en?'Pause':'Pausar'):(en?'Play':'Reproducir'));draw(time);if(visible&&playing&&!document.hidden){last=performance.now();id=requestAnimationFrame(tick)}}
toggle.onclick=()=>{playing=!playing;sync()};replay.onclick=()=>{time=0;playing=true;sync()};
reduced.onchange=()=>{playing=false;time=14;sync()};
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(fig);
document.addEventListener('visibilitychange',sync);document.fonts.ready.then(sync);sync()
})();
