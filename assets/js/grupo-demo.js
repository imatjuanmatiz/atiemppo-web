(()=>{
 const box=document.querySelector('.demo-grupo'),q=s=>box.querySelector(s);
 const [toggle,replay]=box.querySelectorAll('button'),svg=q('.g-svg'),hub=q('.g-hub');
 const agents=[...box.querySelectorAll('.g-list>div')],motion=matchMedia('(prefers-reduced-motion: reduce)');
 let t=motion.matches?20:0,playing=!motion.matches,visible=false,paths=[],last,frame;
 const clamp=x=>Math.max(0,Math.min(1,x));
 function el(tag,attrs){const n=document.createElementNS(svg.namespaceURI,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);svg.append(n);return n}
 function layout(){
  svg.replaceChildren();const r=svg.getBoundingClientRect(),vertical=matchMedia('(max-width:900px)').matches;
  function center(n){const b=n.getBoundingClientRect();return [b.left-r.left+b.width/2,b.top-r.top+b.height/2]}
  const [x,y]=center(hub);
  const lines=[vertical?[[x,0],[x,y]]:[[0,y],[x,y]],...agents.map(a=>{
   const [u,v]=center(a);
   return vertical?[[x,y],[x,y+39],[(x+u)/2,y+50],[u,y+60],[u,v]]:[[x,y],[x+(u-x)*.25,y], [x+(u-x)*.37,y+(v-y)*.5],[x+(u-x)*.48,v],[u,v]];
  })];
  paths=lines.map(points=>{
   const d='M'+points.join('L');
   el('path',{d,stroke:'#b6cdf3',fill:'none','stroke-width':1.5});
   const trail=el('path',{d,fill:'none','stroke-width':2.6,'stroke-linejoin':'round'});
   const length=trail.getTotalLength();
   for(let i=0;i<length;i+=5){
    const p=trail.getPointAtLength(i);
    el('circle',{cx:p.x+6*Math.sin(i*7),cy:p.y+6*Math.cos(i*9),r:.85,fill:'#84a6eb'});
   }
   for(const [cx,cy] of points.slice(1,-1))el('circle',{cx,cy,r:3,fill:'#204ee2'});
   return {trail,length,head:el('circle',{r:5}),halo:el('circle',{r:11,opacity:.18})};
  });draw();
 }
 function send({trail,length,head,halo},out,back,duration){
  const returning=t>=back,u=clamp((t-(returning?back:out))/duration),color=returning?'#087469':'#204ee2';
  trail.setAttribute('stroke',color);trail.setAttribute('stroke-dasharray',length);
  trail.setAttribute('stroke-dashoffset',(returning?-1:1)*length*(1-u));
  const p=trail.getPointAtLength(length*(returning?1-u:u));
  for(const n of [head,halo]){n.setAttribute('cx',p.x);n.setAttribute('cy',p.y);n.setAttribute('fill',color);n.style.visibility=u>0&&u<1?'visible':'hidden'}
 }
 function reveal(n,start){const u=clamp((t-start)/.42);n.style.opacity=u;n.style.transform='translateY('+(1-u)*7+'px)'}
 function draw(){
  reveal(q('.g-ask'),0);reveal(q('.g-data'),2.3);reveal(q('.g-answer'),15);
  q('.g-typing').style.display=t>=13.5&&t<15?'block':'none';
  if(paths.length){
   send(paths[0],3.6,12.45,1.05);
   agents.forEach((a,i)=>{
    send(paths[i+1],[4.7,5.5,8][i],[7.4,10.1,11.05][i],1.32);
    reveal(a.querySelector('span'),[6.02,6.82,9.32][i]);reveal(a.querySelector('strong'),[7,9.4,10.6][i]);
    a.classList.toggle('recibido',t>=[6.02,6.82,9.32][i]);
   });
  }
  const label=t<3.6?(document.documentElement.lang==='en'?"The team asks a question":'El equipo plantea una pregunta'):t<4.7?(document.documentElement.lang==='en'?"Bruno checks the trip details":'Bruno revisa los datos de la operación'):t<9?(document.documentElement.lang==='en'?"Bruno asks three specialists":'Bruno consulta a los tres especialistas'):t<12.45?(document.documentElement.lang==='en'?"Specialists reply to Bruno":'Los especialistas responden a Bruno'):t<15?(document.documentElement.lang==='en'?"Bruno combines the findings":'Bruno reúne los resultados'): (document.documentElement.lang==='en'?"Bruno shares costs and road updates":'Bruno devuelve al grupo el costo y la novedad');
  if(q('.g-pie span').textContent!==label)q('.g-pie span').textContent=label;
  q('.g-bar').style.setProperty('--avance',100*t/29+'%');
 }
 function tick(now){t=Math.min(29,t+Math.max(0,Math.min(.15,(now-last)/1000)));last=now;draw();if(t===29){playing=false;sync()}else frame=requestAnimationFrame(tick)}
 function sync(){cancelAnimationFrame(frame);toggle.textContent=playing?'Ⅱ':'▶';toggle.setAttribute('aria-label',playing?(document.documentElement.lang==='en'?"Pause conversation":'Pausar conversación'):(document.documentElement.lang==='en'?"Play conversation":'Reproducir conversación'));draw();if(visible&&playing){last=performance.now();frame=requestAnimationFrame(tick)}}
 toggle.onclick=()=>{if(t===29)t=0;playing=!playing;sync()};replay.onclick=()=>{t=0;playing=true;sync()};
 motion.onchange=()=>{t=20;playing=false;sync()};
 new ResizeObserver(layout).observe(svg);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;document.body.classList.toggle('viendo-chat',visible);sync()},{threshold:.27}).observe(box);
 document.fonts.ready.then(layout);sync();
})();
