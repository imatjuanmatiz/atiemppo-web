/* El contenido del panel se arma con textContent. Los enlaces salen del catálogo validado. */
function montarBruno({host,datos,motor,plantilla,estilos,alCerrar,alResponder,contexto}) {
  const root=host.attachShadow({mode:'open'});
  const el=(type,cl,text)=>{const n=document.createElement(type);if(cl)n.className=cl;if(text!==undefined)n.textContent=text;return n};
  const style=el('style','',estilos);
  const fragment=document.createElement('template');
  fragment.innerHTML=plantilla;
  root.append(style,fragment.content.cloneNode(true));
  const $=s=>root.querySelector(s);
  const welcome=$('#welcome'), examples=$('#examples'), log=$('#log'), suggestions=$('#suggestions'), scroll=$('#scroll'), reset=$('#reset'), input=$('#question textarea'), send=$('#send');
  const topPrompt=$('#invite').textContent;
  const dog=$('.portrait').src;
  $('.shell').style.setProperty('--foto',`url("${dog}")`);
  const labels={observado:'Dato observado',calculado:'Cálculo',indice:'Índice de referencia',simulacion:'Simulación',estimado:'Estimación',orientacion:'Guía',aclarar:'Precisemos el dato',sin_dato:'Cobertura',limite:'Alcance'};
  const {medir,evento,ofrecer}=experienciaBruno();
  const solicitud=conectarSolicitud(root,medir), orientador=orientacionBruno(motor,datos);
  let state={}, lastReport='',keyAtStart='',pendiente=null;
  function ocupado(valor) {
    scroll.setAttribute('aria-busy',String(valor));input.readOnly=valor;
    for(const selector of ['#solicitar','#catalog'])$(selector).disabled=valor;
    size();
  }
  function selected(){
    const key=contexto?.()||'score';
    return Object.hasOwn(datos.reports,key)?key:Object.keys(datos.reports)[0];
  }
  function arrow(ext=false){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',ext?'M5 19 19 5M6 5h13v13':'M4 12h15m-6-6 6 6-6 6');svg.append(path);return svg;
  }
  function action(title,query,inline=false){
    const btn=el('button','',title);btn.type='button';
    if(inline)btn.append(arrow());
    btn.addEventListener('click',()=>ask(query||title));return btn;
  }
  function anchor(destino){
    const {url,name}=destino;
    const link=el('a','',name);
    if(!/^https:\/\/atiemppo\.com\/reportes\/(?:[a-z0-9-]+\/)?(?:#[a-zA-Z0-9_-]+|report\.md)?$/.test(url))throw new Error('Fuente no reconocida');
    link.href=url;link.target='_blank';link.rel='noopener noreferrer';
    const plan=vistaDeReporte(destino,state,datos);
    if(plan){
      const accion=plan.enlace||'Ver con filtros';
      link.append(el('span','filtros-listos',accion),arrow());
      link.setAttribute('aria-label',name+' · '+accion);link.setAttribute('aria-haspopup','dialog');
    }else link.append(arrow(true));
    link.addEventListener('click',e=>{
      if(plan&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0&&
         abrirVistaBruno({destino,plan,el,root,medir})){e.preventDefault();return}
      medir('abrir_fuente');
    });
    return link;
  }
  function init(){
    pendiente?.abort();pendiente=null;ocupado(false);solicitud.cerrar();
    lastReport=keyAtStart=selected();state={};
    examples.replaceChildren();welcome.hidden=false;reset.hidden=true;log.replaceChildren();suggestions.replaceChildren();
    const current=datos.reports[lastReport], picks=motor.example[lastReport];
    $('#invite').textContent=lastReport==='score'||!current?topPrompt:'Puedes preguntarme por cualquier reporte. Ahora estás viendo «'+current.name+'».';
    const pagados=datos.ports?.['11001000-13001000']?.[3];
    const quick=motor.soloCatalogo?[['¿Qué muestra este reporte?'],['¿Dónde están las rutas con más viajes?'],['¿Qué reportes hay?']]:
    lastReport==='score'?[
      [`¿Cómo cambiaron los viajes frente a ${motor.months[+motor.seq(datos.cut,-1).slice(4)-1]}?`,`Compara los viajes intermunicipales de ${motor.date(datos.cut)} con el mes anterior`],
      ['¿Cuántos viajes hubo de Bogotá a Cartagena?','¿Cuántos viajes hubo de Bogotá a Cartagena?'],
      ['¿Y si el diésel sube $2.000 por galón?','¿Qué pasa si el diésel sube $2.000 por galón?'],
      pagados?[`¿Dónde veo los ${motor.num(pagados)} viajes con pago?`]:['¿En qué reporte encuentro los puertos?']
    ] :picks?[["¿Qué muestra este reporte?"],...picks.slice(0,2).map(x=>[x,x]),['¿Qué otros reportes hay?','¿Qué reportes hay?']]:[['¿Qué muestra este reporte?','¿Qué muestra este reporte?'],['Ver otros reportes','¿Qué reportes hay?']];
    if(!motor.soloCatalogo && !motor.muestras?.has(lastReport) && !['score','access','perfil-rutas-sicetac','top','presupuesto-transporte-2027'].includes(lastReport) && pagados){
      const pregunta=`¿Dónde veo los ${motor.num(pagados)} viajes con pago?`;
      if(quick.length===4)quick.splice(2,1,[pregunta]);
      else quick.splice(quick.length-1,0,[pregunta]);
    }
    quick.forEach(([t,q])=>examples.append(action(t,q,true)));
    input.value='';size();scroll.scrollTop=0;
  }
  function size(){send.disabled=Boolean(pendiente)||!input.value.trim();input.style.height='auto';input.style.height=Math.min(115,input.scrollHeight)+'px'}
  async function ask(query){
    const question=String(query||'').trim();if(!question || pendiente || solicitud.visible())return;
    if(selected()!==lastReport)init();
    welcome.hidden=true;reset.hidden=false;suggestions.replaceChildren();
    const turn=el('article','turn');
    let result;
    try{result=motor.ask(question,state,lastReport)}catch{
      result={kind:'sin_dato',title:'No pude comprobar el dato',body:'Abre el informe o solicita una revisión al equipo.',sources:[],next:['¿Qué reportes hay?'],soloSolicitud:true};
    }
    const temas=orientador.decidir(question,result);
    if(temas){
      const proceso=pendiente=new AbortController();
      const timer=setTimeout(()=>proceso.abort(),16000);
      input.value=''; ocupado(true);
      const info=el('p','espera','Estoy revisando en qué reporte aparece…');
      info.setAttribute('role','status');
      turn.append(el('p','mine',question),info);
      log.append(turn);scroll.scrollTop=scroll.scrollHeight;
      try {result=await orientador.mejorar(temas,result,proceso.signal,question)}
      finally{clearTimeout(timer)}
      if(pendiente!==proceso)return;
      pendiente=null;ocupado(false);turn.replaceChildren();
      if(selected()!==lastReport){init();return}
    }
    state=result.context||{};
    const by=el('div','who');by.append(el('span','dog'),el('span','','Bruno'),el('span','kind','·  '+labels[result.kind]));
    turn.append(el('p','mine',result.kind==='limite'&&result.title.startsWith('Solo')?'Consulta fuera del alcance público':question),by,el('h3','',result.title));
    if(result.label)turn.append(el('p','caption',result.label));
    turn.append(el('p','copy',result.body));
    if(result.details?.length){
      const dl=el('dl');
      for(const [k,v] of result.details){const row=el('div');row.append(el('dt','',k),el('dd','',v));dl.append(row)}
      turn.append(dl);
    }
    if(result.note)turn.append(el('p','note',result.note));
    const sources=el('div','sources');
    const steps=result.recorrido||[];
    if(result.localView&&result.details?.length&&steps.length===1&&['access','perfil-rutas-sicetac'].includes(steps[0].key)){
      // Los pasos ya acompañan al dato. Mantener el enlace antes de una lista larga.
      const quick=el('div','sources quick');
      quick.append(anchor(steps[0]));
      turn.insertBefore(quick,turn.querySelector('dl'));
    }else if(steps.length&&['observado','calculado','indice','simulacion','estimado','orientacion'].includes(result.kind)){
      const details=el('details','where');
      details.open=!!result.showProof||result.kind==='orientacion';
      const summary=el('summary','',result.kind==='orientacion'?(steps.length===1?'Abrir el reporte y ver filtros':'Reportes y filtros'):steps.length===1?'Dónde ver el dato':'Cómo comprobar la cifra');
      details.append(summary);
      for(const dest of steps){
        const block=el('div','directions');
        block.append(anchor(dest),el('p','',dest.help));
        details.append(block);
      }
      if(!details.open){
        const quick=el('div','sources quick');
        quick.append(anchor(steps[0]));
        details.addEventListener('toggle',()=>{quick.hidden=details.open});
        turn.append(quick);
      }
      turn.append(details);
      result.sources.filter(s=>!steps.some(o=>o.key===s.key)).forEach(s=>sources.append(anchor(s)));
    }else result.sources.forEach(x=>sources.append(anchor(steps.find(o=>o.key===x.key)||x)));
    if(sources.childElementCount)turn.append(sources);
    if(result.library){
      const list=el('nav','sources catalog');list.setAttribute('aria-label','Catálogo de reportes');
      Object.keys(datos.reports).forEach(k=>list.append(anchor({...motor.source(k),name:datos.reports[k].name})));
      turn.append(list);
    }
    medir(evento(result),result.via);
    if(ofrecer(result)){
      const pedir=el('button','pedir-reporte','Solicitar un reporte sobre esto');
      pedir.type='button';
      pedir.addEventListener('click',()=>solicitud.abrir(question));
      turn.append(pedir);
    }
    if(!result.library&&!ofrecer(result)&&['cifra','guia'].includes(evento(result))&&result.sources.some(s=>s.key)){
      const opinion=el('div','opinion');
      opinion.setAttribute('role','group');opinion.setAttribute('aria-label','Valora la respuesta');
      opinion.append(el('span','','¿Te sirvió?'));
      for(const [txt,util] of [['Sí',true],['No',false]]){
        const voto=el('button','',txt);voto.type='button';
        voto.addEventListener('click',()=>{
          medir(util?'util':'no_util',result.via);
          opinion.setAttribute('role','status');
          opinion.replaceChildren(el('span','',util?'Gracias por contármelo.':'¿Qué te faltó? Cuéntame el indicador, el lugar o el período.'));
          if(!util)input.focus({preventScroll:true});
        });
        opinion.append(voto);
      }
      turn.append(opinion);
    }
    if(result.choices)result.choices.forEach(([t,q])=>suggestions.append(action(t,q)));
    result.next.forEach(q=>suggestions.append(action(q)));
    log.append(turn);
    if(log.children.length>16)log.firstElementChild.remove();
    input.value='';size();
    alResponder?.(result);lastReport=selected();
    // Mostrar el comienzo de la última pregunta. El usuario conserva el historial hacia arriba.
    scroll.scrollTop=scroll.scrollTop+turn.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
    if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  }
  function close(){if(pendiente)init();solicitud.cerrar();alCerrar?.()}
  input.addEventListener('input',size);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(input.value)}});
  $('#question').addEventListener('submit',e=>{e.preventDefault();ask(input.value)});
  $('#minimize').addEventListener('click',close);
  $('#catalog').addEventListener('click',()=>ask('¿Qué reportes hay?'));
  reset.addEventListener('click',()=>{init();if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true})});
  root.addEventListener('keydown',e=>{
    if(root.querySelector('.visor-bruno[open]'))return;
    if(e.key==='Escape'){e.preventDefault();solicitud.visible()?solicitud.cerrar():close()}
    if(e.key==='Tab'&&matchMedia('(max-width:780px)').matches){
      const items=[...root.querySelectorAll('a[href],button:not(:disabled),textarea,input:not([type=hidden]),summary,[tabindex="0"]')]
        .filter(n=>n.tabIndex>=0&&n.getClientRects().length);
      if(e.shiftKey&&items[0]===root.activeElement){e.preventDefault();items.at(-1)?.focus()}
      else if(!e.shiftKey&&items.at(-1)===root.activeElement){e.preventDefault();items[0]?.focus()}
    }
  });
  init();
  return {ask,reset:init,open(){medir('abrir');if(selected()!==lastReport)init();size();(matchMedia('(pointer:fine)').matches?input:$('#minimize')).focus({preventScroll:true})},context(){return keyAtStart}};
}
