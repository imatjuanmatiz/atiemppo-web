(()=>{
const fig=document.querySelector('.cr'),canvas=fig.querySelector('canvas'),c=canvas.getContext('2d'),buttons=[...fig.querySelectorAll('nav button')],play=fig.querySelector('.play'),out=fig.querySelector('output'),es=document.documentElement.lang==='es',pref=matchMedia('(prefers-reduced-motion: reduce)');
const copy=es?[
['Demanda','¿Dónde?','Servicio','¿A qué clientes queremos llegar y en cuánto tiempo?'],
['Pedidos','Tarifas','Entregas','Los agentes organizan pedidos, tarifas y tiempos de entrega en paralelo.'],
['Red actual','Nueva bodega','Operador local','Comparamos las tres alternativas con los mismos pedidos y plazos.'],
['Costo','Capacidad','Tiempo','Probamos qué cambia si crece la demanda o se alargan las esperas.'],
['Comercial','Logística','Finanzas','Compartimos los hallazgos y ajustamos los supuestos con cada área.'],
['Origen','Punto de apoyo','Clientes','Diseñamos juntos una prueba piloto y definimos cómo medir sus resultados.']
]:[
['Demand','Where?','Service','Which customers do we want to reach and how quickly?'],
['Orders','Rates','Deliveries','Agents organize orders, rates and delivery times in parallel.'],
['Current network','New warehouse','Local operator','We compare all three options using the same orders and deadlines.'],
['Cost','Capacity','Time','We test how higher demand or longer waits affect the decision.'],
['Sales','Logistics','Finance','We share our findings and refine the assumptions with each team.'],
['Origin','Local hub','Customers','Together we design a pilot and decide how to measure its results.']];
const {sin,cos,PI,floor}=Math,tau=2*PI,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(x,y,q)=>x+(y-x)*q;
const blue='#204ee2',green='#087469',ink='#0b2346';
let w,h,R,time=0,active=-1,playing=!pref.matches,visible=false,last,id;
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function line(a,b,color,weight){c.strokeStyle=color;c.lineWidth=weight;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
const shapes=[];
for(let g=0;g<3;g++)for(let j=0;j<36;j++)for(let k=0;k<10;k++){
 const u=j/35,v=k/9,a=tau*u,b=v-.5,l=k%3,d=.42+.57*v;
 const orbit=[d*cos(a+.3*v),d*sin(a+.3*v)];
 const paper=[-.78+u*(k===0?1.1:1.5-.35*(k%3===0)),k*.19-.88];
 const table=[-.78+floor(j/6)*.3+j%6*.033,k*.18-.8];
 const bars=[-.86+floor(j/6)*.31+j%6*.034,.84-v*(.5+.18*floor(j/6)+.28*sin(j-j%6))];
 const curve=[1.9*u-.95,.48*sin(u*6+l*.74+g*1.4)+.34*l-.35+floor(k/3)*.022];
 const hub=[(.68+.23*sin(3*a+g)+.08*b)*cos(a+v*.7),(.68+.23*sin(3*a+g)+.08*b)*sin(a+v*.7)];
 const route=[u*1.8-.9,(l-1)*.77*(g===0?1-u:g===1?Math.abs(2*u-1):u)+b*.085+.13*sin(6*u)];
 const qmark=u<.74?[.54*cos(3.3+u*6.4)*(1+.36*b),-.38+.5*sin(3.3+u*6.4)*(1+.36*b)]:u<.91?[.22*b,.09+(u-.74)*2.1]:[.15*v*cos(a*12),.8+.15*v*sin(a*12)];
 shapes.push({g,u,v,poses:[g===1?qmark:orbit,[paper,table,bars][g],curve,[bars,curve,orbit][g],hub,route]})
}
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;
 const ratio=Math.min(devicePixelRatio,2);canvas.width=w*ratio;canvas.height=h*ratio;c.setTransform(ratio,0,0,ratio,0,0);
 R=Math.min(h*.335,w*.118);draw()
}
function draw(){
 const step=floor(time/4),next=(step+1)%6,t=time%4,phase=t<3.5?step:next;
 if(active!==phase){active=phase;buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i===phase)));out.textContent=copy[phase][3]}
 c.clearRect(0,0,w,h);
 const y=h*.445,center=g=>w*(.16+.34*g),r=w<550?.91:1.45;
 // Each agent follows a row of connected vertices. The pulse fans out through adjacent rows.
 const grid=[],n=Math.max(27,Math.round(w/17)),rows=w<550?6:9;
 for(let j=0;j<=n;j++){
  const u=j/n,x=w*(.01+.98*u),gap=Math.min(...[0,1,2].map(g=>Math.abs(x-center(g))))/R;
  const alpha=.13+.87*ease((gap-.65)/.75);
  grid[j]=[];
  for(let i=0;i<rows;i++){
   const v=i/(rows-1)-.5,p=[x+sin(i*17+j*9)*w/n*.26,y+h*(v*(.38+.15*cos(u*17+time))+.083*sin(13*u+time+i*.26)+.024*cos(i*39+j*17))];
   grid[j].push(p);
   const heat=Math.exp(-((sin(PI*(u*1.43-time*.41+v*.3))/.37)**2));
   c.globalAlpha=alpha*(.19+heat*.52);
   if(j)line(grid[j-1][i],p,blue,1);
   if(i)line(grid[j][i-1],p,blue,.75);
   if(i&&j&&(i+j)%2)line(grid[j-1][i-1],p,blue,.8);
   c.globalAlpha=alpha*(.55+heat*.45);dot(...p,r*(1+heat),blue)
  }
 }
 for(const {g,u,v,poses} of shapes){
  const q=ease((t-2.67-g*.1-v*.12)/1.01),a=poses[step],b=poses[next];
  const x=center(g)+R*mix(a[0],b[0],q),py=y+R*(mix(a[1],b[1],q)+.22*sin(PI*q)*sin(u*8+v*2));
  const light=.5+.5*cos(7*u+g-time*3);
  c.globalAlpha=.49+.49*light;
  dot(x,py,r*(.84+.28*light),step===2&&floor(v*9+.1)%3===1?ink:blue)
 }
 c.globalAlpha=1;
 for(let i=0;i<5;i++){
  const row=Math.round((rows-1)*(i+1)/6),z=((time*(.14+i*.016)+i*.23)%1)*n;
  const jd=floor(z),f=z-jd,at=j=>grid[i%2?n-j:j][row],a=at(jd),b=at(jd+1);
  const p=[mix(a[0],b[0],f),mix(a[1],b[1],f)];
  for(let k=1;k<=Math.min(jd,5);k++){c.globalAlpha=1-k/6;line(at(jd-k),at(jd-k+1),green,r*1.45)}
  c.globalAlpha=1;line(a,p,green,r*1.5);dot(...p,r*8,'#0874691c');dot(...p,r*4.5,'white');dot(...p,r*3.4,green)
 }
 c.fillStyle=ink;c.font='600 '+Math.min(17,Math.max(11,w/49))+'px "Instrument Sans",Arial';c.textAlign='center';
 for(let g=0;g<3;g++)c.fillText(copy[phase][g],center(g),Math.min(h-9,y+R+28),w*.31)
}
function tick(now){time=(time+Math.max(0,Math.min(.1,(now-last)/1000)))%24;last=now;draw();id=requestAnimationFrame(tick)}
function sync(){cancelAnimationFrame(id);play.textContent=playing?'Ⅱ':'▶';play.setAttribute('aria-label',playing?(es?'Pausar':'Pause'):(es?'Reproducir':'Play'));draw();if(visible&&playing&&!document.hidden){last=performance.now();id=requestAnimationFrame(tick)}}
buttons.forEach((b,i)=>b.onclick=()=>{time=i*4;sync()});play.onclick=()=>{playing=!playing;sync()};
pref.onchange=()=>{playing=!pref.matches;sync()};document.addEventListener('visibilitychange',sync);
new ResizeObserver(resize).observe(canvas);new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(fig);resize();sync()
})();
