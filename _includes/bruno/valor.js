/* Búsqueda inversa de coincidencias observadas. No deduce un reporte a partir
   de la magnitud ni presenta valores cercanos como idénticos. */
function buscadorDeValores({d,num,norm,date,when,seq,temporal,places,comprensible,dataFor,aggregate,byCode,labelRoute,answer,clarify,missing,metricNames,kindNames,current,prior,windowName,route,national,price,vistas}) {
  let tabla;
  function indexar(){
    const index=new Map();
    function add(v,dec,key,label,run,scope,filter={}) {
      if(!Number.isFinite(v)||v<0)return;
      const token=Number(v.toFixed(dec));
      const candidates=index.get(token)||[];
      candidates.push({key,label,run,scope,...filter});index.set(token,candidates);
    }
    for(const p of Object.keys(d.activity.inter)){
      for(const scope of ['inter','all','urban']){
        const row=dataFor(p,scope);if(!row)continue;
        for(const m of [0,1,2,3]){
          const from=m===3||scope!=='inter'?'sice':'score';
          const append=(v,a)=>add(v,m===1?1:0,from,`${metricNames[m]} · ${kindNames[scope]} · ${when(a,p)}`,()=>national(a===p?date(p):when(a,p).replace('–',' a '),{},m,scope),scope,{p,a,m});
          append(row[m],p);
          if(p.endsWith(d.cut.slice(4)))append(aggregate(p.slice(0,4)+'01',p,scope,m),p.slice(0,4)+'01');
        }
      }
    }
    for(const [pair,rec] of Object.entries(d.top)){
      for(const m of [0,1]){
        const j=3,year=current;
        const query=`${metricNames[m]} de ${labelRoute(pair)} en ${year}`;
        add(Math.round(rec[j+m]),0, 'top',query,()=>route(String(year),{},pair,m),'total',{year,m,pair});
      }
    }
    for(const [pair,rec] of Object.entries(d.ports)){
      for(const [j,year] of [[0,prior],[3,current]])for(const m of [0,1,2]){
        // Si ambas fuentes repiten las mismas toneladas, priorizar la tabla de ranking.
        if(m===1&&d.top[pair])continue;
        const query=`${m===0?'viajes pagados':metricNames[m]} de ${labelRoute(pair)} en ${year}`;
        add(rec[j+m],m===1?1:0,'ports',query,()=>route(year+' con pago',{},pair,m),'paid',{year,m,pair});
      }
    }
    for(const [p,v] of Object.entries(d.acpm))add(v,0,'acpm','Precio del ACPM en '+date(p),()=>price(date(p),{},'price'),'acpm',{p});
    for(const [p,v] of Object.entries(d.sice))add(v,2,'sice','Índice nacional de '+date(p),()=>price(date(p),{},'index'),'indice',{p});
    vistas.indexar(add);
    return index;
  }
  const locator=/\b(donde|en cual|(?:en )?(?:que|cual) (?:reporte|tablero|informe|grafico|parte)|fuente|(?:comprob|comprueb)\w*|verific\w*|encontrar|aparece\w*|buscar|ubicar|busco|me (?:dijeron|dicen|pasaron)|de que reporte|encontre|segun que|respalda\w*|que (?:reporte|informe) (?:habla|tiene|explica|muestra))\b/;
  return function localizar(raw,q,s){
    if(!locator.test(q)&&!/^[$\s]*[\d.,]+\s*(?:viajes|por gal[oó]n|puntos|toneladas)?$/i.test(raw.trim()))return null;
    const nums=raw.match(/\d+(?:[.,]\d+)*/g)||[];
    const vals=nums.filter(n=>!/^((?:19|20|21)\d{2}|50|230|288|100|75)$/.test(n)&&(/\d{4}/.test(n)||/[\d][.,]\d{2,3}/.test(n)));
    if(!vals.length){
      if(/\b(?:valor|cifra|dato) (?:de )?\d{1,3}\b/.test(q)&&!/\b(horas|kilometros|km)\b/.test(q))return clarify('¿De qué indicador se trata?','Dime si son viajes, toneladas, un precio o un índice. Con ese número solo no puedo identificar un reporte fiable.');
      return null;
    }
    if(vals.length>1)return clarify('Revisemos una cifra a la vez','Escribe una cifra con su unidad y, si lo conoces, el período.');
    const val=vals[0];
    if(/%/.test(raw)||/\b(sub[ae]|simul\w*|alza|escenario|aument\w*|ruta [0-9]+|via [0-9]+|vehiculo|placa|codigo|dane)\b/.test(q))return null;
    if(/^\d{8}$/.test(val)&&byCode.has(val))return null;
    if(/^\d{6}$/.test(val)&&/^(?:20\d{2})(0[1-9]|1[0-2])$/.test(val))return null;
    const n=Number(val.replace(/[.,](?=\d{3}(?:[.,]|$))/g,'').replace(',','.'));
    const q2=norm(raw.replace(val,' ')), {points,yrs}=temporal(q2);
    const filtro=vistas.filtroDeCifra(q2);
    const palabras=filtro.limpio.split(' '), geos=places(palabras);
    const enlaces=/^(?:encontrar|encontramos|encuentras?|encuentro|encontre|vi|mira|mirar|miro|consultar|consulto|dice|verlo|muestran|muestren|muestra|reporta|tiene|habla|hablan|aparecen?|sale|salen|donde|sacaste|sacaron|obtienes?|obtengo|explica|listan|ubic[ao]r?|ubico|busco|hallar|registraron|anotaron|valor|dato|cifra|cantidad|precio|pesos|positivo|combustible|acpm|galon|diesel|indice|sicetac|puntos?|aclarame|tableros?|informes?|publicacion|publicado|publicados|fuentes?|proviene|provienen|vienen|aparecio|mencionan?|respalda|ese|esa|este|esta|estan|esos|esas|enlace|link|incluidos|me|dijeron|dicen|pasaron|salio|(?:comprob|comprueb)\w*|verific\w*|confirm\w*|comprobarlo|evidencia|texto|numeros?|sale|puedo|encontraria|registra|revis\w*|calcularon|reporte|tienen|ve|ven|vemos|veo|serie)$/;
    if(!comprensible(palabras.map((x,i)=>enlaces.test(x)||/^(logisticos|ventana|comparable|acumuladas|destinos|zoom|tipo|tarjeta|salen)$/.test(x)||x==='50'&&palabras[i-1]==='top'?'de':x),geos)||/\b(?:por viaje|promedio|sin pago|sin valor|valor cero|manifiestos?|crecimiento|tarifa|proyeccion|pronostico)\b/.test(q2))
      return missing('No puedo verificar la cifra con todos esos filtros. Prueba con el número, la unidad y el mes o los dos municipios.',[],[`¿Dónde se ven los ${num(d.activity.inter[d.cut][0])} viajes?`]);
    const exactPay=/\b(pagados|con pago|con valor positivo|pagadas|con valor pagado)\b/.test(q2);
    const cities=geos.map(t=>new Set(t.options.map(c=>c.code)));
    const unit=/\b(viajes?|despachos?)\b/.test(q2)?0:/\b(toneladas?|tonelaje)\b/.test(q2)?1:/\b(pesos|valor pagado|cop)\b/.test(q2)&&!/\b(acpm|galon|diesel|combustible)\b/.test(q2)?2:null;
    const sortedYear=yrs.at(-1);
    if(!tabla)tabla=indexar();
    const rows=(tabla.get(n)||[]).filter(r=>{
      if(unit!==null&&r.m!==unit||exactPay&&!['ports','access'].includes(r.key))return false;
      if(r.key==='access'&&!vistas.coincide(r,q2))return false;
      if(filtro.key&&r.key!==filtro.key)return false;
      if(r.key==='top'&&!vistas.periodo(q2,d.cut))return false;
      if(/\b(sicetac|indice|puntos)\b/.test(q2)&&r.scope!=='indice')return false;
      if(/\b(diesel|combustible|acpm|galon)\b/.test(q2)&&r.key!=='acpm')return false;
      if(/\b(intermunicipales?|entre municipios)\b/.test(q2)&&r.scope!=='inter')return false;
      if(/\b(urbanos|urbanas)\b/.test(q2)&&!['all','urban'].includes(r.scope))return false;
      if(/\b(total|todos|totales|incluidos|incluyendo|con y sin pago)\b/.test(q2)&&['paid','urban'].includes(r.scope))return false;
      if(/\b(solo urbanos|solo los urbanos)\b/.test(q2)&&r.scope!=='urban')return false;
      if(sortedYear&&(r.year||r.p?.slice(0,4))!==sortedYear)return false;
      if(yrs.length>1||points.length>2)return false;
      if(points.length&&r.p&&points.at(-1).m!==r.p.slice(4))return false;
      if(r.p&&r.a&&points.length===1&&r.p!==r.a&&!/acumulad|hasta/.test(q2))return false;
      if(points.length===2&&(points[0].m!==(r.a||r.year&&'000001'||'').slice(4)||points[1].m!==(r.p||d.cut).slice(4)))return false;
      if(r.pair&&points.length===1&&!(/acumulad|hasta/.test(q2)&&points[0].m===d.cut.slice(4)))return false;
      if(cities.length){
        if(r.scope==='access')return cities.length===1&&cities[0].has('11001000');
        if(!r.pair)return false;
        const [a,z]=r.pair.split('-');
        if(cities.length===1)return cities[0].has(a)||cities[0].has(z);
        return cities.length===2&&cities[0].has(a)&&cities[1].has(z);
      }
      return true;
    });
    if(!rows.length)return missing(`No encontré una coincidencia para ${val} con esos filtros en las series que puedo comprobar. La búsqueda por cifra cubre actividad nacional, rutas, accesos a Bogotá, ACPM e índice nacional. Si tienes más contexto, dime la unidad y el período.`,[],['¿Qué reportes hay?']);
    if(rows.length>1){
      return answer('aclarar','La cifra aparece más de una vez','Elige el período o el indicador que quieres comprobar.',[...new Set(rows.map(r=>r.key))],{details:rows.slice(0,4).map(r=>[r.label,val]),choices:rows.slice(0,4).map(r=>[r.label,r.label])});
    }
    const out=rows[0].run();
    if(!Number.isFinite(out.value)||!Number.isFinite(n)||Math.abs(out.value-n)>(rows[0].m===1?0.051:0.0051))
      return missing('No pude reproducir la cifra con la misma precisión.',[rows[0].key]);
    return {...out,showProof:true,verifiedValue:val};
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports=buscadorDeValores;
