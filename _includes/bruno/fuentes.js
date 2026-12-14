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
    catalogo.set(slug,{id:slug,name:link.dataset.title,help:link.dataset.description,updated});
  }
  return catalogo;
}
function coincideEdicion(d,catalogo) {
  if (!d || !d.reports || !/^\d{6}$/.test(d.cut) || !/^\d{6}$/.test(d.base) ||
      !/^\d{4}-\d\d-\d\d$/.test(d.built) || !Array.isArray(d.towns) || d.towns.length < 100 ||
      !d.activity?.inter?.[d.cut] || !d.activity.all?.[d.cut] || !d.loads || !d.sice ||
      !d.diesel || !d.acpm || !d.access || !d.cap || !d.ports || Object.keys(d.top || {}).length !== 50)
    return false;
  const all=Object.values(d.reports), ids=new Set(all.map(r=>r.id));
  const revisados=typeof seccionesPublicas!=='undefined'?seccionesPublicas:require('./secciones.json');
  if (all.length!==Object.keys(revisados).length || ids.size!==all.length ||
      !Object.keys(revisados).every(k=>Object.hasOwn(d.reports,k))) return false;
  for (const [key,r] of Object.entries(d.reports)) {
    if (!/^[a-z0-9-]+$/.test(key) || !catalogo.has(r.id) || catalogo.get(r.id).updated!==r.updated ||
        (clavesFijas[key]||key)!==r.id || !['name','topic','keywords','help'].every(p=>typeof r[p]==='string')) return false;
  }
  return Object.keys(clavesFijas).every(k=>Object.hasOwn(d.reports,k));
}
async function cargarEdicion(catalogo, leer=fetch) {
  const lugares=[
    'https://raw.githubusercontent.com/imatjuanmatiz/atiemppo-web/bruno-datos-publicos/datos.json',
    '/assets/datos/bruno.json'
  ];
  async function datos(url) {
    const control=new AbortController();
    const reloj=setTimeout(()=>control.abort(),3500);
    try {
      const resp=await leer(url,{signal:control.signal,credentials:'omit',referrerPolicy:'no-referrer',
                                 cache:'no-cache',redirect:'error'});
      if(!resp.ok || +resp.headers.get('content-length')>1800000) throw Error();
      const raw=await resp.text();
      if(raw.length>1800000) throw Error();
      const d=JSON.parse(raw);
      if(d.estado==="en_revision" || !coincideEdicion(d,catalogo))return null;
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
  const find=q=>{
    const keys=norm(q).split(' ').filter(x=>x.length>3&&!/^(donde|busco|sobre|necesito|tiene|este|reportes?|informes?|para|quiero|consulta|datos|cuant[ao]s?)$/.test(x));
    return Object.keys(reports).map(k=>[k,keys.filter(x=>norm(reports[k].name+' '+reports[k].help).split(' ').includes(x)).length])
      .filter(p=>p[1]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(p=>p[0]);
  };
  function ask(q,s,actual) {
    const show=/^(que reportes hay|ver temas|catalogo)$/.test(norm(q));
    const keys=show?[]:/este reporte/.test(norm(q))&&reports[actual]?[actual]:find(q);
    return {kind:'orientacion',title:show?'Reportes públicos':keys.length?'Revisa estos reportes':'¿Qué dato estás buscando?',
      body:show?'Elige el reporte que quieres explorar.':keys.length?reports[keys[0]].help:'Puedes consultar el catálogo o solicitar un reporte al equipo.',
      note:'Las cifras están en revisión. Abre el reporte para consultar el corte publicado.',library:show,next:show?[]:['¿Qué reportes hay?'],
      sources:keys.map(source),permitirSolicitud:!show};
  }
  return {reports,motor:{soloCatalogo:true,ask,find,source,example:{},reportKey:slug=>Object.keys(reports).find(k=>reports[k].id===slug)}};
}
if (typeof module!=='undefined' && module.exports) module.exports={catalogoActual,coincideEdicion,soloCatalogo,cargarEdicion};
