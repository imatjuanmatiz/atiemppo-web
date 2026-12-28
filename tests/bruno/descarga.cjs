/* El botón y el motor comparten descarga. No se envía ninguna petición real. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const recursos=require('../../_includes/bruno/descarga.js');
const {cargarEdicion}=require('../../_includes/bruno/fuentes.js');
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const catalogo=new Map(Object.values(d.reports).map(f=>[f.id,{...f}]));
catalogo.revision=String(Date.parse(d.built+'T12:00:00Z')/1000);
const anterior=structuredClone(d);
anterior.built='2000-01-01';
async function probar(){
  const llamadas=[];
  const lectura=async(url,opciones)=>{
    llamadas.push({url,opciones});
    return Response.json(d);
  };
  const {lugares,descargar}=recursos(catalogo.revision,lectura);
  assert.equal(llamadas.length,0);
  assert(lugares[0].endsWith('/bruno-datos-publicos/datos.json?web='+catalogo.revision));
  const adelanto=descargar(lugares[0]);
  assert.equal(llamadas.length,1);
  const edicion=await cargarEdicion(catalogo,lectura,adelanto);
  assert.equal(edicion.cut,d.cut);assert.equal(llamadas.length,1);
  const {opciones}=llamadas[0];
  assert.equal(opciones.credentials,'omit');assert.equal(opciones.redirect,'error');
  assert.equal(opciones.referrerPolicy,'no-referrer');
  assert(!opciones.body&&!opciones.headers);
  const retrasa=recursos(catalogo.revision,(_,op)=>new Promise((ok,error)=>
    op.signal.addEventListener('abort',()=>error(Error('se canceló')))));
  const pendiente=retrasa.descargar(lugares[0]);pendiente.cancelar();
  assert.equal(await pendiente.texto,undefined);
  for(const mala of [new Response('{'),Response.json({estado:'en_revision'}),new Response('1'.repeat(1800001)),
      new Response('{}',{headers:{'Content-Length':'1900000'}})]){
    let n=0;
    const r=await cargarEdicion(catalogo,async()=>++n===1?mala:Response.json(d));
    assert.equal(r,null);assert.equal(n,1);
  }
  for(const copia of [d,anterior]){
    const urls=[];
    const r=await cargarEdicion(catalogo,async url=>{
      urls.push(url);if(url===lugares[0])return new Response('',{status:503});
      return Response.json(copia);
    });
    assert.deepEqual(urls,lugares);
    assert.equal(r?.cut,copia===d?d.cut:undefined);
  }
  // No aceptar una copia estática aunque sea válida si se compiló una web posterior.
  const reciente=new Map(catalogo);
  reciente.revision=String(+catalogo.revision+86400);
  const vieja=await cargarEdicion(reciente,async url=>url.startsWith('/')?Response.json(d):Promise.reject(Error('sin red')));
  assert.equal(vieja,null);
  global.location={hostname:'127.0.0.1'};
  try{
    const local=recursos(catalogo.revision,lectura);
    assert.deepEqual(local.lugares,['/assets/datos/bruno.json']);
    const r=await cargarEdicion(catalogo,lectura,local.descargar(local.lugares[0]));
    assert.equal(r.cut,d.cut);assert.equal(llamadas.length,2);
  }finally{delete global.location}
  console.log('Apertura sin descarga duplicada, cancelación, respaldo y rechazo de ediciones obsoletas verificados.');
}
probar().catch(error=>{console.error(error);process.exitCode=1});
