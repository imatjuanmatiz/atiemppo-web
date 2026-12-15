/* El servicio solo sugiere uno o dos identificadores. Cuantías, enlaces, pasos,
   datos de contacto y envío pertenecen a rutas locales independientes. */
function orientacionBruno(motor,datos,post=fetch) {
  const {etiquetas,preparar,profundizar,pistas}=(typeof temasBruno==='function'?temasBruno:require('./temas.js'))();
  const servicio='https://dlbgnjblpdmnqrxuiaeh.supabase.co/functions/v1/bruno-reportes';
  const memoria=new Map();
  const activo=k=>typeof k==='string' && Object.hasOwn(etiquetas,k) && Object.hasOwn(datos.reports,k);
  function decidir(q,r) {
    if(motor.soloCatalogo || r.localView || r.soloSolicitud || r.library || r.verifiedValue || r.showProof ||
       r.choices || !['aclarar','orientacion','sin_dato'].includes(r.kind))return '';
    if(r.sources[0]?.key&&datos.reports[r.sources[0].key]?.soloFicha)return '';
    const t=preparar(q.replace(/\b(cruza|cruzan|cruzo|cruce|cruzamos|cruzando)\b/gi,'cruzar')
      .replace(/\b(kilómetro|kilometro)\b/gi,'kilometros'));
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
    const inicio=Date.now();
    const {pase}=await pedir({temas});
    if(Date.now()-inicio>4000||signal?.aborted)return null;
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
  function dosFuentes(keys,pregunta){
    const ayuda=motor.orientar(keys);
    ayuda.title='Consulta estos dos reportes';
    ayuda.body=unir(keys);ayuda.note='Comprueba el período, los filtros y la unidad de cada indicador.';
    ayuda.context={refs:keys,titulo:ayuda.title,proof:ayuda.body};
    ayuda.next=keys.map(k=>motor.example[k]?.[0]).filter(Boolean).slice(0,2);
    if(keys.includes('score')&&keys.includes('sice')){
      ayuda.title='Pagos del RNDC y costos del SICE-TAC';
      ayuda.note='Revisa las variaciones de cada serie por separado.';
      ayuda.body='El RNDC suma los pagos declarados en el período. El SICE-TAC mide cómo cambia el costo de referencia. Para contrastarlos, usa el mismo mes en ambos reportes.';
      const comunes=Object.keys(datos.sice).filter(p=>datos.activity.inter[p]?.[2]!=null).sort();
      const ultimo=comunes.at(-1);
      if(!ultimo)return ayuda;
      const q=(pregunta||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
      const t=motor.dates(q,ultimo,{},false);
      const elegido=t?.explicit&&comunes.includes(t.p)&&motor.months.some(m=>q.split(' ').includes(m));
      const p=elegido?t.p:ultimo;
      ayuda.next=[`Valor pagado intermunicipal en ${motor.date(p)}`,`Índice SICE-TAC nacional de ${motor.date(p)}`];
      const [pago,indice]=ayuda.next.map(pr=>motor.ask(pr));
      ayuda.context={...ayuda.context,titulo:ayuda.title,proof:ayuda.body,cruce:p};
      if(indice.kind==='indice'&&pago.kind==='observado'){
        ayuda.recorrido=[...pago.recorrido,...indice.recorrido];
        ayuda.label=`Ejemplo nacional · ${motor.date(p)}`;
        ayuda.details=[['Pagos intermunicipales',pago.title],['Índice de costos',indice.title]];
        ayuda.note=`El índice toma ${motor.date(datos.base)} como base 100. El pago es la suma del mes, no una tarifa por viaje.`;
        if(t?.explicit&&!elegido)ayuda.label=`Último mes común disponible · ${motor.date(p)}`;
      }
    }
    return ayuda;
  }
  function aclarar(base){
    if(!base.busqueda||base.kind==='sin_dato')return base;
    return {kind:'aclarar',title:'¿Qué dato quieres encontrar?',
      body:'Dime el indicador y, si aplica, la ciudad o el trayecto. Por ejemplo, puedes preguntar por las toneladas que salieron de Bogotá.',
      sources:[],next:['¿Qué reportes hay?','¿Cuántas toneladas salieron de Bogotá?']};
  }
  async function mejorar(t,base,signal,pregunta){
    const estimadas=pistas(t).filter(activo);
    const match=(a,b)=>estimadas.includes(a)&&estimadas.includes(b);
    const pareja=profundizar(t)&&[['score','sice'],['top','ports'],['acpm','diesel'],['access','balance']].find(pair=>match(...pair));
    // Los cruces ya resueltos por dos señales inequívocas no consumen tokens.
    if(pareja && estimadas.length===2)return dosFuentes(pareja,pregunta);
    let r=null;
    let espera;
    try {
      // La lectura sugerida puede quedar en caché. No se demora más la respuesta del visitante.
      r=await Promise.race([plan(t,signal),new Promise(resolve=>{espera=setTimeout(()=>resolve(null),4400)})]);
    }catch{ /* El catálogo sigue disponible sin la nube. */ }
    finally{clearTimeout(espera)}
    const keys=pareja|| (r?.fuentes.length?r.fuentes:estimadas.length===1?estimadas:[]);
    if(!keys.length){
      if(!r && base.busqueda && base.sources.length===1)return base;
      return aclarar(base);
    }
    const ayuda=keys.length===2?dosFuentes(keys,pregunta):motor.orientar(keys);
    if(base.kind==='sin_dato'&&!pareja)return {...base,sources:ayuda.sources,recorrido:ayuda.recorrido};
    if(r?.fuentes.length&&!keys.some(k=>!r.fuentes.includes(k)))ayuda.via=r.cache?'cache':r.via;
    return ayuda;
  }
  return {decidir,mejorar};
}
if(typeof module!=='undefined'&&module.exports)module.exports=orientacionBruno;
