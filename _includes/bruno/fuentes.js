const clavesFijas=Object.freeze({
  "cap": "indice-sicetac-capitales",
  "access": "accesos-bogota-carga",
  "ports": "comercio-exterior-capitales-puertos",
  "top": "top50-rutas-rndc",
  "score": "scorecard-datos-transporte",
  "balance": "indice-cargue-descargue-rndc",
  "sice": "scorecard-transporte-sice",
  "diesel": "impacto-diesel-rutas-sicetac-202612",
  "acpm": "seguimiento-acpm-sicetac"
});
/* El listado que publica Jekyll manda sobre cualquier extracto. Solo se aceptan
   rutas locales de sus tarjetas. No se evalúa código ni se usa HTML de la fuente. */
function catalogoActual(doc) {
  const catalogo = new Map();
  for (const link of doc.querySelectorAll('[data-report-pick]')) {
    const slug = /^\/reportes\/([a-z0-9-]+)\/$/.exec(link.getAttribute('href') || '')?.[1];
    const updated = link.closest('[data-updated]')?.dataset.updated;
    if (!slug || !/^\d{4}-\d\d-\d\d$/.test(updated) || catalogo.has(slug)) continue;
    catalogo.set(slug,{id:slug,name:link.dataset.title,help:link.dataset.description,description:link.dataset.description,updated});
  }
  // Una publicación nueva no reutiliza la URL en caché de la edición anterior.
  const revision=doc.querySelector?.('[data-bruno-edicion]')?.dataset.brunoEdicion;
  if(/^\d{10}$/.test(revision||''))catalogo.revision=revision;
  return catalogo;
}
function coincideEdicion(d,catalogo) {
  if (!d || !d.reports || !/^\d{6}$/.test(d.cut) || !/^\d{6}$/.test(d.base) ||
      !/^\d{4}-\d\d-\d\d$/.test(d.built) || !Array.isArray(d.towns) || d.towns.length < 100 ||
      !d.activity?.inter?.[d.cut] || !d.activity.all?.[d.cut] || !d.loads || !d.sice ||
      !d.diesel || !d.acpm || !d.access || !d.cap || !d.ports || Object.keys(d.top || {}).length !== 50)
    return false;
  const validar=typeof vistasCoherentes==='function'?vistasCoherentes:require('./vistas.js').vistasCoherentes;
  if(!validar(d))return false;
  const all=Object.values(d.reports);
  if(!all.every(r=>r&&typeof r.id==='string'))return false;
  const ids=new Set(all.map(r=>r.id));
  const revisados=typeof seccionesPublicas!=='undefined'?seccionesPublicas:require('./secciones.json');
  if (all.length!==Object.keys(revisados).length || ids.size!==all.length ||
      !Object.keys(revisados).every(k=>Object.hasOwn(d.reports,k))) return false;
  for (const [key,r] of Object.entries(d.reports)) {
    if (!/^[a-z0-9-]+$/.test(key) || !catalogo.has(r.id) || catalogo.get(r.id).updated!==r.updated ||
        (!r.metadata||r.metadata.status==='series'&&(catalogo.get(r.id).description!==r.description||
          catalogo.get(r.id).name!==r.name))||
        (clavesFijas[key]||key)!==r.id || !['name','topic','keywords','help'].every(p=>typeof r[p]==='string')) return false;
  }
  return Object.keys(clavesFijas).every(k=>Object.hasOwn(d.reports,k));
}
// Integridad de la edición, no autenticación. Solo se usan rutas del catálogo
// y se sirve texto. Una celda, filtro o período alterado invalida su tabla.
function canonico(x){
  if(Array.isArray(x))return x.map(canonico);
  if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonico(x[k])]));
  return x;
}
async function firmaDe(x){
  const bytes=new TextEncoder().encode(JSON.stringify(canonico(x)));
  const bin=await globalThis.crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(bin),b=>b.toString(16).padStart(2,'0')).join('');
}
async function verificarTablas(d,catalogo){
  const p=d.samples;
  if(p?.version!==1||!p.tables||typeof p.tables!=='object')return false;
  const registros=Object.entries(d.reports);
  if(!globalThis.crypto?.subtle){
    for(const [,r] of registros)delete r.tableDigest;
    return true;
  }
  const indice=Object.fromEntries(registros.map(([k,r])=>[k,r.metadata.proof]));
  if(p.index!==await firmaDe(indice))return false;
  const resultados=await Promise.all(registros.map(async([k,r])=>{
    const {proof,...metadata}=r.metadata;
    const ficha=catalogo.get(r.id);
    const correcta=proof===await firmaDe({...r,metadata});
    if(metadata.status==='series')return correcta;
    try{
      const {digest,...tabla}=p.tables[k]||{};
      if(!correcta||metadata.status!=='sample'||!r.tableDigest||digest!==r.tableDigest||
         ficha.description!==r.description||ficha.name!==r.name||digest!==await firmaDe(tabla)||
         tabla.period!==metadata.period||tabla.files['index.html']!==metadata.files['index.html']||
         !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(tabla.anchor))delete r.tableDigest;
    }catch{delete r.tableDigest}
    return true;
  }));
  return resultados.every(Boolean);
}
async function cargarEdicion(catalogo, leer=fetch) {
  const lugares=[
    'https://raw.githubusercontent.com/imatjuanmatiz/atiemppo-web/bruno-datos-publicos/datos.json'+
      (catalogo.revision?'?web='+catalogo.revision:''),
    '/assets/datos/bruno.json'
  ];
  // En un servidor de desarrollo se prueba únicamente el extracto de ese checkout.
  if(typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname))lugares.shift();
  const desarrollo=lugares.length===1;
  async function datos(url) {
    const control=new AbortController();
    const reloj=setTimeout(()=>control.abort(),3500);
    try {
      const resp=await leer(url,{signal:control.signal,credentials:'omit',referrerPolicy:'no-referrer',
                                 cache:'no-cache',redirect:'error'});
      if(!resp.ok)throw Error();
      if(+resp.headers.get('content-length')>1800000)return null;
      const raw=await resp.text();
      if(raw.length>1800000)return null;
      let d;
      try{
        d=JSON.parse(raw);
        if(d?.estado==="en_revision" || !coincideEdicion(d,catalogo))return null;
        if(!desarrollo&&url.startsWith('/')&&catalogo.revision){
          const compilada=new Date(+catalogo.revision*1000-5*3600000).toISOString().slice(0,10);
          if(d.built<compilada)return null;
        }
        if(!await verificarTablas(d,catalogo))return null;
      }catch{return null}
      // Toda ficha nueva se muestra y se puede buscar sin autorización para leer
      // sus cifras ni enviar su contenido a servicios de interpretación.
      const conocidas=new Set(Object.values(d.reports).map(r=>r.id));
      for(const [id,r] of catalogo){
        if(conocidas.has(id)||id in d.reports||!r.name||!r.help)continue;
        d.reports[id]={...r,topic:'',keywords:r.help,soloFicha:true};
      }
      return d;
    } finally { clearTimeout(reloj); }
  }
  for (const url of lugares) {
    try {return await datos(url)} catch { /* respaldo sujeto al mismo corte */ }
  }
  return null;
}
function soloCatalogo(catalogo) {
  const reports=Object.create(null);
  for(const [slug,r] of catalogo) {
    const k=Object.keys(clavesFijas).find(k=>clavesFijas[k]===slug)||slug;
    reports[k]=r;
  }
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/sice[- ]?tac/g,'sicetac').replace(/[^a-z0-9]+/g,' ').trim();
  const source=k=>({key:k,name:reports[k].name,url:'https://atiemppo.com/reportes/'+reports[k].id+'/'});
  const temas=(typeof temasDeVistas==='function'?temasDeVistas:require('./vistas.js').temasDeVistas)();
  const find=q=>{
    const directa=temas.preferencia(norm(q));
    if(directa&&reports[directa])return [directa];
    const keys=norm(q).split(' ').filter(x=>x.length>3&&!/^(donde|busco|sobre|necesito|tiene|este|reportes?|informes?|para|quiero|consulta|datos|cuant[ao]s?)$/.test(x));
    return Object.keys(reports).map(k=>[k,keys.filter(x=>norm(reports[k].name+' '+reports[k].help).split(' ').includes(x)).length])
      .filter(p=>p[1]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(p=>p[0]);
  };
  function ask(q,s,actual) {
    const presupuesto='presupuesto-transporte-2027';
    if(reports[presupuesto]){
      const guia=temas.guiaPresupuesto(norm(q),source(presupuesto),actual===presupuesto||s?.refs?.[0]===presupuesto);
      if(guia)return guia;
    }
    const show=/^(que reportes hay|ver temas|catalogo)$/.test(norm(q));
    const keys=show?[]:/este reporte/.test(norm(q))&&reports[actual]?[actual]:find(q);
    const k=keys[0], pasos=typeof seccionesPublicas!=='undefined'?seccionesPublicas:require('./secciones.json');
    const especifica=k&&temas.preferencia(norm(q))===k&&Object.hasOwn(pasos,k);
    const tarjeta=especifica&&k==='access'&&/\b(ventana comparable|ventana|tarjetas?|kpi)\b/.test(norm(q))&&
      !temas.esZoom.test(norm(q))&&!temas.sentidos(norm(q)).length;
    const ayuda=tarjeta?'Revisa las tarjetas de la ventana comparable al comienzo del reporte.':
      especifica?pasos[k][1]:k?reports[k].help:'Puedes consultar el catálogo o solicitar un reporte al equipo.';
    const sources=keys.map(source);
    if(especifica)sources[0].url+='#'+(tarjeta?'kpis':pasos[k][0]);
    return {kind:'orientacion',title:show?'Reportes públicos':keys.length?'Revisa estos reportes':'¿Qué dato estás buscando?',
      body:show?'Elige el reporte que quieres explorar.':ayuda,
      note:'Las cifras están en revisión. Abre el reporte para consultar el corte publicado.',library:show,next:show?[]:['¿Qué reportes hay?'],
      sources,permitirSolicitud:!show};
  }
  return {reports,motor:{soloCatalogo:true,ask,find,source,example:{},reportKey:slug=>Object.keys(reports).find(k=>reports[k].id===slug)}};
}
if (typeof module!=='undefined' && module.exports) module.exports={catalogoActual,coincideEdicion,soloCatalogo,cargarEdicion};
