
(()=>{
const scene=document.querySelector('.at-red');
if(!scene)return;
let visible=false;

const canvas=scene.querySelector('canvas'), c=canvas.getContext('2d');
if(!c)return;
c.scale(1.6,1.6);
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
const hubs=[[842,304,'Pendiente'],[722,129,'Carga'],[610,340,'Velocidad'],[413,222,'Tiempo'],[324,427,'Combustible'],[126,321,'Costo']];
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
 const fade=1-smooth((t-16.1)/1.4);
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
function render(t){
 c.fillStyle='#fff';c.fillRect(0,0,1000,563);
 const m=smooth((t-5.6)/4.2)*(1-smooth((t-16.1)/2.9));
 const intro=smooth(t/1.45), graph=smooth((m-.64)/.36);
 c.globalAlpha=1-smooth(m*2);
 const glow=c.createRadialGradient(816,119,15,816,119,107);
 glow.addColorStop(0,'#ffb97166');glow.addColorStop(1,'#ffda9400');circle(816,119,107,glow);
 const sun=c.createLinearGradient(0,93,0,145);sun.addColorStop(0,'#ed6937');sun.addColorStop(1,'#ffb35d');circle(816,119,25,sun);
 c.globalAlpha=1;
 for(const p of particles){
  const q=smooth((m-p.lag)/.57), wave=4*q*(1-q), scatter=wave+(1-intro)*(1-smooth(t*2));
  const x=p.x+(p.tx-p.x)*q+scatter*(p.dx+32*sin(t+p.y*.03));
  const y=p.y+(p.ty-p.y)*q+scatter*(p.dy+23*cos(p.x*.04+t));
  const opacity=.07+.3*p.v;
  c.globalAlpha=(.82+ .15*sin(p.x+p.y+t))*(1-q)+q*opacity;
  c.drawImage(atlas,p.ch,(q>.62?4:p.k)*24,20,20,x,y,8,8);
 }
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
 label('Cruzar la cordillera',54,76,39);label('cambia el costo del viaje.',54,122,39,blue);
 c.globalAlpha=graph;
 label('Conectamos los datos',54,76,39);
 label('para entender el costo.',54,122,39,blue);
 c.globalAlpha=1;
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let time=reduced.matches?15.5:0,playing=!reduced.matches,prev=performance.now(),id;
function tick(now){
 if(playing&&!document.hidden)time=(time+Math.min(.1,(now-prev)/1000))%19;
 prev=now;render(time);
 if(playing&&visible)id=requestAnimationFrame(tick);
}
function run(on){
 cancelAnimationFrame(id);playing=on;play.textContent=on?'Ⅱ':'▶';play.setAttribute('aria-label',on?'Pausar':'Reproducir');prev=performance.now();tick(prev)
}
play.onclick=()=>run(!playing);

scene.hidden=false;
reduced.onchange=()=>{time=15.5;run(false)};
document.fonts.load('600 39px Instrument').then(()=>render(time));run(playing);
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;run(playing);
}).observe(scene);

})();
