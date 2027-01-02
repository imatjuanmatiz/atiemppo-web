(()=>{
const fig=document.querySelector('.memoria'),canvas=fig.querySelector('canvas'),c=canvas.getContext('2d'),play=fig.querySelector('.mplay'),tabs=[...fig.querySelectorAll('.m-stage button')],caption=fig.querySelector('.m-story'),en=document.documentElement.lang.startsWith('en'),compact=fig.classList.contains('compact'),pref=matchMedia('(prefers-reduced-motion: reduce)');
const story=compact?(en?['We gather studies and transport records','Each figure keeps its source and date','We connect related indicators','We check whether the figures are comparable','New evidence updates the network']:['Reunimos estudios y registros de transporte','Cada cifra conserva su fuente y su fecha','Conectamos indicadores relacionados','Verificamos si las cifras son comparables','La red incorpora cada nuevo hallazgo']):[
'Reunimos los registros de llegada y descargue de la bodega y la ficha técnica del indicador nacional.',
'Cada fuente conserva su fecha, su responsable y los permisos para consultarla.',
'Los agentes conectan la hora de llegada y el inicio del descargue con la definición de espera.',
'Si el indicador incluye el tiempo de descargue y la bodega lo excluye, las cifras miden cosas distintas.',
'Para comparar, usemos el mismo intervalo y periodo. Guardamos el criterio y sus fuentes para la próxima consulta.'];
const {sin,cos,hypot,PI,floor,sqrt,exp}=Math,T=PI*2,B='#204ee2',G='#087469',K='#0b2147',A='#eb7229',clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,q)=>a+(b-a)*q,between=(a,b,q)=>[mix(a[0],b[0],q),mix(a[1],b[1],q)];
function point(p,r,col,a=1){c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.arc(p[0],p[1],r,0,T);c.fill()}
function line(a,b,w,col,alpha){c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
function light(p,r,col){point(p,r*3.9,col,.09);point(p,r*2,col,.18);point(p,r+1,'white');point(p,r,col)}
function label(s,x,y,n,col){c.globalAlpha=1;c.fillStyle=col;c.font='600 '+n+'px "Instrument Sans", Arial';c.textAlign='center';c.fillText(s,x,y)}
const base=[],links=[],N=330;
for(let i=0;i<N;i++){
 const y=(i+.5)/N*2-1,r=sqrt(1-y*y),a=i*2.399963;
 base.push([r*cos(a),y,r*sin(a)]);
 for(const j of [3,5,8,13,21,34])if(i>=j&&hypot(...base[i].map((v,k)=>v-base[i-j][k]))<.247)links.push([i-j,i])
}
let w,h,R,y0,t=0,last,id,view=false,running=!pref.matches,stage=-1;
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
 const d=Math.min(2,devicePixelRatio);canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0);c.lineCap='round';
 R=Math.min(h*.351,w*.211);y0=h*.446;paint()
}
function trail(path,u,col,power,scale){
 const n=path.length-1;
 for(let i=0;i<n;i++){
 const q=clamp(u*n-i),v=exp(-(((i/n-u)*6)**2));
 line(path[i],path[i+1],.7+v,col,.16+power*v*.65);
 if(i%2===0)point(path[i],scale*(1.1+v),col,.42+.5*v);
 if(q>0&&q<1)light(between(path[i],path[i+1],q),scale*(1.7+power*1.5),col)
 }
}
function paint(){
 const k=floor(t/5);
 if(k!==stage){stage=k;caption.textContent=story[k];tabs.forEach((b,i)=>b.setAttribute('aria-current',i===k?'true':'false'))}
 c.clearRect(0,0,w,h);
 const a=t*T/25,scale=Math.min(1.25,Math.max(.68,R/124)),x0=w/2,mob=w<520;
 const pts=base.map(([x,y,z],i)=>{
  const f=a+.15*sin(y*3+a*2),s=sin(f),b=cos(f),depth=x*s+z*b,stretch=1+.045*sin(a*4+i*.19);
  return [x0+R*(x*b-z*s)*stretch,y0+R*(y*.95+.16*depth)*stretch,depth]
 });
 // Source streams meet the moving surface of the network at the nearest node.
 for(let side of [-1,1])for(let row=-1;row<=1;row++){
  const x=x0+side*w*.386,y=y0+row*R*.87;
  const aim=[x0+side*R*.91,y0+row*R*.38];
  let best=0,dist=Infinity;
  pts.forEach((p,i)=>{const d=hypot(p[0]-aim[0],p[1]-aim[1]);if(d<dist){best=i;dist=d}});
  const s=Math.min(R*.22,w*.046),flow=side===1?G:B;
  for(let j=-2;j<=2;j++){
   const path=[];
   for(let i=0;i<=20;i++){
    const u=i/20,v=u*u*(3-2*u),p=between([x-side*s*1.12,y+j*s*.23],pts[best],u);
    p[1]=mix(y+j*s*.21,pts[best][1],v)+sin(PI*u)*R*(.058*j+.083*sin(5*u+a*3+row));path.push(p)
   }
   const back=(side>0)!==(k===3);
   if(back)path.reverse();
   trail(path,(t*.32+row*.24+j*.15+3)%1,flow,side<0?(k<3?1:.4):(k>=2?1:.3),scale)
  }
  c.save();c.translate(x,y);c.scale(s/25,s/25);
  if(side<0){
   for(let l=0;l<9;l++)for(let j=0;j<10;j++){
    const visible=row<0?j<([7,0,10,9,6,0,10,9,5][l]):row===0?(j%3!==2&&l%3!==2):j%2===0&&l>=[5,2,4,0,3][j/2];
    if(visible)point([-20+j*4.6,-18+l*4.4],1.82,B,.7+.28*cos(a*4+l*.58))
   }
  }else{
   for(let i=0;i<36;i++){const angle=T*i/36;point([20*cos(angle),20*sin(angle)],1.43,G,.56+.43*sin(angle-a*6))}
   const f=clamp((t-12-row*1.2)/2)*(1-clamp((t-24)/1));
   light([0,0],4+1.2*sin(a*9+row),G);
   if(f>.1){point([0,0],13,'white',f);line([-9,0],[-2,7],3,G,f);line([-2,7],[10,-7],3,G,f)}
  }
  c.restore();
 }
 // Pulses run on the actual links, with an outward wave and a return to the evidence.
 const strength=pts.map(([x,y,z],i)=>Math.max(0,cos((x-x0)/R*3.5+1.5*y/R-a*7+z))**6);
 for(const [i,j] of links){
  const u=pts[i],v=pts[j],depth=(u[2]+v[2]+2)*.25,heat=(strength[i]+strength[j])*.5,col=heat>.55?G:B;
  line(u,v,scale*(.52+heat*1.4),col,.07+.27*depth+heat*.52);
  if(heat>.57)point(between(u,v,(t*.88+i*.618)%1),scale*1.85,G,.95)
 }
 pts.forEach((p,i)=>{
  const z=(p[2]+1)/2,v=strength[i];point(p,scale*(1.05+z*1.35+v*1.65),v>.53?G:B,.32+.67*z);
  if(i%43===1)light(p,scale*(2.6+v*2),G)
 });
 for(let j=0;j<3;j++){
  const path=[],angle=(j-1)*.58+.14*sin(a*2);
  for(let i=0;i<=110;i++){
   const u=T*i/110,x=1.24*R*cos(u),y=.41*R*sin(u);
   path.push([x0+x*cos(angle)-y*sin(angle),y0+x*sin(angle)+y*cos(angle)])
  }
  trail(path,(t*.16+j*.33)%1,j===1?G:B,1,scale)
 }
 light([x0,y0],scale*(5+1.4*cos(a*10)),A);
 const size=Math.max(11,Math.min(18,w*.032)),labels=en?['Sources','Knowledge','Agents']:['Fuentes','Conocimiento','Agentes'];
 labels.forEach((s,i)=>label(s,w*(.114+.386*i),h*.949,size,i===2?G:K));
 c.globalAlpha=1
}
function tick(now){t=(t+Math.min(.1,(now-last)/1000))%25;last=now;paint();id=requestAnimationFrame(tick)}
function sync(){cancelAnimationFrame(id);play.textContent=running?'Ⅱ':'▶';play.setAttribute('aria-label',running?(en?'Pause':'Pausar'):(en?'Play':'Reproducir'));paint();if(running&&view&&!document.hidden){last=performance.now();id=requestAnimationFrame(tick)}}
play.onclick=()=>{running=!running;sync()};tabs.forEach((b,i)=>b.onclick=()=>{t=i*5;sync()});
pref.onchange=()=>{running=!pref.matches;sync()};document.addEventListener('visibilitychange',sync);new ResizeObserver(resize).observe(canvas);
if(!compact){
 const controls=fig.querySelector('figcaption');
 const check=()=>{const b=controls.getBoundingClientRect();document.body.classList.toggle('m-reading',b.top<innerHeight&&b.bottom>innerHeight-105)};
 addEventListener('scroll',check,{passive:true});addEventListener('resize',check);new ResizeObserver(check).observe(fig);check()
}
new IntersectionObserver(([e])=>{view=e.isIntersecting;sync()}).observe(fig);document.fonts.ready.then(resize);resize();sync()
})();
