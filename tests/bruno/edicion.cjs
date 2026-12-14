/* Edición variable. Sin API ni formularios. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const base='../../_includes/bruno/';
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const b=require(base+'motor.js')(d,d.built);
const f=require(base+'fuentes.js'),temas=require(base+'temas.js')();
const catalogo=new Map(Object.values(d.reports).map(r=>[r.id,r]));
assert(f.coincideEdicion(d,catalogo));
assert.deepEqual(Object.keys(temas.etiquetas).sort(),Object.keys(d.reports).sort());
for(const [k,r] of Object.entries(d.reports)){
  assert.equal(b.reportKey(r.id),k);
  assert.equal(b.source(k).url,'https://atiemppo.com/reportes/'+r.id+'/');
  const x=b.orientar([k]);
  assert(x.recorrido?.[0].url.startsWith(b.source(k).url+'#'),k);
  assert(x.recorrido[0].help);
}
const total=b.ask('¿Cuántos viajes intermunicipales hubo en '+b.date(d.cut)+'?');
assert.equal(total.value,d.activity.inter[d.cut][0]);
const ruta=d.top['11001000-13001000'],puerto=d.ports['11001000-13001000'];
if(ruta&&puerto){
  const ida=b.ask('¿Cuántos viajes hubo de Bogotá a Cartagena?');
  assert.equal(ida.value,ruta[3]);
  const pagados=b.ask('¿Cuántos fueron pagados?',ida.context);
  assert.equal(pagados.value,puerto[3]);
  assert.match(b.ask('¿Dónde verifico ese valor?',pagados.context).recorrido[0].url,/#corridorSelect$/);
}
for (const q of ['¿Viajes de carga aérea?','¿Cuánto movió el ferrocarril en 2026?','Quiero un informe sobre transporte fluvial']){
  const r=b.ask(q); assert.equal(r.kind,'sin_dato');assert.equal(r.value,undefined);
}
const marca=d.reports.top.updated;
d.reports.top={...d.reports.top,updated:'2000-01-01'};
assert(!f.coincideEdicion(d,catalogo));
d.reports.top.updated=marca;
assert(f.coincideEdicion(d,catalogo));
catalogo.delete(d.reports.top.id);
assert(!f.coincideEdicion(d,catalogo));
assert.equal(f.soloCatalogo(catalogo).reports.top,undefined);
console.log('Corte, enlaces, fuentes y suspensión de cifras verificados.');
