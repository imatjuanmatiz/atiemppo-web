
(()=>{
const scene=document.querySelector('.at-red');
if(!scene)return;
let visible=false;

const canvas=scene.querySelector('canvas'), c=canvas.getContext('2d');
if(!c)return;
const compact=matchMedia('(max-width: 760px)').matches;
if(compact){canvas.width=1000;canvas.height=563}
c.scale(canvas.width/1000,canvas.height/563);
const backdrop=document.createElement('canvas');
backdrop.width=canvas.width;backdrop.height=canvas.height;
const backdropCtx=backdrop.getContext('2d');
let cachedPhase=-1;
const play=scene.querySelector('button');
let seed=745;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const {sin,cos,exp,floor,PI}=Math,blue='#204ee2',ink='#0b1526';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const noise=Array.from({length:4096},rand);
function n(x){const i=floor(x);return noise[i&4095]+(noise[(i+1)&4095]-noise[i&4095])*smooth(x-i)}
function rough(x){return 36*n(x/42)+18*n(x/15)+7*n(x/5)+4*n(x/2)}
const peak=(x,a,b)=>exp(-(((x-a)/b)**2));
function ridge(x,k){
 const h=[320-138*peak(x,680,250)-78*peak(x,270,140),
 342-207*peak(x,695,145)-81*peak(x,444,87)-76*peak(x,870,91),
 385-126*peak(x,325,160)-109*peak(x,820,140),
 450-93*peak(x,60,218)-97*peak(x,970,190)][k];
 return h+rough(x+700*k)-32;
}
function road(x){return 440-90*peak(x,311,140)-172*peak(x,687,156)+12*sin(x/37)+6*sin(x/14)}
const atlas=document.createElement('canvas');atlas.width=384;atlas.height=120;
const a=atlas.getContext('2d');a.font='bold 14px monospace';
const chars='.:+x01=/|%*#~7-8';
['#7597bc','#406690','#345777','#0e2948',blue].forEach((color,j)=>{
 a.fillStyle=color;[...chars].forEach((v,i)=>a.fillText(v,i*24+4,j*24+16));
});
const particles=[];
for(let x=0;x<1000;x+=3.2){
 const heights=[0,1,2,3].map(k=>ridge(x,k));
 for(let y=100;y<519;y+=4.4){
  let k=3;while(k>=0&&y<heights[k])k--;
  if(k<0)continue;
  const d=y-heights[k],u=x+.52*y+28*sin(y/59+x/98);
  const shade=.52*n(u/26)+.3*n(u/7)+.18*n(y/5+x/49);
  const light=k===1&&y<190&&d<34*shade;
  if(rand()>(light?.16:.43+.95*shade)*clamp((525-y)/36))continue;
  const tx=80+rand()*845, band=rand(), v=rand();
  if(band<.33)rand();
  particles.push({x:x+rand(),y:y+rand(),k:Math.min(3,Math.max(0,k+(shade>.64?1:shade<.38?-1:0))),
   ch:floor(rand()*16)*24,tx,band,v,dx:rand()*220-110,dy:rand()*250-170,lag:rand()*.26+x*.00017});
 }
}
function circle(x,y,r,color){c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=color;c.fill()}
function label(s,x,y,size,color=ink,align='left'){
 c.textAlign=align;c.fillStyle=color;c.font='600 '+size+'px Instrument,Arial,sans-serif';c.fillText(s,x,y);
}
// El punto al final de la carretera se convierte en el primer nodo.
const hubs=[[842,304,(document.documentElement.lang==='en'?"Gradient":'Pendiente')],[722,129,(document.documentElement.lang==='en'?"Load":'Carga')],[610,340,(document.documentElement.lang==='en'?"Speed":'Velocidad')],[413,222,(document.documentElement.lang==='en'?"Time":'Tiempo')],[324,427,(document.documentElement.lang==='en'?"Fuel":'Combustible')],[126,321,(document.documentElement.lang==='en'?"Cost":'Costo')]];
const nodes=hubs.slice(), edges=[];
for(let i=0;i<1150&&nodes.length<100;i++){
 const x=55+rand()*890,y=52+rand()*468;
 if(x<560&&y<168 || ((x-505)/480)**2+((y-295)/252)**2>1)continue;
 if(nodes.every(([a,b,name])=>Math.hypot(x-a,y-b)>(name?68:35)))nodes.push([x,y]);
}
nodes.forEach(([x,y,name],i)=>{
 const nearest=nodes.map(([a,b],j)=>({j,d:Math.hypot(x-a,y-b)})).sort((a,b)=>a.d-b.d);
 for(const {j} of nearest.slice(1,name?8:5)){
  const pair=[i,j].sort((a,b)=>nodes[b][0]-nodes[a][0]);
  if(!edges.some(e=>e[0]===pair[0]&&e[1]===pair[1]))edges.push(pair);
 }
});
const links=[[0,1],[0,2],[1,2],[2,3],[2,4],[3,4],[3,5],[4,5]];
for(const p of particles){
 const [i,j]=edges[floor(rand()*edges.length)],u=rand(),r=rand()**3*28,angle=rand()*PI*2;
 p.tx=nodes[i][0]*(1-u)+nodes[j][0]*u+r*cos(angle)-4;
 p.ty=nodes[i][1]*(1-u)+nodes[j][1]*u+r*sin(angle)-4;
}
// El pulso solo puede desplazarse por aristas existentes.
const adjacent=nodes.map(()=>[]);
for(const [i,j] of edges){
 const d=Math.hypot(nodes[i][0]-nodes[j][0],nodes[i][1]-nodes[j][1]);
 adjacent[i].push([j,d]);adjacent[j].push([i,d]);
}
function route(source,target){
 const dist=nodes.map(()=>Infinity),prev=[],visited=new Set();
 dist[source]=0;
 while(!visited.has(target)){
  let i=-1;
  for(let j=0;j<nodes.length;j++)
   if(!visited.has(j)&&dist[j]<(i<0?Infinity:dist[i]))i=j;
  if(i<0)throw Error('Sin camino al nodo '+target);
  visited.add(i);
  for(const [j,d] of adjacent[i]){
   if(j<hubs.length&&j!==target)continue;
   if(dist[i]+d<dist[j]){dist[j]=dist[i]+d;prev[j]=i}
  }
 }
 const path=[];
 for(let j=target;j!==source;j=prev[j]){
  const i=prev[j],scale=(target-source)*.94/dist[target];
  path.unshift([i,j,8+source*.94+dist[i]*scale,(dist[j]-dist[i])*scale]);
 }
 return path;
}
const paths=links.map(([i,j])=>route(i,j));
// Los frentes se ramifican según la distancia por la red desde Pendiente.
const arrival=nodes.map(()=>Infinity);
arrival[0]=0;
const pending=[0];
for(let k=0;k<pending.length;k++){
 const i=pending[k];
 for(const [j,length] of adjacent[i]){
  const next=arrival[i]+length/255;
  if(next<arrival[j]){arrival[j]=next;pending.push(j)}
 }
}
const period=2.15;
function network(t){
 const fade=opened||advance>0?1:1-smooth((t-16.1)/1.4);
 if(t<7||!fade)return;
 const lit=new Set(),spots=[];
 function stroke(i,j,u,width,alpha){
  const [x,y]=nodes[i],[a,b]=nodes[j];
  c.globalAlpha=fade*alpha;c.strokeStyle=blue;c.lineWidth=width;
  c.beginPath();c.moveTo(x,y);c.lineTo(x+(a-x)*u,y+(b-y)*u);c.stroke();
 }
 const reveal=i=>smooth((t-7.1-(940-nodes[i][0])*.002)/.7);
 for(const [i,j] of edges)stroke(i,j,1,.85,.37*Math.min(reveal(i),reveal(j)));
 // La estela pierde intensidad después de que el pulso alcanza cada nodo.
 for(const edge of edges){
  const [i,j]=arrival[edge[0]]<=arrival[edge[1]]?edge:[edge[1],edge[0]];
  const elapsed=t-8-arrival[i];
  if(elapsed<0)continue;
  const age=elapsed%period;
  const [x,y]=nodes[i],[a,b]=nodes[j];
  const duration=Math.hypot(a-x,b-y)/255;
  if(age>duration+.7)continue;
  const u=clamp(age/duration),strength=1-smooth((age-duration)/.7);
  stroke(i,j,u,1.8,.77*strength);
  if(u<1){
   const px=x+(a-x)*u,py=y+(b-y)*u;
   c.globalAlpha=fade;
   circle(px,py,6,'#204ee22b');circle(px,py,2.6,blue);
  }
 }
 for(const path of paths){
  for(const [i,j,start,duration] of path){
   const u=clamp((t-start)/duration);
   if(!u)continue;
   lit.add(i);
   stroke(i,j,u,2,.85);
   if(u===1){lit.add(j);continue}
   spots.push([nodes[i][0]*(1-u)+nodes[j][0]*u,nodes[i][1]*(1-u)+nodes[j][1]*u]);
  }
 }
 nodes.forEach(([x,y],i)=>{
  if(i<hubs.length)return;
  const age=t-8-arrival[i];
  const energy=age<0?0:1-smooth((age%period)/.68);
  if(energy>0){
   c.globalAlpha=fade*energy;
   circle(x,y,12-5*energy,'#204ee243');
  }
  c.globalAlpha=fade*(lit.has(i)?1:Math.max(energy,reveal(i)*.75));
  if(lit.has(i))circle(x,y,5,'white');
  circle(x,y,lit.has(i)?3.7:2.4+energy*1.7,blue);
 });
 c.globalAlpha=fade;
 for(const [x,y] of spots){circle(x,y,11,'#204ee235');circle(x,y,5,blue);circle(x,y,2,'white')}
 hubs.forEach(([x,y,name],i)=>{
  const u=smooth((t-7.7-i*.94)/.4);
  if(!u)return;
  c.globalAlpha=u*fade;
  const color=i===5?'#db5923':blue;
  const pulse=(t-7.65-i*.94)%1.8/1.8;
  c.globalAlpha*=1-pulse;circle(x,y,12+pulse*28,i===5?'#ffb57580':'#204ee24a');
  c.globalAlpha=u*fade;circle(x,y,13,'white');circle(x,y,9,color);
  circle(x,y,3,'white');
  c.textAlign='center';c.font='600 22px Instrument,Arial,sans-serif';
  c.strokeStyle='white';c.lineWidth=7;c.lineJoin='round';
  c.strokeText(name,x,y+39);label(name,x,y+39,22,ink,'center');
 });
}
// Cache the settled landscape or network. Pulses and route labels stay live.
function render(t){
 c.fillStyle='#fff';c.fillRect(0,0,1000,563);
 const m=smooth((t-5.6)/4.2)*(opened||advance>0?1:1-smooth((t-16.1)/2.9));
 const intro=smooth(t/1.45), graph=smooth((m-.64)/.36);
 const phase=m===1?1:m===0&&t>=.5?0:-1;
 if(phase>=0&&phase===cachedPhase){
  c.drawImage(backdrop,0,0,1000,563);
 }else{
 c.globalAlpha=1-smooth(m*2);
 const glow=c.createRadialGradient(816,119,15,816,119,107);
 glow.addColorStop(0,'#ffb97166');glow.addColorStop(1,'#ffda9400');circle(816,119,107,glow);
 const sun=c.createLinearGradient(0,93,0,145);sun.addColorStop(0,'#ed6937');sun.addColorStop(1,'#ffb35d');circle(816,119,25,sun);
 c.globalAlpha=1;
 for(let idx=0;idx<particles.length;idx+=compact?2:1){
  const p=particles[idx];
  const q=smooth((m-p.lag)/.57), wave=4*q*(1-q), scatter=wave+(1-intro)*(1-smooth(t*2));
  const x=p.x+(p.tx-p.x)*q+scatter*(p.dx+32*sin(t+p.y*.03));
  const y=p.y+(p.ty-p.y)*q+scatter*(p.dy+23*cos(p.x*.04+t));
  const opacity=.07+.3*p.v;
  c.globalAlpha=(.82+ .15*sin(p.x+p.y+t))*(1-q)+q*opacity;
  c.drawImage(atlas,p.ch,(q>.62?4:p.k)*24,20,20,x,y,compact?11:8,compact?11:8);
 }
 if(phase>=0){backdropCtx.drawImage(canvas,0,0);cachedPhase=phase}
 }
 c.globalAlpha=1;
 network(t);
 const progress=smooth((t-.55)/4.95);
 c.globalAlpha=1-smooth(m*3);
 const f=road;
 const end=80+845*progress;
 for(let i=0;i<2;i++){
  c.beginPath();for(let x=80;x<=end;x+=1)c.lineTo(x,f(x));
  c.strokeStyle=i?blue:'white';c.lineWidth=i?3:7;c.stroke();
 }
 const travel=smooth((t-5.6)/2.4);
 const xx=end+(842-end)*travel,yy=f(end)+(304-f(end))*travel-66*sin(PI*travel);
 c.globalAlpha=1-smooth((t-7.9)/.34);circle(xx,yy,12+8*sin(t*5),'#204ee22b');circle(xx,yy,9,'white');circle(xx,yy,6,blue);
 c.globalAlpha=1-smooth(m*2);
 label((document.documentElement.lang==='en'?"Crossing the Andes":'Cruzar la cordillera'),54,76,39);label((document.documentElement.lang==='en'?"changes the cost of a trip.":'cambia el costo del viaje.'),54,122,39,blue);
 c.globalAlpha=graph;
 label((document.documentElement.lang==='en'?"We connect the data":'Conectamos los datos'),54,76,39);
 label((document.documentElement.lang==='en'?"to explain the cost.":'para entender el costo.'),54,122,39,blue);
 c.globalAlpha=1;
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let time=reduced.matches?15.5:0,playing=!reduced.matches,prev=performance.now(),id;
// La extensión comparte los nodos, la fase de los pulsos y el reloj del paisaje.
const area=document.querySelector('#explorar'),layer=area.querySelector('.ramas'),pen=layer.getContext('2d');
const buttons=[...area.querySelectorAll('nav a')];
buttons.forEach((b,i)=>b.dataset.trackCta='red_'+i);
let routes=[],depth=0,opened=false,advance=0;
function layout(){
 const box=canvas.getBoundingClientRect(),zone=area.getBoundingClientRect(),base=buttons[0].getBoundingClientRect();
 if(!box.width)return;
 const top=box.top+box.height*.69;
 depth=base.top-top;
 layer.style.top=(top-zone.top)+'px';layer.style.height=(depth+4)+'px';
 layer.width=zone.width*2;layer.height=(depth+4)*2;pen.setTransform(2,0,0,2,0,0);
 const cols=buttons.filter(b=>b.offsetTop===buttons[0].offsetTop).length;
 const used=new Set();
 routes=buttons.slice(0,cols).map((b,i)=>{
  const rect=b.getBoundingClientRect(),end=rect.left-zone.left+rect.width/2;
  const wanted=130+730*i/(cols-1);
  const candidates=nodes.map(([x,y],j)=>({j,x,y,score:Math.abs(x-wanted)+1.4*(530-y)}))
   .filter(p=>p.j>=6&&p.y>390&&!used.has(p.j)&&!(Math.abs(p.x-324)<90&&p.y<480)).sort((a,b)=>a.score-b.score);
  const {x,y,j}=candidates[0];used.add(j);
  const sx=box.left-zone.left+x*box.width/1000,sy=box.top-top+y*box.height/562.5;
  const path=[[sx,sy]];
  const gap=zone.top-top;
  for(let k=1;k<=3;k++){
   const f=k/4;
   path.push([sx+sin(i*7+k*2)*12+(end-sx)*.13*f,sy+(gap-sy)*f]);
  }
  for(let k=0;k<6;k++){
   const u=k/6;
   path.push([sx+(end-sx)*(.13+.87*smooth(u))+sin(3*i+k*2)*Math.min(10,zone.width/50),gap+(depth-gap)*(u*.88+.03*sin(k+i))]);
  }
  path.push([end,depth-2]);
  return {path,j};
 });
 if(!playing)extend();
}
function extend(){
 pen.clearRect(0,0,layer.width,layer.height);
 if(!advance)return;
 function point(x,y,r,color){pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fillStyle=color;pen.fill()}
 function line(x,y,a,b,color,width){
  pen.strokeStyle=color;pen.lineWidth=width;pen.beginPath();pen.moveTo(x,y);pen.lineTo(a,b);pen.stroke()
 }
 routes.forEach(({path,j},i)=>{
  let delay=arrival[j];
  for(let k=1;k<path.length;k++){
   const [x,y]=path[k-1],[a,b]=path[k],u=clamp(advance*(path.length-1)-(k-1));
   if(!u)break;
   const dx=a-x,dy=b-y,duration=Math.hypot(dx,dy)/310;
   const age=(time-8-delay)%period;
   line(x,y,x+u*dx,y+u*dy,'#7094ec',1.15);
   if(k>1){
    for(let q=1;q<16;q++){
     const r=q/16;
     if(r>u)break;
     point(x+dx*r+9*sin(q*72+i),y+dy*r+7*cos(q*91+k),.85,'#a7bff5');
    }
    if(k<path.length-1){
     const tx=x+dx*.6+sin(i+k)*20,ty=y+dy*.7+6;
     line(x,y,x+(tx-x)*u,y+(ty-y)*u,'#bfd2fa',.8);
     if(u===1){line(tx,ty,a,b,'#bfd2fa',.8);point(tx,ty,1.8,'#7198ed')}
    }
   }
   if(u===1)point(a,b,k===path.length-1?4:2.7,blue);
   if(age>=0&&age<duration+.48){
    const v=Math.min(u,age/duration);
    line(x,y,x+v*dx,y+v*dy,'rgba(32,78,226,'+(1-smooth((age-duration)/.48))+')',2);
    if(v<1){point(x+dx*v,y+dy*v,7,'#204ee226');point(x+dx*v,y+dy*v,3,blue)}
   }
   delay+=duration;
  }
 });
}
function scrollState(){
 const rect=area.getBoundingClientRect();
 opened=scrollY>12&&rect.top<innerHeight-10;
 if(!playing){advance=opened&&time>=9.8?1:0;extend()}
}
window.addEventListener('scroll',scrollState,{passive:true});
const observer=new ResizeObserver(()=>{layout();scrollState()});
observer.observe(area);observer.observe(canvas);observer.observe(document.querySelector('.h27-hero-grid'));
document.fonts.ready.then(layout);

function tick(now){
 if(playing&&visible&&now!==prev&&now-prev<(compact?32:22)){
  id=requestAnimationFrame(tick);return
 }
 if(playing&&!document.hidden){
  const dt=Math.max(0,Math.min(.1,(now-prev)/1000));
  time+=dt*(opened&&time<9.8?Math.min(6,1+(9.8-time)*1.7):1);
  if(opened&&time>16.1&&time<19&&advance===0)time=15.6;
  if(!opened&&advance>0&&time>16.1)time=16.1;
  if(!opened&&time>=19&&advance===0)time=0;
  advance=clamp(advance+dt*(opened&&time>=9.8?.62:-1.7));
 }
 prev=now;render(time);extend();
 if(playing&&visible)id=requestAnimationFrame(tick);
}
function run(on){
 cancelAnimationFrame(id);playing=on;play.textContent=on?'Ⅱ':'▶';play.setAttribute('aria-label',on?(document.documentElement.lang==='en'?"Pause":'Pausar'):(document.documentElement.lang==='en'?"Play":'Reproducir'));prev=performance.now();tick(prev)
}
play.onclick=()=>run(!playing);

scene.hidden=false;
reduced.onchange=()=>{time=15.5;run(false)};
document.fonts.load('600 39px Instrument').then(()=>render(time));run(playing);
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;run(playing);
}).observe(document.querySelector('.h27-hero'));

})();
