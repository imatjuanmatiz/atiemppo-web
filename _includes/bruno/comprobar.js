/* Los destinos y los recorridos se resuelven contra el catálogo comprobado.
   Una elección del modelo nunca proporciona un URL, monto ni texto al visitante. */
function ubicadorBruno({d,source,byCode,date,when,labelRoute,num,fmt,money,aggregate,current,prior,windows,metricNames}) {
  const secciones=typeof seccionesPublicas!=='undefined'?seccionesPublicas:require('./secciones.json');
  const fila=(key,help,id,custom)=>{const src=source(key);return {...src,name:custom||src.name,url:src.url+'#'+(id||secciones[key][0]),help:help||secciones[key][1]}};
  const ciudad=k=>byCode.get(k)?.name;
  function referencias(s,keys) {
    return [...new Set(keys)].map(k=>{
      if(k==='top'&&s.pair&&d.top[s.pair]){
        const [o,z]=s.pair.split('-'),r=d.top[s.pair];
        const y=s.year||current;
        if(y!==current)return fila(k);
        const i=y===current?3:1;
        const v=s.m===1?r[i+1]:r[i];
        return fila(k,`Busca «${s.pair}» y selecciona la fila ${r[0]}, ${ciudad(o)} → ${ciudad(z)}. En ${windows} de ${y} figuran ${num(v)} ${s.m===1?'toneladas':'viajes en total'}.`);
      }
      if(k==='ports'&&s.pair&&d.ports[s.pair]){
        const rev=s.pair.split('-').reverse().join('-'),r=d.ports[s.pair],v=d.ports[rev];
        const j=s.year===prior?0:3, m=s.m===4?2:s.m||0;
        const a=r[j+m],b=v[j+m],u=['viajes con pago','toneladas','COP'][m];
        const f=x=>fmt(x,m);
        const detalle=s.m===4?` Para el valor unitario dividí ${money(a)} por ${num(r[j+1],1)} toneladas.`:'';
        const text=`Elige el corredor y «${['Viajes','Toneladas','Valores pagados'][m]}» en Tendencia. La gráfica suma ida y regreso. Para ${windows} de ${s.year||current}, los datos del reporte desglosan ${f(a)} ${u} en el sentido consultado y ${f(b)} de regreso. En conjunto son ${f(a+b)} ${u}.${detalle}`;
        return fila(k,text,'corridorSelect');
      }
      if(k==='score'&&s.topic==='national'){
        return fila(k,`Pulsa «Restablecer filtros». En «Mes de corte» elige ${date(s.p)}. Las tarjetas acumulan desde enero. La fila de cada mes está en «Serie mensual observada» del anexo de datos.`);
      }
      if(k==='sice'&&s.topic==='national'){
        const sel=s.scope==='urban'?'compara «Todos, incluidos urbanos» con «Intermunicipales» y resta el segundo del primero':s.scope==='all'?'elige «Todos, incluidos urbanos»':'elige «Intermunicipales»';
        const indic=['Viajes totales','Toneladas','Valores pagados','Viajes vacíos','Valores pagados y Toneladas'][s.m];
        return fila(k,`Deja «Todas las mercancías». En «Movimientos» ${sel}. Abre ${indic} y ubica ${when(s.a,s.p)} en la serie mensual.${s.m===4?' Divide los pesos entre las toneladas del mismo período.':''}`,'actividad');
      }
      if(k==='sice'&&s.topic==='index')return fila(k,`En «Índice medio SICE-TAC» ubica ${date(s.p)} en la gráfica. La base es ${date(d.base)} igual a 100. Los filtros del RNDC no cambian esta serie.`,'indice');
      if(k==='cap'&&s.city&&s.p)return fila(k,`En «Capital» elige ${ciudad(s.city)}. Selecciona «${s.baseLabel||('Dic-'+d.base.slice(2,4)+'=100')}» y busca ${date(s.p)} en «Serie de índice por capital».`);
      if(k==='balance'&&s.city&&s.p)return fila(k,`En «Explora la serie» elige 3S3, ${date(s.p)} y «Todos los municipios». En «Territorio para la serie» busca ${ciudad(s.city)} (${byCode.get(s.city).dep}). Compara los cargues y descargues.`);
      if(k==='acpm'&&s.p)return fila(k,`En «Serie nominal del ACPM» consulta el punto de ${date(s.p)}. Las etiquetas de incrementos muestran el cambio, aparte del precio del galón.`);
      if(k==='diesel'&&s.pair&&s.vehicle){
        const x=s.pair==='11001000-08001000'&&s.vehicle==='C3S3'&&s.body==='estacas'&&s.variant==='93';
        const extra=s.delta%1000?` El control avanza de mil en mil. Bruno calculó el escenario de ${money(s.delta)} con el coeficiente por galón.`:'';
        return fila(k,x?`En «Caso Bogotá → Barranquilla» busca el alza de ${money(s.delta)} por galón para C3S3, estacas, ruta 93 y ocho horas.${extra}`:
          `En «Alza por galón» elige ${money(s.delta)}. En el comparador de rutas selecciona ${labelRoute(s.pair)}, ${s.vehicle} y ${s.body==='furgon'?'furgón':s.body}.${s.variant?' Revisa la vía '+s.variant+'.':''}${extra}`,x?'rutas':'zonas');
      }
      if(k==='access'&&s.topic==='access'&&s.p===d.access.cut){
        const anio=s.p.slice(0,4);
        if(s.view==='kpis')return fila(k,`Revisa «${s.m?'Carga modelada':'Viajes'} ${anio}» en las tarjetas del inicio. La ventana comparable abarca ${when(s.a,s.p)}.`,'kpis');
        const bloque=d.access.blocks[s.flow];
        if(s.view==='zoom'&&bloque&&Object.hasOwn(bloque.corridors,s.corridor)){
          const corredor=s.corridor==='__all__'?'Todos los corredores':s.corridor;
          return fila(k,`En «Zoom al tipo de carga» selecciona Bloque «${bloque.label}», Corredor «${corredor}» y Métrica «${s.m?'Toneladas':'Viajes'}». Revisa «Total ${metricNames[s.m]} ${anio}» para ${when(s.a,s.p)}.`,'tipo-carga');
        }
      }
      if(k==='perfil-rutas-sicetac'&&s.topic==='profile'&&s.view==='kpiRutas'&&s.dep==='all')
        return fila(k,'En la parte superior del Perfil, consulta la tarjeta «Rutas SICETAC» con todos los departamentos.','kpiRutas');
      if(k==='perfil-rutas-sicetac'&&s.topic==='profile'&&Object.hasOwn(d.profile.origins,s.dep))
        return fila(k,`Selecciona «${s.dep==='all'?'Todos':s.dep}» en Departamento origen y «Más largas» en Rutas extremas. Deja Buscar ruta vacío. Comprueba el ID y los kilómetros en la tabla.`,'depSelect');
      return fila(k);
    });
  }
  function adjuntar(r){
    if(r.kind==='limite'||r.library)return r;
    const s=r.context||{},keys=r.sources.map(x=>x.key).filter(k=>Object.hasOwn(secciones,k));
    if(!keys.length)return r;
    if(s.cruce&&keys.includes('score')&&keys.includes('sice')){
      r.recorrido=[...referencias({topic:'national',p:s.cruce,a:s.cruce,scope:'inter',m:2},['score']),
        {key:'score',url:source('score').url+'report.md',name:'Serie mensual observada',help:`Busca los pagos intermunicipales de ${date(s.cruce)} en la tabla mensual.`},
        ...referencias({topic:'index',p:s.cruce},['sice'])];
      return r;
    }
    r.recorrido=referencias(s,keys);
    // La tarjeta y la referencia abrible comparten corte, archivo y sección.
    r.sources=r.sources.map(src=>{
      const ficha=d.reports[src.key], destino=r.recorrido.find(x=>x.key===src.key);
      if(!ficha||!destino)return src;
      if(!ficha.dataCut&&ficha.metadata?.status==='series')
        return {...src,url:destino.url,cut:ficha.metadata.period,updated:ficha.updated,
                sha256:ficha.metadata.files['index.html'],artefactos:ficha.metadata.files,metadatos:ficha.metadata.proof};
      if(!ficha.dataCut)return src;
      return {...src,url:destino.url,cut:ficha.dataCut,updated:ficha.updated,sha256:ficha.sha256};
    });
    if(s.topic==='national'&&keys.includes('score'))r.recorrido.push({
      key:'score',url:source('score').url+'report.md',name:'Serie mensual observada',help:`En la tabla del mismo nombre busca ${when(s.a,s.p)}. Los números corresponden a movimientos intermunicipales.`});
    return r;
  }
  return {adjuntar,referencias};
}
if(typeof module!=='undefined'&&module.exports)module.exports=ubicadorBruno;
