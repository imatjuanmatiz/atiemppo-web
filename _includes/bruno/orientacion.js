/* El servicio solo sugiere uno o dos identificadores. Cuantías, enlaces, pasos,
   datos de contacto y envío pertenecen a rutas locales independientes. */
function orientacionBruno(motor,datos,post=fetch) {
  const {etiquetas,preparar,profundizar,pistas}=(typeof temasBruno==='function'?temasBruno:require('./temas.js'))();
  const servicio='https://dlbgnjblpdmnqrxuiaeh.supabase.co/functions/v1/bruno-reportes';
  const memoria=new Map();
  const activo=k=>typeof k==='string' && Object.hasOwn(etiquetas,k) && Object.hasOwn(datos.reports,k);
  function decidir(q,r) {
    if(motor.soloCatalogo || r.soloSolicitud || r.library || r.verifiedValue || r.showProof ||
       r.choices || !['aclarar','orientacion','sin_dato'].includes(r.kind))return '';
    if(r.sources[0]?.key&&datos.reports[r.sources[0].key]?.soloFicha)return '';
    const t=preparar(q);
    if(!t || /\d{3,}/.test(q.replace(/\b(?:288|230|20\d\d)\b/g,'')))return '';
    const complejo=profundizar(t) && /\b(cruzar|relacion\w*|compar\w*|combinar|diferenci\w*|entre|ambos|contra|vs|separar)\b/.test(t);
    if(r.kind==='sin_dato' && (!complejo||!pistas(t).length||!/(?:todos esos filtros|promedio por viaje)/.test(r.body)))return '';
    if(r.kind==='orientacion'&&!r.busqueda&&r.sources.filter(s=>s.key).length>=2)return '';
    if(r.kind==='aclarar' && (r.context?.pending||r.next?.length&&!/^(¿Qué quieres consultar|¿Qué serie te interesa)/.test(r.title))&&!complejo)return '';
    if(r.kind==='orientacion' && !r.busqueda && !complejo)return '';
    if(r.busqueda && r.sources.length===1 && !complejo && !/\b(despachos?|facturacion|flujo|trafico|balance|capacidad|costos?|camion\w*)\b/.test(t))return '';
    return t;
  }
  async function plan(temas,signal) {
    if(memoria.has(temas))return {...memoria.get(temas),cache:true};
    const pedir=async(body)=>{
      const resp=await post(servicio,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
        cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
      if(!resp.ok)throw Error();
      const texto=await resp.text();
      if(texto.length>800)throw Error();
      return JSON.parse(texto);
    };
    const {pase}=await pedir({temas});
    if(typeof pase!=='string'||!/^\d{8,10}\.[0-9a-f]{64}$/.test(pase))return null;
    const x=await pedir({temas,pase});
    if(!x||!['luna','decisions'].includes(x.via)||!Array.isArray(x.fuentes)||
       !x.fuentes.every(activo)||x.fuentes.length!==new Set(x.fuentes).size ||
       x.fuentes.length!==({orientar:1,comparar:2,aclarar:0})[x.accion])return null;
    const r={fuentes:x.fuentes,via:x.via,cache:x.cache===true};
    if(memoria.size>=40)memoria.delete(memoria.keys().next().value);
    memoria.set(temas,r);
    return r;
  }
  function unir(keys){
    const par=(a,b)=>keys.includes(a)&&keys.includes(b);
    if(par('top','ports'))return 'El Top 50 cuenta todos los viajes del trayecto. El informe de puertos exige un pago positivo. Para comparar, elige el mismo sentido y el mismo período.';
    if(par('score','sice'))return 'En el RNDC puedes revisar lo que se pagó y cuánta carga se movilizó. El índice SICE-TAC sigue el cambio de un costo de referencia. Compara las variaciones del mismo período, sin equiparar pesos con puntos del índice.';
    if(par('acpm','diesel'))return 'La serie del ACPM muestra precios observados por galón. El simulador calcula cuánto cambiaría el costo de una ruta si el galón subiera. Revisa la fecha de referencia antes de comparar.';
    if(par('access','balance'))return 'En accesos se distinguen entradas, salidas y pasos probables por Bogotá. En cargues y descargues se cuentan los manifiestos según origen y destino. Compara el territorio y el tipo de movimiento antes de usar las cifras.';
    return keys.map(k=>datos.reports[k].help).join(' ');
  }
  function dosFuentes(keys){
    const ayuda=motor.orientar(keys);
    ayuda.title='Consulta estos dos reportes';
    ayuda.body=unir(keys);ayuda.note='Comprueba el período, los filtros y la unidad de cada indicador.';
    ayuda.context={refs:keys,titulo:ayuda.title,proof:ayuda.body};
    ayuda.next=keys.map(k=>motor.example[k]?.[0]).filter(Boolean).slice(0,2);
    if(keys.includes('score')&&keys.includes('sice')){
      ayuda.title='Pagos del RNDC y costos del SICE-TAC';
      ayuda.note='Revisa las variaciones de cada serie por separado.';
      ayuda.body='El RNDC suma los pagos declarados en el período. El SICE-TAC mide cómo cambia el costo de referencia. Para contrastarlos, usa el mismo mes en ambos reportes.';
      ayuda.context.proof=ayuda.body;
      const p=motor.latest(datos.sice)<datos.cut?motor.latest(datos.sice):datos.cut;
      ayuda.next=[`Valor pagado intermunicipal en ${motor.date(p)}`,`Índice SICE-TAC nacional de ${motor.date(p)}`];
      const indice=motor.ask(ayuda.next[1]);
      if(indice.kind==='indice'&&indice.recorrido?.[0]?.key==='sice')ayuda.recorrido=ayuda.recorrido.map(x=>x.key==='sice'?indice.recorrido[0]:x);
    }
    return ayuda;
  }
  function aclarar(base){
    if(!base.busqueda && base.kind!=='sin_dato')return base;
    if(base.kind==='sin_dato')return base;
    return {kind:'aclarar',title:'¿Qué dato quieres encontrar?',
      body:'Dime el indicador y, si aplica, la ciudad o el trayecto. Por ejemplo, puedes preguntar por las toneladas que salieron de Bogotá.',
      sources:[],next:['¿Qué reportes hay?','¿Cuántas toneladas salieron de Bogotá?']};
  }
  async function mejorar(t,base,signal){
    const estimadas=pistas(t).filter(activo);
    let r=null;
    try {r=await plan(t,signal)}catch{ /* La biblioteca sigue disponible sin conexión a la IA. */ }
    const match=(a,b)=>estimadas.includes(a)&&estimadas.includes(b);
    const pareja=profundizar(t)&&[['score','sice'],['top','ports'],['acpm','diesel'],['access','balance']].find(pair=>match(...pair));
    const keys=pareja|| (r?.fuentes.length?r.fuentes:estimadas.length===1?estimadas:[]);
    if(!keys.length){
      if(!r && base.busqueda && base.sources.length===1)return base;
      return aclarar(base);
    }
    const ayuda=keys.length===2?dosFuentes(keys):motor.orientar(keys);
    if(base.kind==='sin_dato'&&!pareja)return {...base,sources:ayuda.sources,recorrido:ayuda.recorrido};
    if(r?.fuentes.length&&!keys.some(k=>!r.fuentes.includes(k)))ayuda.via=r.cache?'cache':r.via;
    return ayuda;
  }
  return {decidir,mejorar};
}
if(typeof module!=='undefined'&&module.exports)module.exports=orientacionBruno;
