/* Regresión sobre el catálogo del checkout. Las fechas y conteos de una edición
   particular solo se exigen si se pide explícitamente esa prueba histórica. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const raiz=path.resolve(__dirname,'../..');
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),g=d.knowledge;
const cargar=require('../../_includes/bruno/fuentes.js').cargarEdicion;
const motor=require('../../_includes/bruno/motor.js');
const orientar=require('../../_includes/bruno/orientacion.js');
const {ofrecer}=require('../../_includes/bruno/experiencia.js')();
const base='https://atiemppo.com/reportes/',presupuesto='presupuesto-transporte-2027';
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const leer=(id,nombre)=>path.join(raiz,'reportes',id,nombre);
const filas=JSON.parse(execFileSync('python3',['-IB','-c',[
  'import sys,json','sys.path.insert(0,"scripts/bruno")','import extraer',
  'print(json.dumps(extraer.yaml_catalogo(open("_data/reportes.yml",encoding="utf8").read()), default=str))'
].join('\n')],{cwd:raiz,encoding:'utf8'}));
const catalogo=()=>new Map(filas.filter(f=>f?.url?.match(/^\/reportes\/[a-z0-9-]+\/$/)).map(f=>{
  const id=f.url.split('/')[2];
  return [id,{id,name:f.title,description:f.description,help:f.description,updated:f.updated_at}];
}));
async function abrir(json=d,cat=catalogo()){
  const datos=await cargar(cat,async()=>Response.json(json));
  assert(datos);
  const b=motor(datos,d.built);
  const o=orientar(b,datos,()=>assert.fail('La lectura no requiere red'));
  function local(q,estado={},k='score'){
    const r=b.ask(q,estado,k);
    assert.equal(o.decidir(q,r),'',q);
    assert(!ofrecer(r),q);
    assert(r.sources.length&&r.sources.every(s=>s.url.startsWith(base)),q);
    return r;
  }
  return {b,local,datos};
}
async function pruebas(){
  assert.equal(g.version,1);
  const {datos,local,b}=await abrir();
  const cat=catalogo();
  let metodos=0;
  for(const [id,f] of cat){
    const c=g.cards[id];
    if(!c){assert(g.issues.some(x=>x.id===id||x.reason==='ruta_fuera_del_catalogo'));continue}
    assert.equal(c.id,id);
    assert.equal(c.updated,f.updated);
    if(c.mode==='review'){
      assert(!datos.knowledge.cards[id]);
      assert(g.issues.some(x=>x.id===id));
      continue;
    }
    const verificada=datos.knowledge.cards[id];
    assert.deepEqual(verificada,c,id);
    for(const [nombre,hash] of Object.entries(c.files))assert.equal(sha(leer(id,nombre)),hash);
    const r=datos.reports[c.key];
    if(r.soloFicha){
      assert.equal(c.edition,null);
      assert(!r.metadata&&!r.tableDigest);
    }else{
      assert.equal(c.edition,r.metadata.proof);
      assert.equal(c.period,r.metadata.period??null);
    }
    // El contexto del selector evita adivinar entre títulos parecidos.
    const m=local('¿Cuál es la metodología de este reporte?',{},c.key);
    assert.equal(m.value,undefined);
    assert.equal(m.sources[0].key,c.key,id);
    if(c.mode==='catalog'){assert.match(m.body,/metodología verificada/);continue}
    metodos++;
    assert.equal(m.body,c.method);
    if(c.period)assert(m.label.startsWith('Corte · '),id);
    else assert.match(m.label,/Sin corte/);
    if(c.unit)assert(m.details.some(([k,v])=>k==='Unidad'&&v===c.unit),id);
    const destino=c.mode==='dictionary'?base+'definiciones/#'+id:base+id+'/report.md';
    assert(m.sources.some(x=>x.url===destino),id);
    if(c.mode==='report')assert(c.files['report.md']);
    if(c.anchor)assert(fs.readFileSync(leer(id,'index.html'),'utf8').includes('id="'+c.anchor+'"'));
  }
  for(const [nombre,hash] of Object.entries(g.files))assert.equal(sha(leer('definiciones',nombre)),hash);
  assert.equal(datos.knowledge.terms.length,g.terms.length);
  for(const t of g.terms){
    const x=local('¿Qué significa '+t.name+'?');
    assert.equal(x.body,t.text);assert.equal(x.value,undefined);
    assert.equal(x.sources[0].url,base+'definiciones/#diccionario');
    assert.deepEqual(local('¿Y la fuente?',x.context).sources,x.sources);
  }
  for(const q of ['¿Qué ruta me recomiendas para reducir mis costos?', '¿Debo subir mis tarifas un 10 %?',
    '¿Qué hago si no consigo carga de retorno?', '¿Qué estrategia me sugieres?', '¿Qué tarifa cobro?']){
    const r=local(q);assert.equal(r.kind,'limite');assert.equal(r.value,undefined);
  }
  const solicitud='¿Cuántos viajes intermunicipales hubo en '+b.date(d.cut)+'?';
  const mixta=local(solicitud+' ¿Debo subir mis tarifas?');
  assert.equal(mixta.value,d.activity.inter[d.cut][0]);assert.match(mixta.note,/queda en tus manos/);
  const sinDato=local('¿Qué significa el término fuera del catálogo?');
  assert.equal(sinDato.kind,'aclarar');assert.equal(sinDato.value,undefined);
  const fecha='enero de 2098';
  const fuera=local('Quiero comparar los pagos del RNDC con los costos SICE-TAC en '+fecha);
  assert.equal(fuera.value,undefined);assert(!fuera.details);
  const cruce=local('Quiero comparar los pagos del RNDC con los costos SICE-TAC');
  assert.deepEqual(cruce.sources.map(x=>x.key),['score','sice']);
  const ultimo=Object.keys(d.sice).filter(p=>d.activity.inter[p]?.[2]!=null).sort().at(-1);
  if(ultimo){
    assert.equal(cruce.context.cruce,ultimo);assert(cruce.label.includes(b.date(ultimo)));
    assert.equal(cruce.details.length,2);
    assert(cruce.recorrido.some(x=>x.url.endsWith('#indice')));
  }
  const primero=g.terms[0],segundo=g.terms[1];
  if(primero&&segundo){
    const copia=structuredClone(d);
    copia.knowledge.terms[0].text='Texto ajeno a la fuente';
    const parcial=await abrir(copia);
    assert.equal(parcial.local('¿Qué significa '+primero.name+'?').kind,'aclarar');
    assert.equal(parcial.local('¿Qué significa '+segundo.name+'?').body,segundo.text);
    assert.equal(parcial.local(solicitud).value,d.activity.inter[d.cut][0]);
  }
  const score=d.reports.score.id;
  for(const editar of [c=>delete c[score],c=>c[score].period='209809',c=>c[score].edition='0'.repeat(64),
    c=>c[score].files['index.html']='9'.repeat(64),c=>c[score].method='Texto incorrecto']){
    const copia=structuredClone(d);
    editar(copia.knowledge.cards);
    const parcial=await abrir(copia);
    assert(parcial.datos.reports.score.enRevision);
    assert.equal(parcial.local(solicitud).value,undefined);
    assert.equal(parcial.local('¿Qué mide este reporte?').kind,'sin_dato');
    assert.equal(parcial.local('¿Cuántos viajes hubo de Bogotá a Bogotá en el Top 50?').value,d.top['11001000-11001000'][3]);
  }
  const siguiente=catalogo();
  siguiente.get(score).updated='2098-01-01';
  const transicion=await abrir(d,siguiente);
  assert.equal(transicion.local(solicitud).value,undefined);
  assert.equal(transicion.local('¿Cuántos viajes hubo de Bogotá a Bogotá en el Top 50?').value,d.top['11001000-11001000'][3]);
  assert.equal((await abrir()).local(solicitud).value,d.activity.inter[d.cut][0]);
  const a=structuredClone(d),nuevo='rutas-de-ensayo',altas=catalogo();
  const f={id:nuevo,name:'Rutas de ensayo',description:'Visor territorial.',updated:d.built};
  altas.set(nuevo,{...f,help:f.description});
  const sinFicha=await abrir(a,altas);
  assert.equal(sinFicha.local('¿Cuántos viajes hay en el reporte Rutas de ensayo?').value,undefined);
  assert.equal(sinFicha.local('¿Cuántas toneladas muestra este reporte?',{},nuevo).value,undefined);
  assert.equal(sinFicha.local(solicitud).value,d.activity.inter[d.cut][0]);
  if(process.argv.includes('--corte-20261228')){
    assert.equal(cat.size,20);assert.equal(metodos,20);assert.equal(g.terms.length,16);
    assert.deepEqual(g.issues,[]);
    for(const c of Object.values(g.cards)){
      for(const q of [c.id,'¿Cuál es la metodología de '+c.name+'?','¿Qué mide el reporte '+c.name+'?'])
        assert.equal(local(q).body,c.method,q);
    }
    for(const [q,re] of [
      ['¿Qué es el valor en plaza?',/Estimación del pago típico de mercado/],
      ['¿Qué es el RNDC?',/Registro Nacional de Despachos de Carga/],
      ['¿Qué significa SICE-TAC?',/Sistema de Información de Costos Eficientes/],
      ['¿Qué es un viaje intermunicipal?',/municipio de origen.*municipio de destino/],
      ['¿Qué significa el índice de cargue y descargue?',/cargues divididos entre descargues.*cero descargues/],
      ['¿Qué es un viaje con pago?',/excluyen los de valor cero/],
      ['¿Qué significa 3S3?',/Tractocamión de 3 ejes.*de 3 ejes/],
      ['¿Cómo se calcula el pago por tonelada?',/valor pagado entre las toneladas/],
      ['¿Qué significa OD?',/Ruta ordenada origen/],['¿Qué significa rutasid?',/variantes/],
      ['Define el valor pagado',/pesos colombianos/],['¿Qué es el ACPM?',/diésel/]
    ])assert.match(local(q).body,re,q);
    assert.match(local('¿Qué es un manifiesto de carga?').body,/No encontré una definición formal/);
    assert(local('¿Dónde veo el presupuesto de transporte 2027?').sources[0].url.endsWith(presupuesto+'/#simular'));
    const p=local('¿Cómo se calcula el presupuesto de transporte 2027?');
    assert(p.label.includes('RNDC enero de 2026–noviembre de 2026')&&p.label.includes('1 de diciembre de 2026'));
    assert.equal(p.value,undefined);
    assert.equal(local('¿Qué significa 3S3?').sources[0].url,base+score+'/#config');
    assert.deepEqual(local('¿Cuál es el corte del RNDC?').details.map(x=>x[1]),['noviembre de 2026','octubre de 2026']);
    const diesel=local('¿Cuál es la metodología del reporte Diésel?');
    assert.equal(diesel.sources[0].key,'diesel');
    assert.match(diesel.label,/SICE-TAC 1 de diciembre de 2026.*RNDC agosto de 2026–octubre de 2026/);
    assert.equal(local('¿Cuál es el corte de este reporte?',{},'access').sources[0].key,'access');
    assert.equal(local('¿Qué reporte me recomiendas para los costos de transporte?').sources[0].key,'sice');
    assert.equal(local('¿Qué significa la sigla RNDC?').title,'RNDC');
    assert.equal(local('¿Cuántos viajes hubo en enero de 2028?').value,undefined);
    assert.equal(local('¿Qué significa un viaje con pago en el reporte Top 50 rutas RNDC?').kind,'aclarar');
    assert.equal(local('¿Qué significa el RNDC y qué ruta me recomiendas?').title,'RNDC');
    assert(!local('¿Qué es el RNDC y cuál es el correo del cliente?').body.includes('Registro Nacional'));
  }
  console.log('Lecturas locales comprobadas',JSON.stringify({terminos:g.terms.length,fichas:cat.size,metodos,avisos:g.issues.length}));
}
pruebas().catch(error=>{console.error(error);process.exitCode=1});
