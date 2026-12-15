/* Una referencia ya comprobada puede abrir la misma página de la biblioteca
   y mover sus controles visibles. El plan nunca procede del texto ni del modelo. */
function vistaDeReporte(destino,estado,d) {
  const {key,url}=destino;
  const s=estado||{};
  if(!s||!Object.hasOwn(d.reports,key)||!url.includes('#'))return null;
  const u=new URL(url);
  if(u.origin!=='https://atiemppo.com'||u.pathname!=='/reportes/'+d.reports[key].id+'/'||u.search)return null;
  const objetivo=u.hash.slice(1), ficha={ruta:u.pathname,objetivo,campos:[]};
  const mes=p=>'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')[+p.slice(4)-1];
  const ciudad=id=>({'11001000':'Bogotá','13001000':'Cartagena','54001000':'Cúcuta'})[id]||d.towns.find(r=>r[0]===id)?.[1];
  if(key==='access'&&s.topic==='access'&&s.p===d.access?.cut&&[0,1].includes(s.m)){
    const anio=s.p.slice(0,4), ventana='ventana ene-'+mes(s.p).slice(0,3)+' comparable';
    if(objetivo==='kpis'&&s.view==='kpis')return {...ficha,ventana,enlace:'Ver tarjeta',
      tarjeta:[s.m?'Carga modelada '+anio:'Viajes '+anio,s.m?
        d.access.millions.toLocaleString('es-CO',{minimumFractionDigits:1})+' M ton':d.access.trips.toLocaleString('es-CO')],
      aviso:'La tarjeta suma entradas, salidas y pasos probables de la ventana comparable.'};
    if(objetivo!=='tipo-carga'||s.view!=='zoom'||!Object.hasOwn(d.access.blocks,s.flow))return null;
    const bloque=d.access.blocks[s.flow];
    if(!Object.hasOwn(bloque.corridors,s.corridor))return null;
    const metrica=s.m?'toneladas':'viajes', valor=bloque.corridors[s.corridor][metrica];
    const corredor=s.corridor==='__all__'?'Todos los corredores':s.corridor;
    // Cambiar el bloque reconstruye la lista de corredores. El orden es relevante.
    return {...ficha,ventana,campos:[['paretoBlock',[s.flow]],['paretoCorr',[s.corridor]],['paretoMetric',[metrica]]],
      tarjeta:[`Total ${metrica} ${anio}`,valor.toLocaleString('es-CO')],
      aviso:`${bloque.label} · ${corredor} · Acumulado en ${metrica}.`};
  }
  if(key==='perfil-rutas-sicetac'&&objetivo==='depSelect'&&s.topic==='profile'&&
     s.order==='topLargas'&&Object.hasOwn(d.profile.origins,s.dep)){
    const {count,longest}=d.profile.origins[s.dep];
    return {...ficha,objetivo:'routeCount',campos:[['depSelect',[s.dep]],['routeTypeSelect',['topLargas']]],
      perfil:{count,longest,cut:d.profile.cut},
      aviso:`Departamento origen «${s.dep==='all'?'Todos':s.dep}» · Rutas extremas «Más largas» · Sin texto de búsqueda.`};
  }
  if(key==='ports'&&d.ports?.[s.pair]&&objetivo==='corridorSelect'){
    const [a,b]=s.pair.split('-').map(ciudad);
    if(!a||!b)return null;
    const metrica=['viajes','toneladas','valores',null,'valores'][s.m??0];
    if(!metrica)return null;
    return {...ficha,campos:[['corridorSelect',[a+' - '+b,b+' - '+a]],['trendMetricSelect',[metrica]]],
      aviso:s.both?'El corredor suma ida y regreso.':'El corredor suma ambos sentidos. Bruno desglosa el sentido consultado.'};
  }
  if(key==='top'&&d.top?.[s.pair]&&objetivo==='q'&&/^\d{8}-\d{8}$/.test(s.pair))
    return {...ficha,par:s.pair,viajes:d.top[s.pair][3],toneladas:Math.round(d.top[s.pair][4]),anio:d.cut.slice(0,4),
      ventana:d.cut.endsWith('01')?'enero':'enero-'+mes(d.cut),aviso:'Ficha del Top 50. Incluye viajes sin pago registrado. El mapa está en el original.'};
  if(key==='balance'&&s.city&&s.p&&objetivo==='config'&&d.loads?.[s.p]?.[d.towns.findIndex(x=>x[0]===s.city)])
    return {...ficha,campos:[['config',['3S3']],['month',[s.p]],['level',['todos']],['location',[s.city]]],
      aviso:'Consulta los manifiestos 3S3 del municipio y el mes seleccionados.'};
  if(key==='cap'&&s.city&&s.topic==='index'&&objetivo==='citySelect'&&ciudad(s.city))
    return {...ficha,campos:[['citySelect',[ciudad(s.city)]],['baseSelect',[s.baseLabel||('Dic-'+d.base.slice(2,4)+'=100')]]],
      aviso:'Capital de origen y base del índice seleccionadas.'};
  if(key==='sice'&&objetivo==='actividad'&&s.topic==='national'&&
      ['all','urban','inter'].includes(s.scope)&&Number.isInteger(s.m)&&s.m>=0&&s.m<=4&&
      d.activity[s.scope==='inter'?'inter':'all']?.[s.p]&&s.p.slice(-2)<=d.cut.slice(-2)){
    const urbano=s.scope==='urban';
    const aviso=urbano?'Para aislar urbanos, resta los intermunicipales del total para el mismo período.':
      s.scope==='all'?'La serie incluye viajes urbanos e intermunicipales.':'La serie cubre solo viajes intermunicipales.';
    return {...ficha,campos:[['product',['*']],['scope',[s.scope==='inter'?'1':'2']]],
      indicador:[2,3,4,5,4][s.m],aviso:aviso+(s.m===4?' Divide los valores pagados en pesos entre las toneladas de la misma cobertura.':' Consulta el mes en la gráfica de evolución.')};
  }
  if(key==='score'&&objetivo==='urban'&&(s.topic==='national'||s.cruce)&&d.activity?.inter?.[s.cruce||s.p])
    return {...ficha,objetivo:'month',campos:[['month',[s.cruce||s.p]]],
      aviso:'Las tarjetas acumulan desde enero. Para un solo mes consulta la serie mensual.'};
  return null;
}
// Comprobar lo que realmente escribió el informe antes de anunciar filtros
// aplicados. Un HTML más nuevo que el extracto puede tener los mismos controles.
function vistaCoincide(doc,plan){
  const texto=n=>n?.textContent?.trim();
  if(plan.tarjeta){
    if(!Array.from(doc.querySelectorAll('#kpis .hint')).some(n=>texto(n).toLowerCase()===plan.ventana))return false;
    const zona=plan.objetivo==='kpis'?'#kpis':'#paretoSummary';
    const [titulo,valor]=plan.tarjeta;
    const tarjetas=Array.from(doc.querySelectorAll(zona+' .kpi'));
    return tarjetas.filter(n=>texto(n.querySelector('.label'))===titulo&&texto(n.querySelector('.value'))===valor).length===1;
  }
  if(plan.perfil){
    const {count,longest,cut}=plan.perfil;
    const filas=doc.querySelectorAll('#routeBody tr');
    return texto(doc.getElementById('routeCount'))?.startsWith(count.toLocaleString('es-CO')+' rutas ')&&
      Array.from(doc.querySelectorAll('.footnote')).some(n=>texto(n).includes(cut))&&
      longest.every(([id,,km],i)=>texto(filas[i]?.cells[0])===id&&
        texto(filas[i]?.cells[4])===km.toLocaleString('es-CO',{maximumFractionDigits:2}));
  }
  if(plan.par){
    const periodo=texto(doc.querySelector('.live-app aside p'))?.toLowerCase().replace('–','-');
    const tarjetas=Array.from(doc.querySelectorAll('#detail .detail-card'));
    return texto(doc.querySelector('#detail p'))===plan.par&&
      periodo?.includes(`${plan.ventana} ${+plan.anio-1} vs ${plan.anio}`)&&
      ['viajes','toneladas'].every(m=>tarjetas.some(n=>texto(n.querySelector('span'))===m+' '+plan.anio&&
        texto(n.querySelector('b'))===plan[m].toLocaleString('es-CO')));
  }
  return true;
}
function abrirVistaBruno({destino,plan,el,root,medir}) {
  const modal=el('dialog','visor-bruno');
  if(typeof modal.showModal!=='function')return false;
  modal.setAttribute('aria-label',destino.name);
  const cab=el('div','cabecera-visor');
  const fin=el('button','', '← Volver a Bruno');fin.type='button';
  const ampliar=el('a','','Abrir original ↗');
  ampliar.href=destino.url;ampliar.target='_blank';ampliar.rel='noopener noreferrer';
  cab.append(fin,el('strong','',destino.name),ampliar);
  const aviso=el('p','aviso-visor','Abriendo el reporte…');aviso.setAttribute('role','status');
  const marco=el('iframe','frame-visor');
  marco.title=destino.name;marco.referrerPolicy='no-referrer';
  const normal=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ');
  function posicionar(nodo){
    const posicion=nodo.getBoundingClientRect();
    const y=marco.contentWindow.scrollY+posicion.top;
    marco.contentWindow.scrollTo({top:Math.max(0,y-Math.min(170,marco.clientHeight*.28)),behavior:'instant'});
  }
  let timer,interrumpir;
  // El Scorecard obtiene sus opciones desde el JSON después del evento load.
  function esperarOpciones(campo){
    if(campo.options.length)return Promise.resolve();
    return new Promise((resolver,fallar)=>{
      let reloj;
      const observar=new MutationObserver(()=>{if(campo.options.length)terminar(true)});
      const terminar=ok=>{
        clearTimeout(reloj);observar.disconnect();interrumpir=null;
        if(ok)resolver();else fallar(new Error('opciones'));
      };
      interrumpir=()=>terminar(false);
      reloj=setTimeout(interrumpir,5200);
      observar.observe(campo,{childList:true});
    });
  }
  const manual='Consulta los filtros del reporte o vuelve a Bruno para ver los pasos.';
  marco.addEventListener('load',async()=>{
    const doc=marco.contentDocument;
    if(!doc||doc.URL==='about:blank')return;
    clearTimeout(timer);
    try {
      if(new URL(doc.URL).pathname!==plan.ruta)throw Error();
      for(const [id,permitidos] of plan.campos) {
        const campo=doc.getElementById(id);
        if(campo?.tagName!=='SELECT')throw Error();
        await esperarOpciones(campo);
        if(!modal.open||marco.contentDocument!==doc)return;
        const opciones=Array.from(campo.options).filter(o=>permitidos.some(v=>normal(v)===normal(o.value)));
        if(opciones.length!==1)throw Error();
        const elegido=opciones[0].value;
        if(campo.value!==elegido){
          campo.value=elegido;
          campo.dispatchEvent(new Event('change',{bubbles:true}));
          if(campo.value!==elegido)throw Error();
        }
      }
      if(plan.perfil){
        const campo=doc.getElementById('routeSearch');
        if(campo?.tagName!=='INPUT')throw Error();
        campo.value='';campo.dispatchEvent(new Event('input',{bubbles:true}));
        if(campo.value)throw Error();
      }
      if(plan.indicador){
        const elegido=()=>doc.querySelector('#kpis button[data-metric="'+plan.indicador+'"]');
        if(!elegido())throw Error();
        if(elegido().getAttribute('aria-pressed')!=='true')elegido().click();
        if(elegido()?.getAttribute('aria-pressed')!=='true')throw Error();
      }
      if(plan.par){
        const filtro=doc.getElementById('q');
        if(filtro?.tagName!=='INPUT')throw Error();
        const filas=()=>Array.from(doc.querySelectorAll('#list [data-route]')).filter(n=>n.dataset.route===plan.par);
        if(filas().length!==1)throw Error();
        filtro.value=plan.par;filtro.dispatchEvent(new Event('input',{bubbles:true}));
        const actual=filas()[0];
        if(!actual)throw Error();
        actual.click();
        if(!filas()[0]?.classList.contains('active'))throw Error();
        // La vista consultada muestra los datos del trayecto. El exportador del
        // mapa y la página original conservan su estructura y sus recursos.
        const ficha=doc.createElement('style');
        ficha.textContent=`html,body{height:auto!important;overflow:auto!important}
          .live-app{display:block!important;height:auto!important;width:100%;max-width:950px;margin:auto;overflow:visible}
          .live-app aside,.live-app section,#detail{overflow:visible;height:auto;max-width:100%;min-width:0}
          .live-app aside{padding:14px 16px}#map{display:none}#detail{padding:14px 16px}
          .detail-grid{grid-template-columns:repeat(auto-fit,minmax(142px,1fr))}.detail-card b{font-size:18px}
          .live-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}.live-metrics div{padding:7px}
          .live-metrics b,.detail-card b{overflow-wrap:anywhere}.live-item,.detail-card{min-width:0}
          .live-app section h2{font-size:18px;overflow-wrap:anywhere}`;
        doc.head.append(ficha);
      }
      const objetivo=doc.getElementById(plan.objetivo);
      if(!objetivo)throw Error();
      if(!vistaCoincide(doc,plan)){
        aviso.textContent='La vista actual no coincide con el dato de Bruno. Comprueba el período y los filtros en el original.';
        return;
      }
      aviso.textContent=plan.aviso;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(modal.open&&marco.contentDocument===doc)posicionar(objetivo);
      }));
    }catch{aviso.textContent=manual;}
  });
  fin.addEventListener('click',()=>modal.close());
  modal.addEventListener('close',()=>{clearTimeout(timer);interrumpir?.();modal.remove()},{once:true});
  modal.append(cab,aviso,marco);
  root.append(modal);
  try{modal.showModal()}catch{modal.remove();return false}
  fin.focus({preventScroll:true});
  timer=setTimeout(()=>{aviso.textContent=manual},9500);
  marco.src=plan.ruta;
  medir('abrir_fuente');
  return true;
}
if(typeof module!=='undefined'&&module.exports){
  module.exports=vistaDeReporte;
  module.exports.coincide=vistaCoincide;
}
