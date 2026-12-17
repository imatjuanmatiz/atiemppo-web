/* Solo ofrece cifras que tienen una vista pública reproducible. El período
   corresponde al informe y puede diferir del corte nacional y de la fecha web. */
function vistasCoherentes(d) {
  if(d?.schema!==2 || !d.access?.blocks || !d.profile?.origins?.all)return false;
  const fecha=x=>/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
  const entero=x=>Number.isSafeInteger(x)&&x>=0;
  const texto=x=>typeof x==='string'&&x.length>0&&x.length<=180&&!/[<\x00-\x1f]/.test(x);
  if(!fecha(d.built))return false;
  for(const [k,corte] of [['access',d.access.cut],['top',d.cut],['perfil-rutas-sicetac',d.profile.cut]]){
    const ficha=d.reports?.[k];
    if(!fecha(ficha?.updated)||ficha.updated>d.built||ficha.dataCut!==corte||
       typeof ficha.description!=='string'||!ficha.description||!/^[a-f0-9]{64}$/.test(ficha.sha256))return false;
    if(k==='perfil-rutas-sicetac'){
      if(!fecha(corte)||corte>ficha.updated)return false;
    }else if(!/^20\d\d(0[1-9]|1[0-2])$/.test(corte)||corte>ficha.updated.slice(0,7).replace('-',''))return false;
  }
  const bloques=d.access.blocks;
  if(Object.keys(bloques).length!==3||!entero(d.access.trips)||!Number.isFinite(d.access.millions))return false;
  let viajes=0,toneladas=0;
  for(const id of ['salida_bogota','entrada_bogota','paso_probable_bogota']){
    const bloque=bloques[id], filas=bloque?.corridors, total=filas?.__all__;
    if(!total||!texto(bloque.label)||Object.keys(filas).length<2)return false;
    for(const m of ['viajes','toneladas']){
      let suma=0;
      for(const [nombre,f] of Object.entries(filas)){
        const lista=f?.leaders?.[m];
        if(!texto(nombre)||!entero(f?.[m])||!Array.isArray(lista)||lista.length>3)return false;
        let anterior=f[m];
        for(const item of lista){
          if(!Array.isArray(item)||!texto(item[0])||!texto(item[1])||!entero(item[2])||item[2]>anterior)return false;
          anterior=item[2];
        }
        if(nombre!=='__all__')suma+=f[m];
      }
      // El Zoom redondea cada filtro por separado.
      if(Math.abs(total[m]-suma)>(m==='viajes'?0:Object.keys(filas).length/2))return false;
    }
    viajes+=total.viajes;toneladas+=total.toneladas;
  }
  if(viajes!==d.access.trips||Math.abs(toneladas-d.access.millions*1e6)>50002)return false;
  let totalRutas=0;
  for(const [dep,grupo] of Object.entries(d.profile.origins)){
    if(!texto(dep)||!entero(grupo?.count)||!grupo.count||!Array.isArray(grupo.longest)||
       grupo.longest.length!==Math.min(grupo.count,3))return false;
    const ids=new Set();
    let anterior=Infinity;
    for(const item of grupo.longest){
      if(!Array.isArray(item)||!/^\d{1,10}$/.test(item[0])||ids.has(item[0])||!texto(item[1])||
         !Number.isFinite(item[2])||item[2]<=0||item[2]>anterior)return false;
      ids.add(item[0]);anterior=item[2];
    }
    if(dep!=='all')totalRutas+=grupo.count;
  }
  if(totalRutas!==d.profile.origins.all.count||Object.keys(d.top||{}).length!==50)return false;
  const orden=new Set();
  for(const [par,r] of Object.entries(d.top)){
    if(!/^\d{8}-\d{8}$/.test(par)||!Array.isArray(r)||r.length!==5||!entero(r[0])||
       r[0]<1||r[0]>50||orden.has(r[0])||!entero(r[1])||!entero(r[3])||
       ![r[2],r[4]].every(n=>Number.isFinite(n)&&n>=0))return false;
    orden.add(r[0]);
  }
  return true;
}

