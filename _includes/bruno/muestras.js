/* Muestras finitas aprobadas en la edición. Solo una pregunta completa con
   dimensión, escenario y métrica compatibles puede devolver una celda. */
function muestrasDeBruno({d, norm, answer, missing, example, source, meses, date, when, first}){
  const paquete=d.samples?.version===1?d.samples:{tables:{}};
  const largo=p=>(p.length===8?Number(p.slice(6))+' de ':'')+date(p.slice(0,6));
  const fechaHoras=fechas=>fechas.length===2?'Muestra de '+largo(fechas[0])+' · costos del '+largo(fechas[1]):
    'Costos del '+largo(fechas[0])+' · mes de la muestra sin validar';
  const indices=new Map(), ejemplos=new Map(), activas=new Set();
  const vehiculo=x=>x.split(' ')[0];
  const nombres={'BOGOTA':'Bogotá','MEDELLIN':'Medellín','PUERTO CARRENO':'Puerto Carreño',
    'QUIBDO':'Quibdó','TOCANCIPA':'Tocancipá','BOGOTÁ, D.C.':'Bogotá'};
  const ciudad=x=>nombres[x]||x[0]+x.slice(1).toLowerCase();
  const municipio=x=>ciudad(x.trim().replace(/\s+(?:BOGOTA D\. C\.|CUNDINAMARCA|VALLE DEL CAUCA)$/,''));
  const rango=x=>x.replace(/^>/,'más de ').replace(/[-–]/,' a ').toLowerCase();
  const preguntaLista='¿Qué filas puedes comprobar en esta tabla?';
  // No descartar un signo, la vía de una ruta o un período para conseguir coincidencia.
  const clave=q=>norm(q.replace(/(\d)\s*[-–—]\s*(?=\d)/g,'$1 a ')
    .replace(/[-−+<>$]\s*(?=\d)/g,' signo ').replace(/(\d)[.,](?=\d)/g,'$1 decimal '))
    .replace(/\b(?:kilometros?|kms)\b/g,'km').replace(/\bdos horas\b/g,'2 horas')
    .replace(/\b(?:cuanto|en cuanto) (?:subio|aumento|se incremento)\b/g,'cuanto aumento')
    .replace(/\b(?:cuanto vario|como vario|como cambio)\b/g,'como cambio')
    .replace(/\b(?:configuracion|vehiculo|camion) (?:tipo )?c?([23](?:l[1-3]|s[23])?)\b/g,'vehiculo $1')
    .replace(/\b(?:indice )?sicetac de (?!valle\b)/g,'indice sicetac de ').replace(/\b([a-z]+) del (20\d\d)\b/g,'$1 de $2')
    .replace(/^(?:por favor |bruno )/,'').replace(/ por favor$/,'')
    .replace(/\ben (?:la )?configuracion (?:vehicular )?/g,'para el vehiculo ')
    .replace(/\bpara (?:el )?vehiculo /g,'para el vehiculo ')
    .replace(/\bdesde ([\w]+) (?:hasta|hacia) /g,'de $1 a ')
    .replace(/\bde ([\w]+) (?:hasta|hacia) /g,'de $1 a ')
    .replace(/\bdel valle (?:del cauca )?al centro\b/g,'de valle al centro');
  const pregunta=(texto)=>'¿'+texto+'?';
  function definir(k,t,f,i,agregar){
    const [a,b,c,e,g,h,j,l]=f;
    const vh=vehiculo(a), fechas=t.dates, fin=fechas.at(-1), inicio=fechas[0], anio=fin.slice(0,4);
    const comparacion=first(largo(fin))+' frente a '+largo(inicio);
    const celda=(qs,valor,unidad,periodo,detalle,pasos,kind='indice',extras=[])=>{
      const titulo=valor+(unidad?' '+unidad:'');
      agregar(qs.map(pregunta),{titulo,periodo,detalle,pasos,kind,extras,i,valor});
    };
    if(k==='bogota-region-sicetac'){
      const banda=a.startsWith('+')?'más de '+a.slice(1):rango(a);
      const via=b==='Montaña'?'de montaña':b.toLowerCase();
      const grupo='3S3 en terreno '+via+' de '+banda;
      celda(['Cuál es el costo promedio para '+grupo+' en Bogotá Región',
             'Qué costo promedio muestra Bogotá Región para '+grupo],
            e,'COP',first(largo(fin))+' · índice base '+largo(inicio),
            'Rutas con origen en Bogotá. Configuración 3S3, tipo de vía '+b.toLowerCase()+' y rango '+a+'.',
            'En la matriz elige 3S3 y busca la fila «'+a+' · '+b+'».','indice',
            [['Rutas',c],['Índice promedio',g],['Costo por km',h+' COP/km']]);
      const trayecto=' en terreno '+via+' para '+banda+' desde Bogotá en 3S3';
      celda(['Cuánto cuesta el kilómetro'+trayecto,
             'Cuál es el costo por kilómetro'+trayecto,
             'Cuál es el costo por km para '+grupo+' en Bogotá Región',
             'Cuánto cuesta el km para '+grupo+' en Bogotá Región',
             'Qué costo por km muestra Bogotá Región para '+grupo],
            h,'COP/km',first(largo(fin))+' · índice base '+largo(inicio),
            'Costo promedio por kilómetro para 3S3 con origen en Bogotá, terreno '+b.toLowerCase()+' y rango '+a+'.',
            'Elige 3S3 y lee «Costo/km» en la fila «'+a+' · '+b+'».','indice',
            [['Rutas',c],['Costo promedio por viaje',e+' COP']]);
    }else if(k==='evolucion-sicetac-dic25-jul26'){
      const lugar=ciudad(a), desde=largo(fechas[1]), hasta=largo(fin);
      celda(['Cómo cambió el índice de '+lugar+' entre '+desde+' y '+hasta,
             'Cuánto varió el índice SICETAC de '+lugar+' de '+desde+' a '+hasta,
             'Cuánto varió el índice de '+lugar+' de '+desde+' a '+hasta,
             'Cómo cambió el índice SICETAC de '+lugar+' entre '+desde+' y '+hasta],
            h,'',first(desde)+' a '+hasta,
            'Variación del índice de '+lugar+' sobre '+b+(b==='1'?' ruta.':' rutas.')+' La base es '+largo(inicio)+' igual a 100.',
            'En «Matriz de ciudades» busca '+lugar+' y lee «Variación».','indice',
            [[first(desde),c],[first(hasta),e],['Cambio en puntos',g]]);
    }else if(k==='fichas-analisis-transporte-bogota'){
      const [origen,destino]=b.split('\n')[0].split(' -> ').map(municipio);
      const ruta=origen+' a '+destino, corte=when(inicio,fin);
      for(const [unidad,valor,otra,otraUnidad] of [['viajes',e,j,'Toneladas'],['toneladas',j,e,'Viajes']]){
        const que=unidad==='viajes'?'Cuántos viajes':'Cuántas toneladas';
        const verbo=unidad==='viajes'?'hubo':'se movieron';
        celda([que+' de '+ruta+' muestra la ficha de Bogotá en '+anio,
               'En la ficha de Bogotá '+que+' '+verbo+' de '+ruta+' entre enero y '+largo(fin),
               que+' de '+ruta+' aparecen en la ficha de Bogotá en '+anio,
               que+' llegaron a '+destino+' desde '+origen+' en '+anio+' según la ficha territorial',
               que+' llegaron a '+destino+' desde '+origen+' en '+anio+' según la ficha de Bogotá',
               que+' '+verbo+' de '+ruta+' en '+anio+' según la ficha territorial',
               'Según la ficha de Bogotá '+que+' llegaron desde '+origen+' en '+anio,
               que+' de '+ruta+' muestra la ficha de Bogotá en '+corte],
              valor,unidad,first(corte)+' · ficha de Bogotá',
              'Trayecto de '+ruta+'. La ficha cubre Bogotá municipio y ordena las rutas por viajes.',
              'En las rutas hacia Bogotá busca la fila '+a+' y el par '+b.split('\n')[1]+'.','observado',
              [[otraUnidad,otra]]);
      }
    }else if(k==='impacto-horas-operativas-288-230'||k==='indice-sicetac-vehiculo-km'){
      const horas=k==='impacto-horas-operativas-288-230';
      for(let n=1;n<f.length;n++){
        const banda=rango(t.headers[n]),[porcentaje,muestra]=f[n].split('\n');
        const sujeto=' para el vehículo '+vh+' en la banda de '+banda;
        const km=' de '+banda+' con 2 horas logísticas en '+anio;
        const qs=horas?['Qué impacto simula el cambio de 288 a 230 horas'+sujeto,
          'Cuánto cambia el costo al pasar de 288 a 230 horas'+sujeto,
          'Qué impacto porcentual tiene pasar de 288 a 230 horas en un camión '+vh+' de '+banda,
          'Cuánto sube el costo de un '+vh+' de '+banda+' al pasar de 288 a 230 horas']:
          ['Cuánto aumentó el SICETAC en '+anio+sujeto+' con 2 horas logísticas',
           'Cuál es el aumento acumulado de '+anio+sujeto+' con 2 horas logísticas',
           'Cuánto subió el costo de un '+vh+km,
           'Cuánto aumentó el costo de un vehículo '+vh+km,
           'Cuánto subió el SICETAC para un '+vh+km,
           'Cuál fue el aumento porcentual para '+vh+km,
           'Cuánto aumentó el SICETAC para '+vh+km];
        celda(qs,porcentaje,'',horas?fechaHoras(fechas):comparacion,
          'Vehículo '+a+' · '+banda+' · '+muestra+'. '+(horas?'Simulación de 288 a 230 horas operativas al mes.':
          'Orígenes en capitales y dos horas logísticas. Es el acumulado del año.'),
          (horas?'Consulta la matriz de 288 a 230 horas con «Impacto %».':
          'Selecciona dos horas y «Aumento %». Busca la matriz acumulada, aparte del gráfico mensual.')+
          ' Cruza la fila '+a+' con la columna «'+t.headers[n]+'».',horas?'simulacion':'indice');
      }
    }else if(k.startsWith('sensibilidad-presupuesto-sicetac')){
      const version=k.endsWith('-v2')?'V2':'V1', ruta=b.split('\n')[0].split(' → ').map(municipio).join(' a ');
      celda(['Cuánto sube el costo de '+ruta+' en el escenario combinado de presupuesto '+version,
             'Cuál es el impacto combinado de '+ruta+' en sensibilidad de presupuesto '+version,
             'Cuál es el impacto en pesos para '+ruta+' en el simulador '+(version==='V2'?'reducido':'completo')+' vehículo 2 escenario combinado',
             'Cuánto aumenta el presupuesto de '+ruta+' para C2 con el escenario combinado '+version],
            j,'COP por viaje','Viajes de '+when(inicio,fechas[1])+' · SICE-TAC del '+largo(fin),
            'Simulación '+version+' de '+ruta+'. Configuración 2, carga general en estacas, H8. Combina ACPM +$1.000, costo +8 % y una hora menos.',
            'Elige configuración 2 y «Todo junto» con ACPM +$1.000. Busca el ID '+b.split('ID SICE ')[1]+' en la banda '+a.split('\n')[0]+'.',
            'simulacion',[['Referencia H8',g+' COP'],['Escenario H8',h+' COP'],['Impacto',l]]);
    }else if(k==='sicetac-horas'){
      const via=b.split('\n')[0].match(/VIA (.+)$/)?.[1];
      const par=b.split('\n')[1].split(' → ').map(municipio).join(' a ');
      const ruta=par+' '+(via?'vía '+via.toLowerCase().replace(/\b[a-z]/g,l=>l.toUpperCase()).replace(' De ',' de '):'en la variante sin vía indicada');
      celda(['Cuánto cambia el costo de '+ruta+' al pasar de 288 a 230 horas',
             'Qué impacto tiene pasar de 288 a 230 horas de '+ruta,
             'Cuánto sube por viaje de '+ruta+' en '+c+' al pasar de 288 a 230 horas',
             'Cuánto cambia el costo de '+ruta+' en '+c+' al pasar de 288 a 230 horas'],l,'COP por viaje',fechaHoras(fechas),
            'Simulación de 288 a 230 horas para '+c+' de '+ruta+'. La alternativa mide '+g+' km.',
            'Selecciona los 100 primeros por viajes pagados y 230 horas. En «Rutas con mayor impacto» compara la vía y la distancia.',
            'simulacion',[['Costo a 230 horas',j+' COP'],['Cambio porcentual',f[8]]]);
    }else if(k==='valle-centro-impacto-sicetac'){
      celda(['Cuánto aumentó en promedio el SICETAC de Valle al centro para '+vh,
             'Cuál fue el aumento promedio del Valle del Cauca al centro para '+vh,
             'Cuál fue el aumento promedio para '+vh+' desde el Valle hacia el centro',
             'Cuánto aumentó en promedio el SICETAC para '+vh+' desde el Valle del Cauca hacia el centro'],
            c,'',comparacion,
            'Promedio para '+a+' en '+b+' rutas desde el Valle del Cauca hacia el centro con dos horas logísticas.',
            'En «Impacto por tipo de vehículo» deja todos los orígenes y lee la fila '+a+' de la matriz.','indice',
            [['Mediana',e],['Máximo',g],['Rutas con aumento de al menos 30 %',h]]);
    }
  }

  for(const [k,t] of Object.entries(paquete.tables||{})){
    const r=d.reports[k];
    if(!r||!t||r.id!==t.id||r.updated!==t.updated||r.name!==t.name||
       !t.digest||r.tableDigest!==t.digest||r.metadata?.status!=='sample'||
       t.period!==r.metadata.period||!r.metadata.links.includes(source(k).url+'#'+t.anchor))continue;
    const menu=[], locales=new Map();
    let ambigua=false;
    // Una colisión de rutas o configuraciones no debe afectar otras tablas.
    try{
      if(t.rows.length!==4||t.rows.some(f=>f.length!==t.headers.length)||
         !t.dates.every(p=>/^20\d\d(?:0[1-9]|1[0-2])(?:[0-3]\d)?$/.test(p)))continue;
      const porFila=t.rows.map(()=>[]);
      t.rows.forEach((fila,i)=>definir(k,t,fila,i,(qs,datos)=>{
        porFila[i].push(qs[0]);
        if(menu.length===i)menu.push(qs[0]);
        for(const id of new Set(qs.map(clave))){
          if(indices.has(id)||locales.has(id))ambigua=true;
          locales.set(id,{...datos,k,t,siguiente:porFila[i],principal:qs[0]});
        }
      }));
    }catch{continue}
    if(ambigua||menu.length!==4)continue;
    for(const [id,registro] of locales)indices.set(id,registro);
    activas.add(k);
    ejemplos.set(k,menu);
    example[k]=menu.slice(0,2);
  }
  const preguntas=[...indices.keys()];
  function obtener(k){
    if(!activas.has(k))return null;
    const t=paquete.tables[k];
    return {...source(k),url:source(k).url+'#'+t.anchor,cut:t.period,updated:t.updated,
            sha256:t.files['index.html'],artefactos:t.files,metadatos:t.proof,indice:paquete.index,filtros:t.applied};
  }
  function consultar(raw,s,report){
    const q=clave(raw);
    let entrada=indices.get(q), tambien=null;
    // La consulta sin versión solo se resuelve si ambas ediciones respaldan
    // el mismo escenario, período y resultado, o el lector eligió un simulador.
    if(!entrada&&/\bpresupuesto\b/.test(q)&&q.endsWith('escenario combinado')){
      const versiones=['v1','v2'].map(v=>indices.get(q+' '+v)).filter(Boolean);
      entrada=versiones.find(x=>x.k===report);
      if(!entrada&&versiones.length===2){
        const [a,b]=versiones;
        if(a.t.period===b.t.period&&a.valor===b.valor&&a.t.rows[a.i][1]===b.t.rows[b.i][1]&&
           JSON.stringify(a.extras)===JSON.stringify(b.extras)){entrada=a;tambien=b}
        else return {...answer('aclarar','¿Qué versión del presupuesto quieres consultar?',
          'El simulador completo y el reducido tienen muestras distintas.',versiones.map(x=>obtener(x.k)),
          {next:versiones.map(x=>x.principal)}),localView:true};
      }
    }
    const previo=s.topic==='sample'&&activas.has(s.table)?s.table:null;
    const primera=previo&&Number.isInteger(s.row)?ejemplos.get(previo)[s.row]:null;
    const fila=primera?indices.get(clave(primera)):null;
    if(fila&&previo==='fichas-analisis-transporte-bogota'){
      const unidad=/^(?:y )?(?:en |cuant[oa]s )?(viajes|toneladas)$/.exec(q)?.[1];
      if(unidad)entrada=indices.get(clave(fila.siguiente[unidad==='viajes'?0:1]));
    }
    // La intención solo ayuda a orientar cuando falta una coincidencia exacta.
    // Nunca completa fechas, corredores, importes ni escenarios.
    const candidata=entrada?null:preguntas.find(x=>q.startsWith(x+' ')||q.endsWith(' '+x));
    const relacionada=candidata?indices.get(candidata)?.k:null;
    const tema=relacionada||
      (/\bficha (?:territorial|(?:de analisis de transporte )?de bogota)\b/.test(q)&&/\b(?:viajes|toneladas)\b/.test(q)?'fichas-analisis-transporte-bogota':
       /\b(?:bogota region|desde bogota|origen en bogota)\b/.test(q)&&/\bterreno\b/.test(q)?'bogota-region-sicetac':
       /\b(?:presupuesto|simulador reducido)\b/.test(q)&&/\bcombinado\b/.test(q)?'sensibilidad-presupuesto-sicetac'+(/\b(?:v2|reducido)\b/.test(q)?'-v2':''):
       /\bbuenaventura a bogota\b/.test(q)&&/\b(?:230|288|420) horas\b/.test(q)?'sicetac-horas':
       /\b(?:de valle al centro|desde el valle (?:del cauca )?hacia el centro)\b/.test(q)&&/\bpromedio\b/.test(q)?'valle-centro-impacto-sicetac':
       /\b(?:vehiculo|banda)\b/.test(q)&&/\b(?:230|288|420) horas\b/.test(q)?'impacto-horas-operativas-288-230':
       /\b(?:vehiculo|banda|2l[123]|km)\b/.test(q)&&/\bhoras logisticas\b/.test(q)&&/\b(?:sicetac|aumento|sube|variacion|costo)\b/.test(q)?'indice-sicetac-vehiculo-km':
       /\bindice (?:sicetac )?de .+ (?:entre|de) \w+ de 20\d\d (?:a|y) \w+\b/.test(q)&&!/\b(?:nacional|base)\b/.test(q)?'evolucion-sicetac-dic25-jul26':null);
    const k=entrada?.k||tema||previo||report;
    if(!ejemplos.has(k)){
      if(tema&&d.reports[tema])return {...missing('La tabla está en revisión. Puedes comprobarla en el reporte publicado.',[tema],[]),localView:true};
      return null;
    }
    const menu=ejemplos.get(k), enlace=obtener(k);
    const verLista=[clave(preguntaLista),'ver ejemplos de esta tabla','que ejemplos puedes verificar'].includes(q);
    const prueba=previo&&/^(?:y )?(?:la )?(?:fuente|donde (?:lo veo|veo (?:esa cifra|ese dato))|de donde (?:sale|viene)(?: (?:este|ese|esa) (?:dato|valor|cifra))?|como lo (?:verifico|compruebo))$/.test(q);
    const repregunta=previo&&(/^(?:y (?:solo |solamente |unicamente )?|solo |solamente |unicamente )(?:en|con|por|para|si|de|desde|hacia|sin|el|la|los|las) /.test(q)||
      /^(?:y )?(?:solo |solamente |unicamente )?(?:en )?(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|20\d\d)\b/.test(q))&&
      !/\b(?:top 50|accesos|perfil de rutas|cargues|descargues|diesel|acpm|otras fuentes|reporte nacional|viajes intermunicipales)\b/.test(q);
    if(!entrada&&!verLista&&!prueba&&!tema&&!repregunta)return null;
    if(!enlace)return {...missing('La muestra de esta tabla está en revisión. Puedes consultar los valores en la vista publicada.',[k],[]),localView:true};
    const base={localView:true,context:{topic:'sample',table:k},next:menu};
    const respuesta=(tipo,titulo,cuerpo,ayuda,extra={})=>{
      const src={...enlace,help:ayuda};
      const fuentes=tambien?[src,{...obtener(tambien.k),help:tambien.pasos}]:[src];
      if(tambien)cuerpo=cuerpo.replace('Simulación V1','Simulación V1 y V2');
      return answer(tipo,titulo,cuerpo,fuentes,{...base,recorrido:fuentes,...extra});
    };
    if(prueba)return respuesta('orientacion','Dónde comprobar el dato',s.proof||d.reports[k].help,
      s.ayuda||'Busca la tabla en la vista inicial.',{showProof:true,context:s});
    if(verLista)return respuesta('orientacion',d.reports[k].name,
      'Estas cuatro filas se comprobaron en la vista inicial. El reporte puede contener otras filas o filtros.',
      'Escoge una pregunta para ver el dato, su período y los filtros.');
    if(!entrada){
      const referencia=previo===k&&fila?fila:indices.get(clave(menu[0]));
      const limite=k==='fichas-analisis-transporte-bogota'?
        'Estas filas muestran el acumulado de '+when(...referencia.t.dates).replace('–',' a ')+' hacia Bogotá. La muestra no permite comprobar un mes por separado ni invertir el trayecto.':
        'La muestra cubre filas y filtros concretos. Puedes elegir una consulta verificada o abrir la tabla.';
      return respuesta('sin_dato','No puedo confirmar esa combinación',limite,
        'Revisa el período y la combinación de filtros en el informe original.',{label:referencia.periodo});
    }
    const {titulo,periodo,detalle,pasos,kind,extras,i,t,valor,siguiente,principal}=entrada;
    const otra=siguiente.length>1?siguiente[(siguiente.indexOf(principal)+1)%siguiente.length]:menu[(i+1)%menu.length];
    return respuesta(kind,titulo,detalle,pasos,{label:periodo,details:extras,cell:valor,
      context:{topic:'sample',table:k,row:i,ayuda:pasos},note:t.source+' · Muestra de la tabla.',
      next:[otra,preguntaLista]});
  }
  return {consultar,activas};
}
if(typeof module!=='undefined'&&module.exports)module.exports=muestrasDeBruno;
