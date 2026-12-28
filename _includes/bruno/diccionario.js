/* Lectura determinista de fuentes públicas. Coinciden términos completos o fichas
   inequívocas. Ni un ejemplo, ni una descripción editorial autorizan una cifra. */
function lecturasBruno(d,norm) {
  const base='https://atiemppo.com/reportes/',guia=base+'definiciones/';
  const diccionario={url:guia+'#diccionario',name:'Ver el diccionario'};
  const biblioteca={url:base,name:'Ver los reportes'};
  const presupuesto='presupuesto-transporte-2027';
  const indice=d.knowledge?.version===1?d.knowledge:{};
  const terminos=new Map(),titulos=new Map();
  const alias={
    'sicetac o sicetac':['sicetac'],
    'divipola y mgn':['divipola','mgn'],
    'acpm':['diesel'],
    'od direccion y codigo territorial':['od','origen destino','codigo territorial','par od'],
    'variante de via rutasid':['rutasid','variante de via'],
    'viajes rndc':['viaje rndc','viajes del rndc'],
    'toneladas y galones':['tonelada','toneladas','galon','galones'],
    'valor pagado rndc':['valor pagado','valor pagado del rndc'],
    'viaje vacio valor cero y contenedor vacio':['viaje vacio','valor cero','contenedor vacio'],
    'movilizacion y valor hora sicetac':['movilizacion sicetac','valor hora','valor hora sicetac','valormoviliza'],
    'horas logisticas y horas operativas':['hora logistica','hora operativa','horas logisticas','horas operativas','h0','h2','h8'],
    'diferencias participaciones e indices':['diferencia absoluta','variacion relativa','participacion','puntos porcentuales','indice base 100'],
    'referencia escenario estimacion y pronostico':['observado','derivado','referencia sicetac','estimado','escenario','pronostico']
  };
  function incluir(mapa,palabra,id){
    if(palabra)mapa.set(palabra,mapa.has(palabra)&&mapa.get(palabra)!==id?null:id);
  }
  for(const t of indice.terms||[]){
    const nombre=norm(t.name);
    for(const a of [nombre,...(alias[nombre]||[])])incluir(terminos,a,t);
  }
  for(const [k,r] of Object.entries(d.reports)){
    for(const nombre of [r.name,r.id]){
      const literal=norm(nombre||'');
      incluir(titulos,literal,k);
      incluir(titulos,literal.replace(/^(?:reporte|informe|tablero) /,''),k);
    }
  }
  const apodos={balance:['indice de cargue y descargue','indice de cargues y descargues','indice de cargue y descargue rndc'],
    score:['scorecard rndc','scorecard de datos del transporte'],access:['accesos de bogota','accesos bogota'],
    ports:['capitales y puertos'],diesel:['impacto del diesel','simulador de diesel','diesel'],
    sice:['indice nacional','indice nacional sicetac','indice sicetac nacional'],
    acpm:['seguimiento acpm','seguimiento del acpm'],top:['top 50','top 50 de rutas'],
    [presupuesto]:['presupuesto 2027','presupuesto de transporte 2027']};
  for(const [k,nombres] of Object.entries(apodos)){
    if(Object.hasOwn(d.reports,k))for(const n of nombres)incluir(titulos,n,k);
  }
  const meses='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const periodo=p=>p?.replace(/\b(20\d\d)(0[1-9]|1[0-2])(\d\d)?\b/g,
    (_,anio,mes,dia)=>(dia?Number(dia)+' de ':'')+meses[+mes-1]+' de '+anio);
  const corte=c=>c?.period?'Corte · '+(c.weightPeriod?'SICE-TAC ':'')+periodo(c.period)+
    (c.weightPeriod?' · ponderación '+periodo(c.weightPeriod):''):
    'Sin corte estadístico confirmado'+(c?.updated?' · ficha actualizada el '+c.updated:'');
  const tarjeta=k=>indice.cards?.[d.reports[k]?.id];
  const vehiculos=new Map(tarjeta('score')?.vehicles||[]);
  const reporte=(k,sufijo='',nombre)=>({key:k,name:nombre||d.reports[k].name,url:base+d.reports[k].id+'/'+sufijo});
  const local=(title,body,sources,opts={})=>({kind:'orientacion',title,body,sources,next:[],localView:true,lectura:true,...opts});
  const revision=k=>local('Falta comprobar la edición',
    'La ficha y el corte de este reporte están en revisión. Puedes consultar la publicación directamente.',
    k?[reporte(k)]:[biblioteca],{kind:'sin_dato'});
  const sinDefinicion=()=>local('No encontré una definición exacta',
    'No pude confirmar ese término en el diccionario público. Si aparece en un reporte, dime el nombre del informe o del indicador.',
    [indice.terms?.length?diccionario:biblioteca],{kind:'aclarar'});
  function fuentes(c){
    const {key:k,id}=c;
    if(c.mode==='dictionary')return [
      {key:k,name:'Ver la ficha metodológica',url:guia+'#'+id},reporte(k)];
    if(c.mode==='report')return [
      ...(c.anchor==='metodo'?[reporte(k,'#metodo','Ver la metodología')]:[]),
      reporte(k,'report.md','Leer el informe textual')];
    return [reporte(k)];
  }
  function ficha(k){
    const c=tarjeta(k),r=d.reports[k];
    if(!c||r.enRevision)return revision(k);
    if(c.mode==='catalog'){
      const resumen=c.description&&!/[\d%$]/.test(c.description)?c.description+' ':'';
      return local(c.name,resumen+'Aún no tengo una metodología verificada para esta edición.',fuentes(c),{label:corte(c)});
    }
    const details=[['Unidad',c.unit],['Naturaleza',c.nature],['Fuente',c.source]].filter(x=>x[1]);
    if(r.metadata?.status==='sample')details.push(['Alcance de Bruno','Solo las filas y los filtros de la muestra publicada.']);
    return local(c.name,c.method,fuentes(c),{label:corte(c),details});
  }
  function concepto(t,k){
    if(!t)return sinDefinicion();
    const c=tarjeta(k);
    if(k&&!c)return revision(k);
    return local(t.name,t.text,[diccionario,...(c?fuentes(c):[])],{
      label:c?corte(c):'Diccionario de Reportes Vivos',
      note:c?c.name:'Definición general. El corte depende del reporte.'});
  }
  function detalle(k,titulo,cuerpo,unidad,enlace){
    const c=tarjeta(k);
    if(!c||!cuerpo||d.reports[k].enRevision)return revision(k);
    return local(titulo,cuerpo,enlace?[enlace]:fuentes(c),{
      label:corte(c),note:[unidad,c.name].filter(Boolean).join(' · ')});
  }
  function significado(t,k){
    if(terminos.has(t))return concepto(terminos.get(t),k);
    const score=tarjeta('score'),puertos=tarjeta('ports');
    if(/^(viaje|movimiento)s? intermunicipal(es)?$/.test(t)&&(!k||k==='score'))
      return detalle('score','Viaje intermunicipal',score?.movement,'Viajes',reporte('score','report.md','Ver la lectura intermunicipal'));
    if(/^indice de cargues? y descargues?(?: rndc)?$/.test(t)&&(!k||k==='balance')){
      const calculo=tarjeta('balance')?.method?.match(/El índice es [^.]+\./)?.[0];
      if(calculo)return detalle('balance','Índice de cargue y descargue',
        calculo+' '+tarjeta('balance').method.split(' El índice es ')[0],
        'Razón por territorio, configuración y mes de salida');
    }
    if(/^viajes? (?:con pago|pagados?)$/.test(t)&&(!k||k==='ports')){
      const frase=puertos?.method?.match(/Los viajes pagados [^.]+\./)?.[0];
      return detalle('ports','Viajes con pago en Capitales y puertos',frase,'Viajes por corredor y sentido');
    }
    if(/^(?:valor (?:pagado )?|pago |costo )por tonelada(?: (?:del )?rndc)?$/.test(t)&&(!k||k==='score')){
      const formula=score?.method?.match(/El costo por tonelada [^.]+\./)?.[0];
      return detalle('score','Pago por tonelada',formula,'Pesos colombianos por tonelada (COP/t)');
    }
    const codigo=t.replace(/^(?:configuracion(?: vehicular)?|vehiculo) /,'').toUpperCase();
    if((!k||k==='score')&&vehiculos.has(codigo))
      return detalle('score',codigo,vehiculos.get(codigo),'Configuración vehicular',reporte('score','#config','Ver el selector de configuración'));
    if(/^manifiestos?( de carga)?$/.test(t)){
      const r=sinDefinicion();
      if(indice.terms?.length&&tarjeta('balance')?.mode==='dictionary'){
        r.body='No encontré una definición formal de «manifiesto de carga». La ficha de cargue y descargue explica qué manifiestos intermunicipales cuenta el indicador.';
        r.sources.push(fuentes(tarjeta('balance'))[0]);
      }
      return r;
    }
    return null;
  }

  function cortes(t){
    const claves=t==='rndc'?['score','balance']:['sice','perfil-rutas-sicetac','cap'];
    const disponibles=claves.map(tarjeta).filter(c=>c?.period);
    if(!disponibles.length)return revision();
    return local(t==='rndc'?'Cortes del RNDC':'Cortes del SICE-TAC',
      'El período depende del indicador. Cada fecha corresponde al informe que aparece a su lado.',
      disponibles.map(c=>reporte(c.key)),{details:disponibles.map(c=>[c.name,periodo(c.period)])});
  }
  const sigueFuente=/^(?:y )?(?:(?:cual es )?(?:la )?fuente(?: (?:del dato|de ese dato|de esa cifra))?|donde (?:lo veo|lo verifico|lo encuentro|esta publicado)|ver fuente|de donde sale|en que reporte)$/;
  function resolver(q,s,actual){
    if(sigueFuente.test(q))return s.lectura?resolver(s.lectura,{},s.refs?.[0]||actual):null;
    const contexto=s.refs?.length===1?s.refs[0]:actual;
    const literal=q.replace(/^(?:bruno |por favor |me puedes decir |me explicas |dime |puedes decirme |quiero saber |me dices )+/,'').replace(/ por favor$/,'');
    let texto=literal,k;
    const alInicio=/^en (?:el )?(?:reporte |informe )?(.+?) (que (?:es|son|significa|mide)|como se calcula|cual es la metodologia) (.+)$/.exec(texto);
    if(alInicio){
      k=titulos.get(alInicio[1]);
      if(!k)return sinDefinicion();
      texto=alInicio[2]+' '+alInicio[3];
    }
    const prefijo=/^(?:(?:cual es (?:la |el )?)?(?:definicion|formula|ficha(?: metodologica)?|metodo|metodologia|unidad|corte|fuente) (?:de |del |para )?|que (?:es|son|significa|significan|mide|miden|representa) |como se (?:calcula|calculan|mide|interpreta) |explicame |define |que quiere decir )/;
    const pide=prefijo.test(texto);
    let t=texto.replace(prefijo,'').replace(/^(?:el |la |los |las |un |una )?(?:reporte |informe |tablero )?/,'');
    if(pide&&/^siglas? /.test(t))t=t.replace(/^siglas? /,'');
    if(/^(?:cual es (?:el )?)?corte /.test(texto)&&/^(?:rndc|sicetac)$/.test(t))return cortes(t);
    if(pide&&/^(?:este|ese) (?:informe|reporte|tablero)$/.test(t))
      return ficha(t.startsWith('este ')?actual:contexto);
    if(pide&&/^(?:metodologia|metodo|ficha|corte|unidad|fuente)$/.test(t)&&k)return ficha(k);
    const alFinal=/^(.+?) (?:en|del) (?:el )?(?:reporte|informe) (.+)$/.exec(t);
    if(pide&&alFinal){
      const solicitado=titulos.get(alFinal[2]);
      if(!solicitado||k&&k!==solicitado)return sinDefinicion();
      k=solicitado;t=alFinal[1];
    }
    if(pide&&/ en este (reporte|informe)$/.test(t)){
      k=actual;t=t.replace(/ en este (reporte|informe)$/,'');
    }
    if(/^(?:(?:cual es )?(?:el |la )?)?(?:metodologia|ficha|metodo|como se calcula|como se lee|que mide|que muestra este reporte|que muestra este informe)(?: (?:de |del )?(?:este |ese |el )?(?:reporte|informe|tablero))?$/.test(texto)){
      const key=k||(/\beste\b/.test(texto)?actual:contexto);
      return key&&d.reports[key]?ficha(key):sinDefinicion();
    }
    const id=titulos.get(t);
    if(id&&pide&&/\b(?:metodo|metodologia|ficha|reporte|informe|tablero|unidad|fuente|corte)\b/.test(texto)&&
       !(id===presupuesto&&!tarjeta(id)))return k&&k!==id?sinDefinicion():ficha(id);
    if(pide||terminos.has(t)||/^[0-9][a-z]\w{1,5}$/.test(t)){
      const explicacion=significado(t,k);
      if(explicacion)return explicacion;
    }
    if(id&&(pide||t===norm(d.reports[id].id)||t===norm(d.reports[id].name))){
      if(k&&k!==id)return sinDefinicion();
      // El simulador mantiene su orientación por sección durante una reedición.
      if(id===presupuesto&&!tarjeta(id))return null;
      return ficha(id);
    }
    if(/^(?:donde (?:puedo )?(?:ver|veo|consulto|encuentro)|busco) (?:los )?costos? de transporte$/.test(texto)){
      const keys=['sice','cap',presupuesto].filter(x=>d.reports[x]);
      return local('¿Qué costo quieres consultar?',
        'El índice nacional muestra la evolución de los costos de referencia. El índice por capital permite comparar ciudades.'+
        (keys.includes(presupuesto)?' En Presupuesto 2027 puedes simular un viaje.':''),
        keys.map(x=>reporte(x,x==='sice'?'#indice':x==='cap'?'#citySelect':'#simular')),
        {next:['¿Cómo se calcula el índice SICETAC por ciudades capitales?']});
    }
    // Un informe recién dado de alta no puede heredar un total nacional o una muestra ajena.
    if(/\b(cuant[oa]s?|total|dame el dato|que valor|viajes|toneladas|promedio|valor pagado|cuesta|porcentaje|costo|cantidad)\b/.test(texto)&&
       !/\b(donde|ubicar|encontrar|que (?:reporte|informe))\b/.test(texto)){
      for(const [key,r] of Object.entries(d.reports)){
        if(!r.soloFicha||key===presupuesto)continue;
        if([r.name,r.id].some(n=>(' '+texto+' ').includes(' '+norm(n)+' '))||
            key===actual&&/\beste (?:reporte|informe)\b/.test(texto)||
            key===contexto&&/\bese (?:reporte|informe)\b/.test(texto)){
          return local('Sin cifra comprobada para esa consulta',
            'Puedo mostrarte la ficha. El reporte todavía no tiene una extracción numérica validada.',
            [reporte(key)],{kind:'sin_dato',label:corte(tarjeta(key)),next:['¿Qué mide ese reporte?']});
        }
      }
    }
    if(pide&&t!=='bruno'&&!(/\brndc\b/.test(t)&&/\bsicetac\b/.test(t)))return sinDefinicion();
    return null;
  }
  function consultar(q,s,actual){
    const r=resolver(q,s,actual);
    if(r){
      const refs=[...new Set(r.sources.map(x=>x.key).filter(Boolean))];
      r.context={topic:'lectura',refs,lectura:s.lectura&&sigueFuente.test(q)?s.lectura:q};
    }
    return r;
  }
  function comprobar(r){
    const mala=r.sources.find(x=>d.reports[x.key]?.enRevision);
    return mala?revision(mala.key):r;
  }
  // Una cláusula de consejo no cancela otra pregunta independiente de información.
  function alcance(raw,responder){
    const pide=q=>/\b(?:recomiend\w*|recomendar\w*|aconsej\w*|(?:debo|deberiamos|deberia) (?:subir|bajar|aceptar|elegir la ruta|comprar|vender|contratar|ajustar|cambiar|cobrar|pagar|invertir|tomar|hacer|transportar|aumentar|reducir)|me conviene|convendria|que hago|que harias|que (?:estrategia|tarifa|ruta) (?:me )?sugieres|sugiereme (?:una )?(?:tarifa|ruta|estrategia)|que ruta (?:elijo|escojo|tomo)|que tarifa (?:cobro|pongo))\b/.test(norm(q));
    const ubicacion=/^(?:que|cual) (?:reporte|informe|tablero) (?:me )?(?:recomiendas|aconsejas) (?:para|sobre) (.+)$/.exec(norm(raw));
    if(ubicacion&&responder&&!pide(ubicacion[1]))return responder('¿Dónde veo '+ubicacion[1]+'?');
    if(!pide(raw))return null;
    const limite='Puedo mostrarte los datos y sus fuentes. La elección de ruta, tarifa o estrategia queda en tus manos.';
    const partes=raw.split(/[?¿;!\n]+|\s+(?:y|pero)\s+(?=(?:qu[eé]|cu[aá]nt|debo|me |c[oó]mo|d[oó]nde|cu[aá]l|recomi|deber))/iu);
    const dato=partes.find(p=>!pide(p)&&/\b(?:que es|que significa|como se calcula|cuant[oa]s?|donde|define|cual es|que mide)\b/.test(norm(p)));
    if(dato&&responder){
      const r=responder(dato.trim());
      if(!r.soloSolicitud&&(r.lectura||r.value!=null||r.cell!=null||r.verifiedValue))
        return {...r,localView:true,note:[r.note,limite].filter(Boolean).join(' ')};
    }
    return local('Consulta de información publicada',limite,[biblioteca],{kind:'limite',next:['¿Qué reportes hay?']});
  }
  return {consultar,comprobar,alcance};
}
if(typeof module!=='undefined'&&module.exports)module.exports=lecturasBruno;