// Las mismas señales sirven cuando solo queda disponible el catálogo.
function temasDeVistas(){
  const perfil='perfil-rutas-sicetac';
  const esZoom=/\b(zoom|pareto|bloque|por corredor|todos los corredores)\b/;
  const esAcceso=/\baccesos?(?: logisticos?)? (?:de |a )?bogota\b|\bzoom (?:al |del |de |en el )?tipo de carga\b/;
  const esTop=/\btop ?50\b/;
  const masLargas=/\b(largas?|mayor (?:distancia|longitud|kilometraje)|mas (?:kilometros|km)|mayor recorrido)\b/;
  const otroExtremo=/\b(mas cortas?|menor (?:distancia|longitud)|mas montanosas?|mas despavimentadas?)\b/;
  const esPerfil=/\b(perfil de (?:las )?rutas?|rutas? extremas?)\b/;
  const mercancias=/\b(mercancias?|productos?|tipos? de carga|pareto)\b/;
  const guia=/\b(donde|en que (?:reporte|seccion)|filtros?|filtr\w+|como (?:veo|consulto|selecciono)|ubico|encuentro|abre|abrir)\b/;
  function sentidos(q){
    const ids=[];
    if(/\b(salidas?|sale|salen|salio|salieron|saliendo|salia|salian|despachados desde|desde bogota|bogota (?:(?:a|hacia|para) )?(?:todos (?:los )?)?destinos|origen (?:en )?bogota|de bogota (?:hacia|a|para) (?:todos|destinos)|con origen en bogota)\b/.test(q))ids.push('salida_bogota');
    if(/\b(entradas?|entra|entran|entraron|entro|llega\w*|ingres\w*|recib\w*|origenes (?:a )?bogota|(?:viajes a|toneladas a|destino|destino en|hacia) bogota)\b/.test(q))ids.push('entrada_bogota');
    if(/\b(pasos?|pasan|pasaron|atraviesan|atravesaron|bi[sz]agras?)\b/.test(q))ids.push('paso_probable_bogota');
    return ids;
  }
  const presupuesto='presupuesto-transporte-2027';
  const otraConsulta=/\b(20(?!00|27)\d\d|historico\w*|observad\w*|indice|precio actual|v1|v2|reducido|combinado|288|230|cotiza\w*|tarifa oficial|pago\w*|pagado\w*)\b/;
  function preferencia(q){
    // Simular el costo de una ruta es distinto de consultar un pago o el alza aislada del ACPM.
    const costo=/\b(costos?|costes?|costar\w*|cuesta\w*|fletes?)\b/.test(q);
    const trayecto=/\b(viajes?|trayectos?|rutas?|transporte|mover (?:la |mi )?carga)\b/.test(q);
    if(!otraConsulta.test(q)&&(
       /\bsimul\w*\b/.test(q)&&(costo||trayecto&&!/\b(diesel|acpm|galon)\b/.test(q))||
       /\b(estim\w*|proyect\w*|calcul\w*)\b/.test(q)&&/\bcostos?\b/.test(q)&&(trayecto||/\bcarga\b/.test(q))
    ))return presupuesto;
    // La proyección 2027 es una ficha de navegación, separada del diésel a H8
    // y de las series históricas del ACPM. También aplica en modo solo catálogo.
    if(/\b(diesel|acpm)\b/.test(q)&&/\bhoras logist\w*\b/.test(q)&&
       /\b(simul\w*|ajust\w*|escenarios?|presupuest\w*)\b/.test(q)&&!otraConsulta.test(q))
      return 'presupuesto-transporte-2027';
    if(/\b2027\b/.test(q)&&(
       /\bpresupuest\w*\b/.test(q)||
       /\b(simul\w*|escenarios?|proyect\w*|estim\w*|sube|subiera|alza|impacto|costara\w*|costaria\w*)\b/.test(q)&&
       /\b(diesel|acpm|galon|horas logist\w*|carga|transport\w*|fletes?|rutas?|viajes?|sicetac)\b/.test(q)||
       /\bcostos? (?:de |del )?transporte\b/.test(q)&&!/\b(indice|historico|observado)\b/.test(q)
    ))return 'presupuesto-transporte-2027';
    if(/\b(?:rutas?|variantes?)\b/.test(q)&&/\bsicetac\b/.test(q)&&
       /\b(?:catalogo|cuantas rutas|numero de rutas|cantidad de rutas)\b/.test(q)&&
       !/\b(?:costos?|horas|indice|presupuesto|combustible|acpm|diesel|vehiculo|top 50)\b/.test(q))return perfil;
    if(esPerfil.test(q)||(masLargas.test(q)||otroExtremo.test(q))&&/\b(rutas?|trayectos?|sicetac|corredores?)\b/.test(q))return perfil;
    if(esTop.test(q))return 'top';
    if(/\bsicetac\b/.test(q)&&/\brutas?\b/.test(q)&&/\b(departamento|origen|salen|desde|distancia|kilometros)\b/.test(q)&&
       !/\b(indice|costos?|tarifa|precio|combustible|acpm|diesel|horas|presupuesto|vehiculo)\b/.test(q))return perfil;
    if(/\b(?:entraron a|salieron de|entradas a|salidas de|paso probable por) bogota\b/.test(q)&&
       !/\bbogota (?:a|hacia|para) (?!todos |destinos)/.test(q))return 'access';
    if(esAcceso.test(q)||/\bbogota\b/.test(q)&&(esZoom.test(q)||mercancias.test(q)&&sentidos(q).length))return 'access';
    return '';
  }
  // Misma guía con el extracto verificado o solo con el catálogo. El costo se calcula en el reporte.
  function guiaPresupuesto(q,fuente,contexto){
    const sigue=contexto&&!otraConsulta.test(q)&&(
      /\b(escenarios|top 100|100 rutas|supuestos?|[0-8] ?(?:h|horas?)|como (?:lo )?simulo)\b/.test(q)||
      /\bsube el (?:acpm|diesel)$/.test(q)||
      /\b(ajust\w*|cambi\w*|simulo|simular)\b/.test(q)&&/\b(acpm|diesel|horas logist\w*)\b/.test(q));
    if(preferencia(q)!==presupuesto&&!sigue)return null;
    const seccion=/\b(metodo|metodologia|de donde sale|como se calcul\w*|supuestos?)\b/.test(q)?'metodo':
      /\b(100 rutas|top 100|bandas?|rangos? de distancia)\b/.test(q)?'rutas':
      /\b(escenarios|comparar|comparo)\b/.test(q)?'escenarios':'simular';
    const [name,body]={
      simular:['Abrir el simulador de costos 2027','Elige el origen, el destino, la variante de la ruta y el vehículo. Ajusta las horas de espera, cargue y descargue (hasta 8 en total) y el aumento del diésel por galón.'],
      escenarios:['Comparar escenarios','Elige tu ruta y vehículo. En la tabla, cruza la fila del aumento del diésel con la columna de horas logísticas. Selecciona un costo para probar esa combinación.'],
      rutas:['Ver las 100 rutas','Selecciona las 100 rutas nacionales o un rango de distancia. Busca el origen o el destino y elige una ruta para llevarla al simulador.'],
      metodo:['Ver los supuestos del cálculo','Revisa cómo se ajustan el componente laboral, los demás costos fijos, los variables por kilómetro y los peajes. El aumento del diésel se aplica por separado.']
    }[seccion];
    const note=seccion==='simular'?'El simulador te muestra el costo estimado por viaje. Para ver cuánto ahorrarías, deja fijo el diésel y cambia solo las horas.':'Los resultados son estimaciones para presupuestar.';
    return {kind:'orientacion',title:'Presupuesto de transporte 2027',body,note,
      sources:[{...fuente,name,url:fuente.url+'#'+seccion}],context:{refs:[presupuesto]},
      next:seccion==='simular'?['¿Cómo comparo los escenarios de diésel de 2027?','¿Dónde están las 100 rutas del presupuesto 2027?']:['Quiero simular el costo de mi viaje']};
  }
  return {perfil,esZoom,esAcceso,esTop,masLargas,otroExtremo,mercancias,guia,sentidos,preferencia,guiaPresupuesto};
}

