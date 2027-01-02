(() => {
for(const fig of document.querySelectorAll('.escena-at')){
 const base=fig.dataset.escena==='base', canvas=fig.querySelector('canvas'),ctx=canvas.getContext('2d'),btn=fig.querySelector('button'),caption=fig.querySelector('figcaption span');
 const blue='#204ee2',ink='#0b1526',warm='#ea7337',tau=Math.PI*2;
 const {sin,cos,floor,abs}=Math;
 let seed=731;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const mask=document.createElement('canvas');mask.width=800;mask.height=480;
 const m=mask.getContext('2d');m.lineCap='round';m.lineJoin='round';
 function path(d,w=3,fill=false){
  const p=new Path2D(d);m.lineWidth=w;fill?m.fill(p):m.stroke(p);
 }
 function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 function sample(draw){
  m.clearRect(0,0,800,480);draw();
  const data=m.getImageData(0,0,800,480).data,pts=[];
  for(let y=0;y<480;y+=2)for(let x=0;x<800;x+=2){
   if(data[4*(800*y+x)+3]>50)pts.push([x,y]);
  }
  return pts;
 }
 function book(){
  for(const sign of [-1,1]){
   m.save();m.translate(400,0);m.scale(sign,1);
   for(let i=0;i<5;i++)path('M0 385 Q86 '+(324+i*6)+' '+(213+i*5)+' '+(360+i*6)+' L'+(213+i*5)+' '+(110+i*6),4);
   path('M0 385 L0 125 Q91 58 213 110 L213 360',6);
   for(let i=0;i<16;i++){
    m.lineWidth=i===0?10:3;m.beginPath();m.moveTo(22,140+i*13);m.quadraticCurveTo(95,101+i*13,i%4===3?142:187,128+i*13);m.stroke();
   }
   m.restore();
  }
 }
 function brain(){
  for(const sign of [-1,1]){
   m.save();m.translate(400,0);m.scale(sign,1);
   const outline=new Path2D('M9 86 C10 26 103 30 113 70 Q163 63 179 117 Q224 135 218 177 Q259 213 232 258 Q251 309 204 335 Q197 382 145 376 Q104 434 49 410 Q5 404 9 349Z');
   m.lineWidth=5;m.stroke(outline);m.clip(outline);
   for(let y=38;y<440;y+=4)for(let x=9;x<253;x+=4){
    const f=sin(x*.058+sin(y*.065)*1.5)+cos(y*.052+sin(x*.06)*1.6);
    if(abs(f)>.42&&rnd()<.7)m.fillRect(x,y,3,3);
   }
   m.restore();
  }
 }
 function sources(){
  path('M76 145H187L222 180V331H76Z M187 145V180H222',6);
  for(let i=0;i<7;i++)m.fillRect(96,198+i*16,i%3===2?68:101,5);
  [65,111,86,161].forEach((h,i)=>m.fillRect(316+i*46,329-h,31,h));
  for(const [x,y] of [[585,193],[662,142],[730,226],[645,275],[568,318],[715,337]]){
   dot(m,x,y,14,ink);
  }
  path('M585 193L662 142L730 226L645 275L585 193L568 318L645 275L715 337L730 226 M662 142L645 275',5);
 }
 const branches=[[[90,238],[208,238],[330,130],[490,95],[692,95]],[[90,238],[208,238],[353,246],[512,222],[692,222]],[[90,238],[208,238],[343,337],[527,371],[692,371]]];
 function options(){
  for(const route of branches){
   path('M'+route.join('L'),7);
   for(const [x,y] of route)dot(m,x,y,13,ink);
  }
 }
 const stages=base?[sample(book),sample(sources),sample(brain)]:[sample(()=>{m.textAlign='center';m.font='bold 500px Arial';m.fillText('?',400,410)}),sample(sources),sample(options)];
 const captions=base?[(document.documentElement.lang==='en'?"We gather research and documents":'Reunimos documentos y estudios'),(document.documentElement.lang==='en'?"We compare data across sources":'Contrastamos las fuentes y los datos'),(document.documentElement.lang==='en'?"We connect findings and keep them current":'Conectamos y actualizamos el conocimiento')]:[(document.documentElement.lang==='en'?"We start with your question":'Partimos de tu pregunta'),(document.documentElement.lang==='en'?"We combine data, research and experience":'Cruzamos fuentes, datos y experiencia'),(document.documentElement.lang==='en'?"Example · Comparing three options":'Ejemplo · Comparamos tres alternativas')];
 const dust=Array.from({length:4100},()=>({at:stages.map(a=>a[floor(rnd()*a.length)]),dx:rnd()*230-115,dy:rnd()*240-120,lag:rnd()*.36,phase:rnd()*tau,glyph:floor(rnd()*12)}));
 const atlas=document.createElement('canvas');atlas.width=192;atlas.height=48;
 const g=atlas.getContext('2d');g.font='bold 10px monospace';
 [blue,ink,'#537aa7'].forEach((color,i)=>{g.fillStyle=color;[...'01+*=/:x.87-'].forEach((v,j)=>g.fillText(v,16*j+4,16*i+11))});
 const cloud=[];
 for(let i=0;i<110;i++){
  const a=rnd()*tau,r=Math.sqrt(rnd());cloud.push([400+211*r*cos(a),227+175*r*sin(a)]);
 }
 function beam(a,b,u,highlight){
  ctx.lineWidth=highlight?3:1.25;ctx.strokeStyle=highlight?blue:'#7594d4';ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
  if(u<0||u>1)return;
  const x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;
  dot(ctx,x,y,11,'#204ee22c');dot(ctx,x,y,4,blue);
 }
 ctx.scale(1.5,1.5);
 function paint(t){
  const k=floor(t/5)%3,next=(k+1)%3,f=t%5,step=ease((f-2.7)/2.3);
  const text=captions[step<.5?k:next];if(caption.textContent!==text)caption.textContent=text;
  ctx.clearRect(0,0,800,480);
  for(const p of dust){
   const u=ease((step-p.lag)/.64),v=4*u*(1-u);
   const [x,y]=p.at[k], [a,b]=p.at[next];
   const X=x+(a-x)*u+p.dx*v+2*cos(t+p.phase),Y=y+(b-y)*u+p.dy*v+2*sin(t+p.phase);
   ctx.globalAlpha=.72-.36*v+.15*sin(p.phase+t);
   ctx.drawImage(atlas,p.glyph*16,(p.glyph%3)*16,16,16,X-6,Y-6,12,12);
  }
  ctx.globalAlpha=1-step;
  if(k===0){
   const x=base?400:402,y=base?124:375;
   dot(ctx,x,y,28+6*sin(t*4),'#ed81322b');dot(ctx,x,y,base?10:21,warm);
  }else if(k===1){
   ctx.fillStyle=ink;ctx.font='600 24px "Instrument Sans",Arial';ctx.textAlign='center';
   [(document.documentElement.lang==='en'?"Sources":'Fuentes'),(document.documentElement.lang==='en'?"Data":'Datos'),(document.documentElement.lang==='en'?"Connections":'Relaciones')].forEach((v,i)=>ctx.fillText(v,[149,400,650][i],393));
   beam([232,243],[303,243],f%1,true);beam([499,243],[562,243],f%1,true);
  }else if(base){
   cloud.forEach((a,i)=>{
    for(let j=0;j<i;j++){
     const b=cloud[j];if(Math.hypot(a[0]-b[0],a[1]-b[1])<48)beam(a,b,(f*1.3+i*.19)%3,false);
    }
    dot(ctx,...a,3,blue);
   });
   dot(ctx,400,230,12,warm);
  }else{
   branches.forEach((line,i)=>{
    const hit=i===1;
    for(let j=1;j<line.length;j++)beam(line[j-1],line[j],f*2-j+1,hit);
    const [x,y]=line[4];
    dot(ctx,x,y,19,'white');dot(ctx,x,y,hit&&f>1.98?14:9,hit&&f>1.98?warm:blue);
   });
   ctx.font='600 24px "Instrument Sans",Arial';ctx.textAlign='center';ctx.fillStyle=ink;
   [(document.documentElement.lang==='en'?"Current network":'Red actual'),(document.documentElement.lang==='en'?"New warehouse":'Nueva bodega'),(document.documentElement.lang==='en'?"Local operator":'Operador local')].forEach((v,i)=>ctx.fillText(v,598,[68,195,344][i]));
  }
  ctx.globalAlpha=1;
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let time=reduced.matches?12.45:0,running=!reduced.matches,visible=false,last,frame;
 function tick(now){time=(time+Math.max(0,Math.min(.1,(now-last)/1000)))%15;last=now;paint(time);frame=requestAnimationFrame(tick)}
 function sync(){cancelAnimationFrame(frame);paint(time);btn.textContent=running?'Ⅱ':'▶';btn.setAttribute('aria-label',running?(document.documentElement.lang==='en'?"Pause animation":'Pausar animación'):(document.documentElement.lang==='en'?"Play animation":'Reproducir animación'));if(visible&&running){last=performance.now();frame=requestAnimationFrame(tick)}}
 btn.onclick=()=>{running=!running;sync()};
 reduced.onchange=()=>{running=false;time=12.45;sync()};
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.15}).observe(fig);sync();
}
})();
