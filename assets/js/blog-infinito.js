(()=>{
const canvas=document.querySelector('.blog-loop canvas'),c=canvas.getContext('2d'),btn=document.querySelector('.blog-loop button'),pref=matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI,hypot,exp}=Math,T=PI*2,blue='#204ee2',green='#087469',navy='#102b72',light='#92b9fc';
c.setTransform(2,0,0,2,1100,480);c.lineCap='round';
const mix=(a,b,u)=>a+(b-a)*u,lerp=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
function dot(p,r,col,alpha=1){c.globalAlpha=alpha;c.fillStyle=col;c.beginPath();c.arc(...p,r,0,T);c.fill()}
function edge(a,b,width,col,alpha=1){c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
function spark(p,r,col){dot(p,4*r,col,.09);dot(p,2*r,col,.18);dot(p,r,col);dot(p,r*.44,'white')}
function path(u,offset=0){
 const a=T*u,dx=488*cos(a),dy=352*cos(2*a),len=hypot(dx,dy);
 return [488*sin(a)-offset*dy/len,176*sin(2*a)+offset*dx/len]
}
let seed=52;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const nodes=[],links=[];
for(let j=0;j<10;j++)for(let k=0;k<8;k++){
 const x=(j-4.5)*31+(rand()-.5)*23,y=(k-3.5)*30+(rand()-.5)*20;
 if((x/152)**2+(y/129)**2>1)continue;
 nodes.push([x-296,y])
}
for(const u of [.541,.594,.654,.75,.83,.9,.96])nodes.push(path(u));
for(let i=0;i<nodes.length;i++){
 const [x,y]=nodes[i];
 nodes.map(([a,b],j)=>[j,hypot(a-x,b-y)]).sort((a,b)=>a[1]-b[1]).slice(1,5).forEach(([j,d],k)=>{
 if((i<j||k===0)&&d<105)links.push([i,j])
 })
}
const heights=[.32,.48,.68,.44,.59,.83,.66,.94,.52];
let visible=false,time=.55,playing=!pref.matches,id,last;
function draw(){
 c.clearRect(-550,-240,1100,480);
 const t=time,phase=t/10;
 // Multiple strands share the same figure-eight centerline.
 for(let l=-4;l<=4;l++){
  let prev;
  for(let j=0;j<=430;j++){
   const u=j/430,a=u*T,spread=4.1+1.9*sin(6*a-t*1.6)+1.6*cos(4*a+t);
   const p=path(u,l*spread+3*sin(8*a-t)*sin(l));
   if(prev)edge(prev,p,l===0?1.9:.72,blue,l===0?.83:.19);
   if(j%2===0)dot(p,l===0?1.9:1.18,blue,.7-.1*Math.abs(l));
   prev=p
  }
 }
 const age=(phase*4)%1;
 const delay=nodes.map(([x,y])=>hypot(x+488,y)/520);
 for(const [i,j] of links){
  const a=nodes[i],b=nodes[j],d=(delay[i]+delay[j])/2,heat=exp(-(((age-d)/.145)**2));
  edge(a,b,1+heat*1.1,heat>.43?green:blue,.22+.72*heat);
  const q=(age-delay[i])/(delay[j]-delay[i]);
  if(q>=0&&q<=1)dot(lerp(a,b,q),2.6,green)
 }
 nodes.forEach((p,i)=>{
  const h=exp(-(((age-delay[i])/.1)**2));
  if(h>.25)dot(p,11*h,green,.15);
  dot(p,(i%7?2.7:4.6)+h*2,h>.33?green:blue,.88)
 });
 // Dot columns flatten onto the very same polyline, leaving the tips attached.
 const morph=.5-.5*cos(T*t/5),q=morph*morph*(3-2*morph);
 const tips=heights.map((v,i)=>[154+i*34,94-v*202+sin(t*2.513+i*1.6)*11]);
 const series=[path(.035),...tips,path(.25)];
 for(let i=1;i<series.length;i++){
  const a=series[i-1],b=series[i];
  edge(a,b,1.3+q*1.8,blue,.24+.7*q);
  const f=(age*11-i+1);
  if(f>=0&&f<=1){edge(a,lerp(a,b,f),3,green);spark(lerp(a,b,f),4,green)}
 }
 tips.forEach((p,i)=>{
  const x=p[0],end=series[i+2],base=[x,94],u=Math.asin(x/488)/T;
  edge(base,path(u),1,blue,.25*(1-q));
  for(let j=0;j<16;j++)for(let k=-2;k<=2;k++){
   const f=j/16,b=lerp(p,end,f);
   dot([mix(x+k*4.4,b[0],q),mix(mix(p[1],94,f),b[1]+k*2.5,q)],1.65,i===Math.floor(age*11)-1?green:blue,.94-.32*f)
  }
  dot(p,5.4,'white');dot(p,3.7,blue)
 });
 for(let i=0;i<4;i++){
  const u=phase+i*.25,col=i%2?blue:green;
  for(let j=28;j>0;j--){
   const a=u-j*.00155,b=a+.00155;
   edge(path(a),path(b),5-j*.13,col,1-j/29);
   if(j%2===0)for(const sign of [-1,1])dot(path(a,sign*(5+j*.29)),2,col,1-j/29)
  }
  spark(path(u),5.8,col)
 }
 const beat=exp(-((Math.sin(phase*4*PI)*4)**2));
 dot([0,0],14+beat*20,blue,.12);dot([0,0],10,'white');spark([0,0],6+beat*2,navy);
 c.globalAlpha=1
}
function tick(now){time=(time+Math.max(0,Math.min(.08,(now-last)/1000)))%10;last=now;draw();id=requestAnimationFrame(tick)}
function sync(){cancelAnimationFrame(id);btn.textContent=playing?'Ⅱ':'▶';btn.setAttribute('aria-label',document.documentElement.lang==='en'?(playing?'Pause animation':'Play animation'):(playing?'Pausar animación':'Reproducir animación'));draw();if(playing&&visible&&!document.hidden){last=performance.now();id=requestAnimationFrame(tick)}}
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas);btn.onclick=()=>{playing=!playing;sync()};pref.onchange=()=>{playing=!pref.matches;sync()};document.addEventListener('visibilitychange',sync);sync()
})();