function consultasDeVistas({d,norm,num,human,when,meses,calendario,temporal,metric,places,
                            answer,missing,clarify,example,comprensible,route}) {
  const {perfil,esZoom,esAcceso,esTop,masLargas,otroExtremo,mercancias,guia,sentidos,preferencia,guiaPresupuesto}=temasDeVistas();
  const {blocks,cut}=d.access;
  const ventana=p=>when(p.slice(0,4)+'01',p);
  const unidades=['viajes','toneladas'];
  const bloques=Object.keys(blocks);
  const corredores=[...new Set(bloques.flatMap(k=>Object.keys(blocks[k].corridors)))].filter(c=>c!=='__all__');
  const departamentos=Object.keys(d.profile.origins).filter(k=>k!=='all');
  const incluye=(q,t)=>(' '+q+' ').includes(' '+t+' ');
  // Se reconocen nombres completos. «Norte de Santander» no es «Santander».
  function opciones(q,lista){
    const candidatas=lista.filter(x=>incluye(q,norm(x)));
    return candidatas.filter(x=>!candidatas.some(y=>x!==y&&incluye(norm(y),norm(x))));
  }
  const anual=/\b(ano completo|todo el ano|todo (?:el )?20\d\d|anual|12 meses)\b/;
  const ambiguo=/\b(promedio|por cada|por viaje|por tonelada|vs|versus|comparar?|compara(?:do|cion)|diferencia|crecimiento|cambio|variacion|proyeccion|pronostico|diari\w*|meses|mensual\w*|dias?|hoy|ayer|pasado|anterior|seman\w*|trimestre\w*|semestre\w*|este mes|ultimo mes)\b|%/;
  const filtroAjeno=/\b(menos|excluy\w*|excepto|sin|solo|unicamente|vaci[oa]s?|porcentaje|participacion|por (?:cada )?(?:municipio|destino|origen|configuracion|vehiculo|tipo de carga)|(?:un|cada) (?:origen|destino|municipio)|ambos sentidos)\b/;
  function periodo(q,corte){
    const {points,yrs}=temporal(q);
    const y=corte.slice(0,4), fin=corte.slice(4);
    if(ambiguo.test(q)||anual.test(q)&&fin!=='12'||yrs.some(a=>a!==y)||
       points.some(p=>p.y&&p.y!==y)||/\beste ano\b/.test(q)&&calendario.slice(0,4)!==y)return false;
    if(!points.length)return !/\bmes\b/.test(q);
    if(points.length===1)return points[0].m===fin&&(fin==='01'||/\b(?:hasta|al corte de|acumulad\w* (?:a|hasta|al)) (?:el mes de )?(?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\w*\b/.test(q));
    return points.length===2&&points[0].m==='01'&&points[1].m===fin&&
      (/\b(?:ene(?:ro)?|20\d\d01)(?: (?:de |del )?20\d\d)? (?:a|al|hasta) \w+\b/.test(q)||
       /\bentre (?:ene(?:ro)?|20\d\d01)(?: (?:de |del )?20\d\d)? y \w+\b/.test(q));
  }
  const toda='__all__';
  const etiqueta=c=>c===toda?'Todos los corredores':c;
  const filtros=(b,c,m)=>`Bloque «${blocks[b].label}», Corredor «${etiqueta(c)}» y Métrica «${human(unidades[m])}»`;
  function contexto(b,c,m){
    return {topic:'access',view:b?'zoom':'kpis',flow:b,corridor:c,m,a:cut.slice(0,4)+'01',p:cut};
  }
  function tarjeta(m){
    const toneladas=m===1;
    const titulo=toneladas?num(d.access.millions,1)+' millones de toneladas':num(d.access.trips)+' viajes';
    return answer('observado',titulo,
      'La ventana comparable suma entradas, salidas y pasos probables por Bogotá. Excluye los recorridos internos de la ciudad.',
      ['access'],{label:`Accesos logísticos de Bogotá · ${ventana(cut)}`,
        value:toneladas?d.access.millions:d.access.trips,unit:toneladas?'millones de toneladas':'viajes',
        note:'El reporte usa viajes con pago. Los pasos probables se infieren del origen y el destino declarados al RNDC.',
        context:contexto(null,null,m),next:[example.access[1],example.access[0]]});
  }
  function zoom(b,c,m,ranking=false,orientar=false){
    const fila=blocks[b].corridors[c], unidad=unidades[m], texto=filtros(b,c,m);
    const total=num(fila[unidad])+' '+unidad;
    const seleccion=`En «Zoom al tipo de carga» elige ${texto}.`;
    const lista=fila.leaders[unidad];
    const detalles=ranking?lista.map(([nombre,naturaleza,v])=>[nombre+' · '+naturaleza,num(v)+' '+unidad]):[];
    const titulo=orientar?'Zoom al tipo de carga':ranking?'Mercancías con más '+unidad:total;
    const cuerpo=orientar||ranking?seleccion+` El filtro suma ${total}.`+
      (c===toda?' Cambia «Corredor» para ver una sola puerta.':''):seleccion;
    const nota=b==='paso_probable_bogota'?'El paso es probable. La clasificación se infiere del origen y el destino, sin seguimiento GPS.':
      'El reporte cuenta viajes con pago. La puerta logística se estima con el origen y el destino declarados al RNDC.';
    return answer(orientar?'orientacion':b==='paso_probable_bogota'?'estimado':'observado',titulo,cuerpo,['access'],{
      value:fila[unidad],unit:unidad,label:`${blocks[b].label} · ${etiqueta(c)} · ${ventana(cut)}`,
      details:detalles,note:nota,context:{...contexto(b,c,m),ranking},showProof:orientar,
      next:[m?'¿Y en viajes?':'¿Y en toneladas?',b==='entrada_bogota'?'¿Y las salidas?':'¿Y las entradas?',
            ranking?'¿Cuántos viajes muestra la ventana comparable de Accesos de Bogotá?':'¿Qué mercancías lideran ese filtro?']});
  }
  // El validador general sigue cubriendo palabras conocidas. Se retiran solo las
  // expresiones propias de estas vistas, sin autorizar productos ni vehículos.
  const especiales=new Set(`
    bogota logistico logistica logisticos logisticas acumuladas acumularon acumula acumulacion
    ventana comparable comparables tarjeta tarjetas principal kpi zoom seccion tipo tipos pareto bloque bloques
    metrica metricas filtro filtros filtrar filtra filtrando uso usa usar aplico aplicar disponibles disponible
    utilizar utiliza seleccionar selecciono elijo elegir debo hago encuentro encontrar ubico aparece aparecen
    figura figuran lideran mayores generan encabezan concentran origenes destinos puerta puertas mercancias
    mercancia productos producto salen entran entro entra ingresan ingreso atraviesan atravesaron pasaron
    pasos probables bisagra bisagras bizagra bizagras modelada donde enlace ese esa ahi ves ve resume resumen
    verificar abre abrir arroja indica refleja corresponden mostro dio reportan operaciones tuvo segun
    fila tramo posicion reporta ven verlos volumen equivalen resumida
  `.trim().split(/\s+/));
  function aceptada(q,geos=[]){
    return comprensible(q.split(' ').map(w=>especiales.has(w)?'de':w),geos);
  }
  function acceso(q,s,report){
    const explicito=esAcceso.test(q);
    const limpio=q.replace(/\baccesos?(?: logisticos?)? (?:de |a )?bogota\b/g,'accesos')
      .replace(/\bbogota (?:d c|dc)\b/g,'bogota');
    const previo=s.topic==='access';
    const activo=report==='access'||previo;
    const flujo=sentidos(limpio), tieneCiudad=/\bbogota\b/.test(limpio);
    const merc=mercancias.test(q.replace(/\bzoom (?:al |del |de |en el )?tipo de carga\b/g,'zoom'));
    const esGuia=guia.test(q);
    const nombre=metric(limpio);
    const local=esZoom.test(q)||/\b(ventana|comparable|kpi|tarjetas?|bloques?|bizagras?|accesos?)\b/.test(q);
    const sigue=previo&&/^(y |ahora |solo |tambien |para |en |con |por |compara|del |que mercancias|cuales)/.test(q);
    // Un corredor nombrado también permite guiar cuando no dicen «Bogotá».
    const porCorredor=flujo.length&&nombre!==null&&opciones(limpio,corredores).some(x=>norm(x)!=='indeterminado');
    const coincide=explicito||porCorredor||tieneCiudad&&(flujo.length||local)||
      activo&&(local||flujo.length||sigue||merc||nombre!==null&&(!s.topic||previo));
    if(!coincide)return null;
    if(!explicito&&(/\b(sicetac|nacional\w*|pais|colombia|scorecard|indice|cargues?|descargues?|manifiestos?|diesel|acpm|precios?|costos?|flete\w*|puertos?|combustible|horas|top|ranking)\b/.test(q)||
       /\b(camion\w*|vehicul\w*|tractomula\w*)\b/.test(q)&&nombre===null||
       /\b(cruza\w*|combina\w*|diferencia entre)\b/.test(q)))return null;
    const geo=places(limpio.split(' '));
    if(!explicito&&!local&&(geo.length>1||geo.some(x=>!x.options.some(t=>t.code==='11001000'))))return null;
    if(!explicito&&!local&&!flujo.length&&!merc&&!sigue&&
       (nombre===null||/\b(intermunicipal\w*|urban\w*|rndc|rutas?|capitales|pagos?)\b/.test(q)))return null;
    if(!explicito&&!local&&!activo&&nombre===null&&!merc)return null;
    const buscados=opciones(limpio,corredores);
    const todos=/\b(todos (?:los )?(?:destinos y )?corredores|todas las puertas)\b/.test(limpio);
    const general=/\b(ventana|comparable|tarjeta|kpi|tres bloques|todos los bloques|carga modelada)\b/.test(q);
    const m=nombre??(previo&&!explicito?s.m:null)??(merc||esZoom.test(q)||/carga modelada/.test(q)?1:0);
    const b=flujo[0]||(!general&&previo&&!explicito?s.flow:null);
    const c=buscados[0]||(!todos&&previo&&!explicito&&s.corridor&&(sigue||!flujo.length)?s.corridor:toda);
    const sugerencias=[example.access[1],'Viajes de la ventana comparable de Accesos de Bogotá'];
    const fallo=texto=>missing(texto,['access'],sugerencias);
    if(!periodo(q,cut))return fallo(`Accesos muestra el acumulado de ${ventana(cut)}. La vista no permite comprobar un mes aislado ni otra ventana. Puedes consultar el acumulado o elegir un corredor en «Zoom al tipo de carga».`);
    if(!b&&!buscados.length&&(esGuia||merc||esZoom.test(q))&&(local||explicito||activo)&&
       !/\b(cuant[oa]s?|cuanto|cuanta|total|cantidad|numero)\b/.test(q))
      return answer('orientacion','Zoom al tipo de carga',
        'En Bloque elige «Bogotá → destinos», «Orígenes → Bogotá» o «Bizagras». En Corredor deja «Todos los corredores» o selecciona uno. En Métrica elige «Toneladas» o «Viajes».',
        ['access'],{label:'Accesos logísticos de Bogotá · '+ventana(cut),next:example.access,context:{topic:'access',m,pending:true}});
    if(flujo.length>1||buscados.length>1||todos&&buscados.length||b&&!Object.hasOwn(blocks[b].corridors,c))
      return fallo('Esa combinación de bloque y corredor no identifica una sola vista del Zoom. Elige un sentido y un corredor de su lista.');
    if(/\b(viajes?|despachos?)\b/.test(q)&&/\b(toneladas?|tonelaje)\b/.test(q))
      return clarify('¿Viajes o toneladas?','El Zoom muestra una métrica a la vez.',example.access,['access']);
    const sinCorredor=buscados.length?limpio.replace(norm(c),'corredor'):limpio;
    if(![0,1].includes(m)||filtroAjeno.test(limpio)||!aceptada(sinCorredor)||
       /\b(urban\w*|intermunicipal\w*|valor|pago cero|municipio|ruta\w*|flete\w*|dinero|costo\w*|unidad|por mes|cada mes|anterior|frente|contra|entre ciudades|solo un|por producto|por naturaleza)\b/.test(limpio)||
       /\b(mercancia|producto) (?:de |del |en )?(?!que\b|con\b|por\b|representa\b|lidera\b|tiene\b)\w+/.test(limpio))
      return fallo('No puedo validar esa combinación de filtros. En «Zoom al tipo de carga» puedes elegir Bloque, Corredor y Métrica y revisar las mercancías que aparecen en la vista.');
    if(/\b(?:cuant[ao]s|cantidad de|numero de) (?:mercancias|productos|tipos)\b/.test(limpio))
      return fallo('El Zoom muestra las mercancías principales. No presenta el número total de mercancías distintas.');
    if(!b){
      if(!merc&&!esZoom.test(q)&&!buscados.length&&!todos&&(nombre!==null||general||previo&&s.view==='kpis')&&
         (general||explicito||activo&&!tieneCiudad))return tarjeta(m);
      return answer('aclarar','¿Qué bloque de Accesos quieres ver?',
        'En «Zoom al tipo de carga» elige Bloque (Bogotá → destinos, Orígenes → Bogotá o Bizagras), Corredor y Métrica (Toneladas o Viajes).',
        ['access'],{next:[example.access[1],example.access[0],'Viajes de paso probable por Bogotá'],context:{topic:'access',m,pending:true}});
    }
    if(!todos&&!buscados.length&&!esGuia&&!merc&&/\b(por (?:el |cada )?corredor|cada corredor|un corredor|entre corredores|por puerta)\b/.test(q))
      return clarify('¿Cuál corredor?', 'Elige un corredor del bloque o pide el total de todos los corredores.',
        Object.keys(blocks[b].corridors).slice(0,3).map(x=>'Por '+etiqueta(x)),['access'],contexto(b,toda,m));
    return zoom(b,c,m,merc||!!(sigue&&s.ranking&&!general),esGuia);
  }

  function distancias(q,s){
    const siguiendo=s.topic==='profile'&&/^(?:y |ahora |desde |para |con origen )/.test(q)&&
      !/\b(diesel|viajes?|pagos?|toneladas?|cargues?|costos?|indice|precio|flete|top 50)\b/.test(q);
    if(preferencia(q)!==perfil&&!siguiendo)return null;
    const {cut:fecha,origins}=d.profile;
    const [y,mm,dd]=fecha.split('-');
    const fechaCorte=`${+dd} de ${meses[+mm-1]} de ${y}`;
    const opcionesPerfil=example[perfil];
    const paso='En «Departamento origen» elige el departamento. En «Rutas extremas» elige «Más largas» y deja «Buscar ruta» vacío.';
    if(otroExtremo.test(q)&&!masLargas.test(q)){
      if(/\b(mas cortas?|menor (?:distancia|longitud))\b/.test(q))
        return missing('Perfil ordena las rutas por mayor distancia. No puedo validar el extremo de menor longitud en esa tabla.',[perfil],opcionesPerfil);
      return answer('orientacion','Perfil de rutas SICETAC',
        'Selecciona «Departamento origen» y en «Rutas extremas» elige «Más montañosas» o «Más despavimentadas».', [perfil],{next:opcionesPerfil});
    }
    const deps=opciones(q,departamentos);
    const general=/\b(todos los departamentos|colombia|nacional|todo el pais)\b/.test(q);
    const dep=deps[0]||(!general&&siguiendo?s.dep:'all');
    const sinDep=(deps.length?q.replace(norm(dep),'departamento'):q)
      .replace(/\b(?:filtro|filtrar|selecciono|seleccionar) por (?:el )?departamento\b/g,'filtrar');
    const contar=/\b(cuantas rutas|numero de rutas|cantidad de rutas)\b/.test(q)&&!masLargas.test(q);
    if(!masLargas.test(q)&&!siguiendo&&!contar)return answer('orientacion','Perfil de rutas SICETAC',
      'Usa «Departamento origen» y «Rutas extremas» para ordenar por distancia o terreno. En «Buscar ruta» escribe el ID, la ciudad o el corredor.',
      [perfil],{next:opcionesPerfil});
    const noDato=texto=>missing(texto+' '+paso,[perfil],opcionesPerfil);
    const {points,yrs}=temporal(q);
    if(points.length||yrs.some(v=>v!==y)||ambiguo.test(q)||anual.test(q))return noDato(`El perfil de rutas disponible tiene corte del ${fechaCorte}.`);
    if(deps.length>1||general&&deps.length||!origins[dep]||
       /\b(hacia|destino|llegan|terminan|hasta|entre|a departamento|por departamento|por ciudad|municipio|municipal|intermunicipal|cortas?|costos?|viajes?|valor|tarifa|pagos?)\b/.test(sinDep)||
       !sinDep.split(' ').every(w=>/^(?:a|al|ahora|abre|buscar|busco|cual|cuales|como|con|consultar|consulto|corredores?|cuant[ao]s?|cantidad|numero|registradas|catalogo|corresponden|tengo|dame|de|debo|del|desde|departamentos?|distancia|donde|el|en|encuentro|es|estan|extremas?|filtrar|filtros?|hay|informe|kilometraje|kilometros?|km|la|largas?|las|los|longitud|mas|mayor|me|mide|miden|muestra|muestrame|nacional|origen|originan|para|parten|perfil|por|primeras?|puedo|que|quiero|mostrarlas|total|recorrido|reporte|rutas?|saber|salen|saliendo|sale|se|segun|sicetac|son|tienen|tiene|todos|top|tres|dos|trayectos?|usar|utilizar|ver|verlas|veo|y|colombia|pais|todo|[123]|20\d\d)$/.test(w)))
      return noDato('No puedo confirmar el orden con ese destino, origen o filtro adicional.');
    const grupo=origins[dep], cantidad=/\b(1|la ruta|la mas larga)\b/.test(q)?1:/\b(2|dos)\b/.test(q)?2:3;
    const rows=grupo.longest.slice(0,cantidad);
    const nombre=dep==='all'?'Todos':human(dep);
    const km=x=>x.toLocaleString('es-CO',{maximumFractionDigits:2})+' km';
    const titulo=rows.length===1?'Ruta más larga':'Rutas más largas';
    const pasos=`Elige Departamento origen «${nombre}» y Rutas extremas «Más largas». Deja «Buscar ruta» vacío.`;
    if(contar&&dep==='all')return answer('observado',num(grupo.count)+' rutas SICETAC',
      'Es el total de identificadores con composición vial disponible en el catálogo nacional.',[perfil],{
      value:grupo.count,unit:'rutas',label:`Todos los departamentos · Corte del ${fechaCorte}`,
      note:'Cada ID identifica una variante vial. Puede haber varias para el mismo origen y destino.',
      context:{topic:'profile',dep,view:'kpiRutas'},next:['¿Y las más largas?']});
    if(contar)return answer('observado',num(grupo.count)+' rutas SICETAC',pasos,[perfil],{
      value:grupo.count,unit:'rutas',label:`Departamento origen «${nombre}» · Corte del ${fechaCorte}`,
      note:'Se cuentan todos los ID que coinciden, aunque la tabla muestre solo las primeras filas.',
      context:{topic:'profile',dep,order:'topLargas'},next:['¿Y las más largas?']});
    return answer('observado',titulo+(dep==='all'?' de Colombia':' desde '+nombre),
      pasos,[perfil],{...(rows.length===1?{value:rows[0][2]}:{}),label:`Perfil de rutas SICETAC · Corte del ${fechaCorte}`,unit:'km',
        details:rows.map(([id,n,k])=>[`ID ${id} · ${n.replace(' _ ',' → ')}`,km(k)]),
        note:`${num(grupo.count)} rutas coinciden. Cada ID identifica una variante, aunque se repitan las ciudades.`,
        context:{topic:'profile',dep,order:'topLargas'},next:['¿Y desde el Valle del Cauca?','¿Y en todos los departamentos?']});
  }
  function trayecto(q,s,report){
    const nombrado=esTop.test(q);
    if(!nombrado&&report!=='top')return null;
    const posicion=/\b(?:(?:puesto|fila|posicion|ruta) (?:numero )?(\d{1,2})|(?:primer puesto|primera (?:fila|posicion|ruta)))\b/.exec(q);
    const puesto=posicion&&Number(posicion[1]||1);
    const limpio=q.replace(/\btop ?50\b/g,'top').replace(/\b(?:bogota )?bogota d c\b/g,'bogota dc')
      .replace(posicion?.[0]||'','').trim().replace(/ +/g,' ');
    const words=limpio.split(' '),geo=places(words);
    const m=metric(limpio);
    if(!nombrado&&(/\b(diesel|acpm|sicetac|pagad\w*|pago\w*|puertos?|accesos|cargues?|descargues?|indice|valor)\b/.test(q)||geo.length!==2))return null;
    if(nombrado&&posicion&&geo.length===0&&[0,1].includes(m)){
      const par=Object.keys(d.top).find(k=>d.top[k][0]===puesto);
      if(!par||!periodo(limpio,d.cut)||filtroAjeno.test(limpio)||!aceptada(limpio)||
         /\b(pagados?|pago\w*|intermunicipal\w*|urban\w*|mercancias?|productos?|tipos?)\b/.test(q))
        return missing('No puedo validar esa posición con los filtros indicados.',['top'],example.top);
      return route(limpio,{},par,m);
    }
    if(geo.length!==2||m===null){
      if(nombrado&&geo.length===1&&m!==null)return clarify('¿Cuál es el origen y el destino?',
        'El Top 50 muestra pares de municipios. Para un recorrido interno escribe la ciudad dos veces.',example.top,['top']);
      return null;
    }
    if(geo.some(x=>x.options.length!==1))return clarify('Precisa los dos municipios','Puedes escribir los códigos DANE de origen y destino.',example.top,['top']);
    const par=geo.map(g=>g.options[0].code);
    if(/\b(?:hacia|hasta|a) [a-z ]+ (?:desde|saliendo de|procedente de) [a-z ]+/.test(limpio)&&
       !/\bdesde [a-z ]+ (?:a|hasta|hacia)\b/.test(limpio))par.reverse();
    if(posicion&&d.top[par.join('-')]?.[0]!==puesto)
      return missing('Esa posición no corresponde al par de municipios indicado.',['top'],example.top);
    if(!periodo(limpio,d.cut))return missing(`El detalle del Top 50 muestra ${ventana(d.cut)}. No atribuyo esa cifra a otro período.`,['top'],example.top);
    if(![0,1].includes(m)||filtroAjeno.test(limpio)||!aceptada(limpio,geo)||/\b(pagados?|pago\w*|positivo\w*|mercancias?|productos?|tipos?|configuracion|bloque|metrica|viajes .+ toneladas|toneladas .+ viajes|vehicul\w*|ambos|regreso|vuelta|retorno|inverso|contra|corredores|ciudades)\b/.test(limpio)||
       (par[0]===par[1]?/\bintermunicipal\w*\b/:/\b(urban\w*|intramunicipal\w*)\b/).test(limpio))
      return missing('El Top 50 cuenta los viajes del par completo. No puedo validar ese desglose en la fila.', ['top'],example.top);
    return route(limpio,{},par.join('-'),m);
  }

  function consultar(q,s,report){
    if(s.refs?.length&&/^(?:y )?(?:de donde (?:sale|salen|viene|vienen)|donde (?:lo |la )?(?:compruebo|verifico|veo)|fuente)(?: (?:ese dato|esa cifra|eso))?$/.test(q))return null;
    const r=distancias(q,s)||trayecto(q,s,report)||acceso(q,s,report);
    return r?{...r,localView:true}:null;
  }
  function indexar(add){
    const filtro={a:cut.slice(0,4)+'01',p:cut};
    add(d.access.trips,0,'access',`Viajes en Accesos de Bogotá · ${ventana(cut)}`,
      ()=>tarjeta(0),'access',{...filtro,m:0});
    for(const b of bloques)for(const [c,f] of Object.entries(blocks[b].corridors)){
      for(const m of [0,1])add(f[unidades[m]],0,'access',
        `${unidades[m]} · ${blocks[b].label} · ${etiqueta(c)} · ${ventana(cut)}`,
        ()=>zoom(b,c,m),'access',{...filtro,m,flow:b,corridor:c});
    }
  }
  function filtroDeCifra(q){
    const nombres=opciones(q,corredores);
    const limpio=nombres.reduce((texto,n)=>texto.replace(norm(n),'corredor'),q)
      .replace(/\baccesos?(?: logisticos?)? (?:de |a )?bogota\b/g,'accesos');
    return {limpio,key:nombres.length?'access':preferencia(q)};
  }
  function coincide(r,q){
    if(!periodo(q,cut)||filtroAjeno.test(q)||esTop.test(q)||/\b(nacional|urban\w*|puertos?)\b/.test(q))return false;
    const direcciones=sentidos(q.replace(/\b(de donde|donde) (sale|salen)\b/g,''));
    const seleccion=opciones(q,corredores);
    return direcciones.every(x=>x===r.flow)&&seleccion.every(c=>c===r.corridor)&&
      (!/\btodos los corredores\b/.test(q)||r.corridor===toda);
  }
  return {consultar,preferencia,guiaPresupuesto,indexar,coincide,periodo,filtroDeCifra};
}
if(typeof module!=='undefined'&&module.exports)module.exports={consultasDeVistas,vistasCoherentes,temasDeVistas};
