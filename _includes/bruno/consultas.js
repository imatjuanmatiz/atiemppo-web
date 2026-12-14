/* Consultas habituales que se pueden resolver con el catálogo y las series públicas.
   Una pregunta con un filtro sin cobertura no hereda el total del sector. */
function consultasFrecuentes({d,fechaWeb,answer,guide,clarify,missing,example,meta,places,metric,
  date,when,dates,temporal,scopeOf,aggregate,num,money,balance}) {
  const inter=d.activity.inter, corte=d.cut;
  const opciones=(p)=>['Viajes intermunicipales','Toneladas intermunicipales','Valor pagado intermunicipal'].map(x=>x+' en '+p);
  function resumen(a,p){
    const valores=[0,1,2].map(m=>aggregate(a,p,'inter',m));
    if(!valores.every(Number.isFinite))return missing('La serie nacional llega a '+date(corte)+'. Prueba con el último mes publicado.',['score'],opciones(date(corte)));
    const [viajes,toneladas,pagos]=valores;
    const periodo=when(a,p);
    return answer('observado','Así se movió la carga en Colombia',
      'El RNDC registra estos movimientos entre municipios distintos. Puedes incluir los viajes urbanos o comparar con otro período.',['score'],
      {label:'Movimientos intermunicipales · '+periodo,
        details:[['Viajes',num(viajes)],['Toneladas',num(toneladas,1)],['Valor pagado',money(pagos)+' COP']],
        context:{topic:'national',p,a,scope:'inter',m:0},
        next:[a===p?'Compara con el mes anterior':'Compara con el año anterior','¿Y contando los urbanos?','¿Y en toneladas?']});
  }
  return (q,s,report)=>{
    if(!s.pair&&/^(?:y )?(?:cuantos (?:viajes )?(?:hicieron |hubo )?)?(?:la ruta )?(?:al reves|en sentido contrario|de regreso)$/.test(q))
      return clarify('¿Qué trayecto quieres invertir?','Dime el origen y el destino. Después puedes consultar el regreso sin volver a escribir la ruta.',[example.top[1],example.ports[0]],['top','ports'],{topic:'route',pending:true,m:0});
    if(!s.refs?.length&&/^(?:y )?(?:de donde (?:sacan|sacas|proviene|provienen|sale|salen|vienen|obtienen)|cual es la fuente de|cuales son (?:las |sus |tus )?fuentes(?: de)?) (?:la informacion|los datos|estos datos|estas cifras|informacion|datos|las cifras|los reportes)(?: de (?:los )?reportes)?$/.test(q))
      return answer('orientacion','Fuentes de los reportes','Los viajes, las toneladas y los pagos vienen del RNDC. Los costos de referencia se consultan en el SICE-TAC. En cada reporte puedes revisar la fecha, los filtros y la metodología.',[meta,'score','sice'],{next:['¿Hasta qué fecha hay datos?','¿Qué diferencia hay entre RNDC y SICE-TAC?']});
    if(/\b(descarga(?:r|rlo)?|bajar|descargo|imprimir|guardar|exportar)\b/.test(q)&&/\b(reporte|informe|pdf|excel|tablero|archivo)\b/.test(q)&&
       !/\b(de|sobre|para|con|los datos)\b/.test(q)){
      const k=s.refs?.length===1&&Object.hasOwn(d.reports,s.refs[0])?s.refs[0]:report;
      return answer('orientacion','Abre el reporte para guardarlo','Usa el enlace del reporte. Si quieres una copia en PDF, puedes usar «Imprimir» en el navegador y elegir «Guardar como PDF». Revisa la vista previa, porque los filtros y mapas interactivos pueden cambiar al imprimir.',[k],{next:['¿Qué reportes hay?']});
    }
    if(/^(?:que (?:datos|cifras|informacion|reportes|sabes|tienes)(?: me)?(?: tienes| tienen| hay| hay disponibles)? (?:del?|sobre el|sobre)|como (?:va|esta|se mueve)|resumen (?:de|del)) (?:el |la )?(?:transporte(?: de carga)?|carga|sector)(?: (?:en|de) colombia| nacional| colombiano)?(?: este ano| en lo que va del ano)?$/.test(q)||
      /^(?:cual es |dame |muestrame )?(?:el |los )?(?:ultimos? (?:datos?|registro|corte|reporte)|(?:datos?|cifras?) mas recientes?) (?:del?|segun el) rndc$/.test(q)){
      const anual=/\b(este ano|lo que va del ano)\b/.test(q);
      if(anual&&fechaWeb.slice(0,4)!==corte.slice(0,4))return missing('El último mes publicado del RNDC es '+date(corte)+'. Aún no tengo cifras del año que empieza.',['score'],opciones(date(corte)));
      return resumen(anual?corte.slice(0,4)+'01':corte,corte);
    }
    if(!s.topic&&/^(?:hay|tienes|tienen|hay disponibles|puedo ver|puedo consultar|me puedes mostrar) (?:informacion|datos|cifras|reportes)(?: del? (?:ano )?| para (?:el )?(?:ano )?| en (?:el )?(?:ano )?)20\d{2}$/.test(q)){
      const y=q.slice(-4), lista=Object.keys(inter).filter(p=>p.startsWith(y)).sort();
      if(!lista.length)return missing('La serie intermunicipal aquí va de '+date(Object.keys(inter).sort()[0])+' a '+date(corte)+'. Otros reportes tienen su propio corte.',['score','sice'],['¿Hasta qué fecha hay datos?']);
      return resumen(lista[0],lista.at(-1));
    }
    if(!s.topic&&temporal(q).points.length===2&&metric(q)===null&&!scopeOf(q)&&
       /^(?:como |que )?(?:se )?(?:compar\w*|vari\w*|cambi\w*|diferencia)\b/.test(q)&&
       !/\b(costo\w*|indice|sicetac|acpm|diesel|cargues?|descargues?|combustible|rutas?|fletes?)\b/.test(q)&&!places(q.split(' ')).length){
      const t=dates(q,corte,{},true);
      if(!t.bad&&t.other&&t.other!==t.p&&inter[t.p]&&inter[t.other]){
        const periodo=date(t.p)+' frente a '+date(t.other);
        return clarify('¿Qué indicador quieres comparar?','Puedo comparar '+periodo+' con la misma cobertura intermunicipal.',opciones(periodo),['score'],{topic:'national',p:t.p,a:t.p,scope:'inter',comparison:t.other});
      }
    }
    if(/\b(rutas?|trayectos?|corredores?|top)\b/.test(q)&&/\b(mas|menos|top|ranking|principales|mayor)\b/.test(q)&&
      /\b(tractomulas?|tractocamiones?|camiones|vehiculos|configuracion|carrocerias?|remolques?|c?[234]s[0-9]|c[234](?:m10)?|[234] ejes|refrigerados?|furgones?|estacas|dobletroques?|cisternas?)\b/.test(q.replace(/\b(?:top|primeras?|las) \d+\b/g,''))&&
      !/\b(costo\w*|sicetac|horas|presupuesto|kilometros|combustible|acpm|diesel)\b/.test(q))
      return answer('orientacion','El ranking reúne distintos vehículos','El Top 50 ordena los trayectos por viajes y no separa esa clase de vehículo. Si te interesa una configuración, en cargue y descargue puedes explorar sus manifiestos por municipio y mes.',['top','balance'],{next:['Top 3 rutas intermunicipales','Cargues 3S3 en Buenaventura']});
    if(/\b(carga(?:n)? mas (?:de (?:lo )?que |que )(?:se )?descarga(?:n)?|descarga(?:n)? mas (?:de (?:lo )?que |que )(?:se )?carga(?:n)?|(?:mas|menos) (?:carga|descarga) que (?:carga|descarga))\b/.test(q)&&
       !/\b(toneladas?|tonelaje|viajes|peso|pesos|valores?|mercancias?|pagos?|vehiculos?|camiones|tractomulas?|productos?|cafe|granel|contenedores?|flota)\b/.test(q)){
      const lugares=places(q.split(' '));
      if(lugares.length===1&&lugares[0].options.length===1&&
         !/\b(semana|ayer|hoy|diari\w*|meses|por dia|promedio|trimestre|semestre|este mes|todo el ano|vaci\w*|costo\w*|flete\w*)\b/.test(q)){
        const r=balance(q,{},lugares[0].options[0]);
        if(Array.isArray(r.value)){
          const [a,b]=r.value;
          const texto=a===b?'Hubo tantos cargues como descargues.':'Hubo '+num(Math.abs(a-b))+' '+(a>b?'cargues más que descargues.':'descargues más que cargues.');
          r.body=texto+' '+r.body;
        }
        return r;
      }
    }
    if(/\b(mas caro|mas barato|mas costoso|cuesta mas|cuesta menos|comparar costos entre)\b/.test(q)&&!/\b(destino|trayecto|ruta|flete|cotizacion|combustible|acpm|diesel)\b/.test(q)){
      const ciudades=places(q.split(' '));
      if(ciudades.length===2&&ciudades.every(c=>c.options.length===1)){
        const capitales=ciudades.map(c=>c.options[0].name);
        return answer('orientacion','Compara la evolución de los costos','Un índice más alto indica un mayor cambio desde la base. Para saber desde cuál ciudad sale más caro el viaje, hay que fijar el destino, el vehículo y las horas de operación.',['cap','indice-sicetac-vehiculo-km'],{next:capitales.map(c=>'Índice SICE-TAC de '+c)});
      }
    }
    if(/\b(horas logist\w*|horas de (?:cargue|espera|operacion)|horas operativas)\b/.test(q)&&!/\b(288|230|kilometros|km|acpm|diesel|combustible|presupuesto|vehiculos?|municipios?|configuracion)\b/.test(q)&&
       /\b(impacto|efecto|afecta|afectan|costo\w*|sicetac|ranking|reporte\w*|consult\w*|donde|buscar)\b/.test(q))return guide(q,['sicetac-horas']);
    if(/\b(vias|estado de la via|red vial)\b/.test(q)&&!/\b(diesel|acpm|combustible|costos?|pagos?|indice|viajes)\b/.test(q))
      return answer('orientacion','Distancia y terreno de las rutas','En el perfil de rutas puedes revisar kilómetros y tipo de terreno. Para cierres y novedades de hoy consulta la información vial de las autoridades. Esta biblioteca no verifica el estado actual de las vías.',['perfil-rutas-sicetac'],{next:['¿Dónde veo el perfil de una ruta?']});
    return null;
  };
}
if(typeof module!=='undefined'&&module.exports)module.exports=consultasFrecuentes;
