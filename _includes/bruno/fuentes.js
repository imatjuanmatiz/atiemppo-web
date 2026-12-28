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
// Una ficha no confiere acceso a series. Se valida contra la tarjeta de Jekyll
// y, si existe, contra la huella y el período de su propio extractor numérico.
async function verificarLecturas(d,catalogo){
  const lote=d.knowledge;
  delete d.knowledge;
  if(lote?.version!==1||!globalThis.crypto?.subtle)return;
  const archivos=lote.files;
  const glosario=['index.html','report.md'].every(n=>/^[0-9a-f]{64}$/.test(archivos?.[n]));
  async function confirma(origen,registro){
    if(!registro||typeof registro!=='object')return false;
    const {proof,...contenido}=registro;
    return proof===await firmaDe([origen,contenido]);
  }
  const terms=glosario&&Array.isArray(lote.terms)?await Promise.all(lote.terms.map(async t=>
    typeof t?.name==='string'&&typeof t.text==='string'&&await confirma(archivos,t)?t:null)):[];
  const cards=Object.create(null);
  await Promise.all(Object.entries(d.reports).map(async([key,r])=>{
    const c=lote.cards?.[r.id],f=catalogo.get(r.id),m=r.metadata;
    const dic=c?.mode==='dictionary';
    const valida=c&&c.id===r.id&&c.key===key&&c.updated===f.updated&&c.updated===r.updated&&c.name===f.name&&
      c.description===(f.description??f.help)&&['catalog','dictionary','report'].includes(c.mode)&&
      (!dic||glosario)&&await confirma(dic?archivos:{},c)&&
      (r.soloFicha?c.edition===null:c.edition===m.proof&&c.period===(m.period??null)&&
        c.files?.['index.html']===m.files?.['index.html']);
    if(valida)cards[r.id]=c;
    else if(!r.soloFicha){
      // Una reedición incompleta no puede heredar la cifra del corte anterior.
      r.enRevision=true;
      delete r.tableDigest;
    }
  }));
  d.knowledge={version:1,terms:terms.filter(Boolean),cards};
}
// Pages puede adelantarse a la rama de datos. Mientras llega el nuevo paquete
// solo se excluye la tarjeta adelantada. El resto del extracto aún debe pasar
// los controles originales de identidad, coherencia de las series y huellas.
function edicionUtilizable(d,catalogo){
  if(coincideEdicion(d,catalogo))return true;
  if(!globalThis.crypto?.subtle||d?.knowledge?.version!==1||!d.reports)return false;
  const anteriores=new Map(catalogo);
  let cambios=0;
  for(const r of Object.values(d.reports)){
    const f=catalogo.get(r.id),c=d.knowledge.cards?.[r.id];
    if(!f||f.updated<r.updated)return false;
    if(f.updated===r.updated&&f.name===r.name&&f.description===r.description)continue;
    if(!c||c.updated!==r.updated||c.edition!==r.metadata?.proof||c.name!==r.name||c.description!==r.description)return false;
    anteriores.set(r.id,r);
    cambios++;
  }
  return cambios>0&&cambios<Object.keys(d.reports).length&&coincideEdicion(d,anteriores);
}
async function cargarEdicion(catalogo, leer=fetch, adelanto=null) {
  const recursos=typeof recursosBruno==='function'?recursosBruno:require('./descarga.js');
  const {lugares,desarrollo,descargar}=recursos(catalogo.revision,leer);
  for(const url of lugares){
    const raw=await (url===adelanto?.url?adelanto:descargar(url)).texto;
    if(raw===undefined)continue;
    if(typeof raw!=='string')return null;
    try{
      const d=JSON.parse(raw);
      if(d?.estado==='en_revision'||!edicionUtilizable(d,catalogo))return null;
      if(!desarrollo&&url.startsWith('/')&&catalogo.revision){
        const compilada=new Date(+catalogo.revision*1000-5*3600000).toISOString().slice(0,10);
        if(d.built<compilada)return null;
      }
      if(!await verificarTablas(d,catalogo))return null;
      // Toda ficha nueva se muestra y se puede buscar sin autorización para leer
      // sus cifras ni enviar su contenido a servicios de interpretación.
      const conocidas=new Set(Object.values(d.reports).map(r=>r.id));
      for(const [id,r] of catalogo){
        if(conocidas.has(id)||id in d.reports||!r.name||!r.help)continue;
        d.reports[id]={...r,topic:'',keywords:r.help,soloFicha:true};
      }
      await verificarLecturas(d,catalogo);
      return d;
    }catch{return null}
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
  const lectura=(typeof lecturasBruno==='function'?lecturasBruno:require('./diccionario.js'))({reports},norm);
  function ask(q,s,actual) {
    const limite=lectura.alcance(q);
    if(limite)return limite;
    const presupuesto='presupuesto-transporte-2027';
    if(reports[presupuesto]){
      const guia=temas.guiaPresupuesto(norm(q),source(presupuesto),actual===presupuesto||s?.refs?.[0]===presupuesto);
      if(guia)return guia;
    }
    if(/^(?:que (?:es|significa|son)|define|definicion|como se calcula|metodologia)\b/.test(norm(q)))
      return {kind:'aclarar',title:'Definiciones y métodos',body:'El índice está en revisión. Puedes consultar la fuente publicada.',
        sources:[{url:'https://atiemppo.com/reportes/definiciones/#diccionario',name:'Ver el diccionario'}],next:[],localView:true};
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
