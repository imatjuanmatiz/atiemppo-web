/* Ensayo de una reedición y de consultas libres. No hay llamadas al proveedor. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const raiz=path.resolve(process.argv[3]||path.join(__dirname,'../..'));
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const motor=require('../../_includes/bruno/motor.js');
const {cargarEdicion}=require('../../_includes/bruno/fuentes.js');
const vista=require('../../_includes/bruno/visor.js');
const siempre=require('../../_includes/bruno/muestras.json').tables;
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const catalogo=()=>new Map(Object.values(d.reports).map(f=>[f.id,{...f}]));
const cargar=(objeto,cat=catalogo())=>cargarEdicion(cat,async()=>Response.json(objeto));
const km='indice-sicetac-vehiculo-km',reg='bogota-region-sicetac',perfil='perfil-rutas-sicetac';
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?
  Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const firma=x=>hash(JSON.stringify(canon(x)));
const s=d.samples;
let archivos=0;
assert.equal(s.version,1);
for(const [k,f] of Object.entries(d.reports)){
  const m=f.metadata;
  const html=fs.readFileSync(path.join(raiz,'reportes',f.id,'index.html'),'utf8');
  assert(m.source&&m.grain&&m.direction&&m.unit&&m.links.length&&m.proof,k);
  for(const [archivo,id] of Object.entries(m.files)){
    assert.equal(hash(fs.readFileSync(path.join(raiz,'reportes',f.id,archivo))),id);
    archivos++;
  }
  for(const url of m.links){
    const destino=new URL(url);
    assert.equal(destino.origin+destino.pathname,'https://atiemppo.com/reportes/'+f.id+'/');
    assert(html.includes('id="'+destino.hash.slice(1)+'"'),url);
  }
  if(m.status==='review'){
    assert(!f.tableDigest&&!s.tables[k]);
    continue;
  }
  assert(m.period,k);
  if(m.status==='sample'){
    const t=s.tables[k];
    assert.deepEqual(m.files,t.files);
    assert.equal(m.period,t.period);
    assert.deepEqual(m.defaults,t.filters);
    assert.deepEqual(m.filters,t.applied);
    if(k===km)assert.equal(m.filters.comparison,'acumulado_'+t.dates.at(-1).slice(0,4));
    assert.equal(f.tableDigest,t.digest);
  }else assert.equal(m.status,'series');
}
assert(d.reports.access.metadata.controls.includes('paretoBlock'));
assert(d.reports.access.metadata.controls.includes('paretoCorr'));
assert(d.reports.access.metadata.controls.includes('paretoMetric'));
assert(archivos>=Object.keys(d.reports).length);
if(Object.values(d.reports).every(r=>r.metadata.status!=='review'))assert.equal(archivos,25);
const retirar=r=>assert(!r.value&&!r.cell&&!r.details?.length,r.title);
const casos=[
  [km,'¿Cuánto subió el costo de un 2L1 de 1 a 50 km con dos horas logísticas en 2026?','34,48%'],
  ['fichas-analisis-transporte-bogota','¿Cuántos viajes llegaron a Bogotá desde Funza en 2026 según la ficha territorial?','277.709'],
  [reg,'¿Cuánto cuesta el kilómetro en terreno plano para más de 600 km desde Bogotá en 3S3?','$\xa07.790'],
  ['evolucion-sicetac-dic25-jul26','¿Cuánto varió el índice de Puerto Carreño de diciembre de 2025 a septiembre de 2026?','+23,0%'],
  ['valle-centro-impacto-sicetac','¿Cuál fue el aumento promedio para 3S3 desde el Valle hacia el centro?','18,3%'],
  ['sensibilidad-presupuesto-sicetac','¿Cuánto aumenta el presupuesto de Funza a Bogotá para C2 con el escenario combinado?','+$ 48.856'],
  ['sensibilidad-presupuesto-sicetac-v2','¿Cuál es el impacto en pesos para Funza a Bogotá en el simulador reducido, vehículo 2, escenario combinado?','+$ 48.856'],
  ['sicetac-horas','¿Cuánto sube por viaje de Buenaventura a Bogotá vía Alto de Letras en C3S3 al pasar de 288 a 230 horas?','$\xa0511.741'],
  ['impacto-horas-operativas-288-230','¿Qué impacto porcentual tiene pasar de 288 a 230 horas en un camión 2 de 0 a 50 km?','20%']
];
(async()=>{
  const verificada=await cargar(d);
  assert(verificada);
  const b=motor(verificada,d.built);
  assert.equal(b.muestras.size,Object.keys(s.tables).length);
  const catalogoRutas=b.ask('¿Cuántas rutas tiene el catálogo SICETAC?');
  assert.equal(catalogoRutas.value,d.profile.origins.all.count);
  assert.equal(catalogoRutas.sources[0].url,b.urls(perfil)+'#kpiRutas');
  assert(b.ask('¿Qué reportes hay?').library);
  const incompleta=b.ask('¿Cuántas toneladas salieron por Calle 13 en noviembre de 2026 solamente?');
  retirar(incompleta);
  assert.equal(incompleta.sources[0].key,'access');
  if(d.portTons?.['11001000-13001000']){
    const ambos=b.ask('¿Cuántas toneladas se movieron entre Bogotá y Cartagena en ambos sentidos en '+d.cut.slice(0,4)+'?');
    assert.equal(ambos.value,Math.round(d.portTons['11001000-13001000'][1]));
    assert(ambos.context.both&&ambos.sources[0].url.endsWith('#corridorSelect'));
    retirar(b.ask('¿Cuántas toneladas de café se movieron entre Bogotá y Cartagena en ambos sentidos?'));
  }
  for(const [p,serie] of Object.entries(d.capBases||{})){
    const valores=serie['PUERTO CARRENO'];
    if(!valores)continue;
    const mes=Object.keys(valores).sort().at(-1);
    const r=b.ask('¿Cuál es el índice SICETAC de Puerto Carreño en '+b.date(mes)+' con base '+b.date(p)+'?');
    assert.equal(r.value,valores[mes]);
    assert.equal(r.context.base,p);
    assert.equal(vista(r.recorrido[0],r.context,d).campos[1][1][0],r.context.baseLabel);
  }
  retirar(b.ask('Índice SICETAC de Puerto Carreño en diciembre de 2026 con base febrero de 2018'));
  let libres=0;
  for(const [k,q,expected] of casos){
    // Las cifras literales son controles históricos, nunca condiciones para otro corte.
    if(!s.tables[k]||firma(s.tables[k].files)!==firma(siempre[k].files))continue;
    const r=b.ask(q,{},k);
    assert.equal(r.cell,expected,q);
    assert(r.localView&&r.label&&r.sources[0].url.endsWith('#'+s.tables[k].anchor),q);
    retirar(b.ask(q.replace('?',' en 2018?'),{},k));
    libres++;
  }
  const k=Object.keys(s.tables)[0];
  if(k){
    for(const alterar of [t=>t.rows[0][1]='999',t=>t.filters.otra='1',t=>t.period='202701',
                          t=>t.anchor='otra',t=>t.files['index.html']='0'.repeat(64),t=>t.dates=['202401']]){
      const corrupta=structuredClone(d);
      alterar(corrupta.samples.tables[k]);
      const editada=await cargar(corrupta);
      assert(editada&&!editada.reports[k].tableDigest);
      assert.equal(motor(editada,d.built).muestras.size,b.muestras.size-1);
    }
    const vieja=catalogo();
    vieja.get(d.reports[k].id).updated='2001-01-01';
    assert.equal(await cargar(d,vieja),null);
  }
  if(s.tables[km]){
    // Nueva edición completa sin reempaquetar el JS ni reimportar el catálogo del productor.
    const nueva=structuredClone(d),f=nueva.reports[km],t=nueva.samples.tables[km];
    const año=String(+t.dates.at(-1).slice(0,4)+1);
    t.dates=[String(+año-1)+'12',año+'01'];
    f.updated=t.updated=nueva.built=año+'-01-10';
    f.metadata.period=t.period=t.dates.join('–');
    f.metadata.filters.comparison=t.applied.comparison='acumulado_'+año;
    t.rows[0][1]='7,11%\n123 rutas · km prom. 29';
    f.metadata.files['index.html']=t.files['index.html']=hash('nueva');
    t.proof=hash('otra edición');
    delete t.digest;
    f.tableDigest=t.digest=firma(t);
    delete f.metadata.proof;
    f.metadata.proof=firma(f);
    nueva.samples.index=firma(Object.fromEntries(Object.entries(nueva.reports).map(([id,r])=>[id,r.metadata.proof])));
    // La ficha y la muestra se renuevan en la misma operación de extracción.
    const ficha=nueva.knowledge.cards[f.id];
    Object.assign(ficha,{updated:f.updated,period:f.metadata.period,edition:f.metadata.proof,files:f.metadata.files});
    delete ficha.proof;
    ficha.proof=firma([ficha.mode==='dictionary'?nueva.knowledge.files:{},ficha]);
    const publico=catalogo();publico.set(f.id,{...f});
    const fresca=await cargar(nueva,publico);
    const otro=motor(fresca,nueva.built);
    const q=otro.example[km][0];
    assert(q.includes(año)&&otro.ask(q).label.includes('Enero de '+año));
    assert.equal(otro.ask(q).cell,'7,11%');
    retirar(otro.ask(b.example[km][0]));
  }
  console.log('Metadatos verificados',JSON.stringify({archivos,reportes:Object.keys(d.reports).length,libres}));
})().catch(e=>{console.error(e);process.exitCode=1});
