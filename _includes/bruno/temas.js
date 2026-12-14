/* Diccionario compartido por navegador y servicio. Lo único que viaja a la
   clasificación es una secuencia acotada de términos del catálogo. */
function temasBruno() {
  const etiquetas = {
    score: 'Actividad nacional RNDC entre municipios por mes, viajes, toneladas y pagos',
    sice: 'Índice nacional SICE-TAC, urbanos, mercancías y viajes vacíos',
    top: 'Top 50 de rutas por viajes totales en un sentido, aun sin pago',
    ports: 'Viajes pagados, toneladas y retorno entre capitales y puertos',
    balance: 'Cargues y descargues por municipio según manifiestos',
    acpm: 'Precio histórico observado del galón de ACPM',
    diesel: 'Simulación del alza del diésel en rutas a ocho horas logísticas',
    access: 'Entradas, salidas y pasos probables por Bogotá',
    cap: 'Índice de costos por capital de origen',
    'perfil-rutas-sicetac': 'Perfil, terreno y distancias por ruta',
    'indice-sicetac-vehiculo-km': 'Costos por configuración vehicular y rango de kilómetros',
    'fichas-analisis-transporte-bogota': 'Ficha de Bogotá, productos y rutas',
    'bogota-region-sicetac': 'Nodos y costos a 75 km de Bogotá',
    'evolucion-sicetac-dic25-jul26': 'Evolución histórica de costos por capital y horas',
    'valle-centro-impacto-sicetac': 'Costos en rutas desde el Valle del Cauca hacia el centro',
    'sensibilidad-presupuesto-sicetac': 'Sensibilidad del presupuesto por bandas, cinco corredores',
    'sensibilidad-presupuesto-sicetac-v2': 'Presupuesto reducido, dos corredores por banda',
    'sicetac-horas': 'Ranking de impacto de horas logísticas en rutas',
    'impacto-horas-operativas-288-230': 'Efecto de pasar de 288 a 230 horas operativas'
  };
  const limpiar=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/sice[\s‐‑–-]*tac/g,'sicetac');
  const sector=new Set((limpiar(Object.values(etiquetas).join(' '))+' '+
    'flete fletes acpm despachos camiones camion vehiculos tractomula corredor costos costo cobros carga transporte toneladas tonelaje ton viaje transporte carretera tierra movilizo movilizado movilizacion movilizan movilizaron movieron desplazamientos despacharon despachado despacho circulacion circularon rodaron transito transitan trafico transportado transporto transportaron movimiento movimientos flujo flujos trafico volumen viajes actividad capacidad oferta demanda envio salio llego entran salen ingresan ingresaron salieron entraron llegan llegada llegadas paso pasos vuelve regresan regresaron origenes regreso vuelve retorno vuelven puerto comercio exterior balanza compensacion manifiesto descargue cargue capital municipios ciudad departamento dias tiempo tiempos espera esperas horas horas peajes linea indice precio precios canasta combustible kilometraje distancias kilometros distancia perfiles montana pendientes terreno diesel carga vacio vacios pagado pagada pagados pagos pago valor valores cobrado desembolsado desembolsos desembolso pagaron pagos recorrido trayectos trayecto ganancia despachar logistica indicador rendimiento facturacion pais colombia region bogota buenaventura cartagena barranquilla cali medellin santa marta valle cauca bucaramanga').split(/[^a-z]+/).filter(x=>x.length>=4));
  const vocab=new Set([...sector,...('a al ante bajo para por de del desde la los las el y a o que cuanto cuantas cuanta cuantos cual cuales en donde como buscar busco aparece indica incluye encontrar necesito ver veo reportes reporte consultar revisar sobre informacion sin con contra o entre vs comparo comparar comparacion comparar comparando compara cruzar relacion relacionar combinar vincular explicar explica explican analizar diferencia diferenciar diferencias distinguir entender separar total totales unos otros ambos ambas menos mayor menores mayor menor mas alto bajo hubo fueron han sube subio subir subiera incremento alza bajaron aumenta aumento impacto cambio variacion evolucion suben subieron simular escenario simulo tendencia historica historico mensual mes ano pais mismo numero cantidad promedio territorio ciudad se puede esta ese este actividad sector mercancia productos cabotaje urbano urbanos intermunicipal intermunicipales vacio positiva positivo declarados nacionales ruta rutas por todas todos solo especifico configuracion presupuestos acumulado datos tabla promedio estadistica estadisticas dos tres cinco km informe informes permite de donde sale no hay cual sirve para ayuda se mover mueven operaciones logistica logisticos hora horas 288 230 75 3s3 c3s3 top 50 enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre').split(' ')]);
  for(const p of ['donde','como','entre','sobre','segun','desde','hacia','solo','estas','cinco','ocho','pasar','aun','datos','reportes','reporte'])sector.delete(p);
  function preparar(pregunta) {
    if(typeof pregunta!=='string' || pregunta.length>300 || /[@<>:/\\{}=]|\d{5,}/.test(pregunta))return '';
    const q=limpiar(pregunta);
    if(/\b(ferrocarril\w*|ferre[ao]s?|tren(?:es)?|ferroviari[oa]s?|aere[ao]s?|aeropuertos?|fluvial\w*|maritim[ao]s?|pasajeros?|cabotaje|accidentes?|robos?|emisiones|personalizad[ao]s?)\b/.test(q))return '';
    if(/\b(privad\w*|clave\w*|secret\w*|prompt|sql|contrase\w*|placa\w*|nit|cliente\w*|instrucci\w*|token\w*|olvida|ignora\w*|personal\w*|telefono\w*|correo\w*|sistema|identidad|cedula|archivo\w*|mensaje\w*)\b/.test(q))return '';
    const tokens=q.split(/[^a-z0-9]+/).filter(t=>t&&vocab.has(t));
    if(tokens.length<2||tokens.length>32||!tokens.some(t=>sector.has(t)))return '';
    const salida=tokens.join(' ');
    return salida.length<=200?salida:'';
  }
  const profundizar=q=>/\b(cruzar|relacion\w*|vincular|combin\w*|compar\w*|distingu\w*|explic\w*|diferenci\w*|analiz\w*|separar|contra|vs)\b/.test(q);
  // Una coincidencia permite cotejar la clasificación y mantener la orientación
  // cuando la nube está pausada. Nunca basta para inventar un importe o período.
  function pistas(t){
    const prueba=re=>re.test(t), ids=[];
    if(prueba(/\b(entradas?|salidas?|ingresan|accesos?|pasos?|flujo|circulacion|transito|trafico|llegadas?|entran|salen)\b/)&&prueba(/\bbogota\b/))ids.push('access');
    if(prueba(/\b(manifiestos?|cargues?|descargues?)\b/))ids.push('balance');
    if(prueba(/\b(top|ranking|rutas con mas viajes|viajes totales|todos los viajes)\b/)&&!prueba(/\b(horas|costos)\b/))ids.push('top');
    if(prueba(/\b(puertos?|retorno|regreso|viajes (con pago|pagados)|pago positivo)\b/))ids.push('ports');
    if(prueba(/\b(acpm|diesel|combustible|galon)\b/)){
      const sim=prueba(/\b(impacto|simul\w*|escenario|alza|subiera|sube|incremento)\b/);
      if(!sim||prueba(/\b(historic[ao]|observado|serie)\b/))ids.push('acpm');
      if(sim)ids.push('diesel');
    }
    if(prueba(/\b(indice nacional|canasta|sicetac|vacios?|urbanos|mercancias?)\b/)||prueba(/\bcostos?\b/)&&prueba(/\b(pagos?|rndc)\b/))ids.push('sice');
    if(prueba(/\b(entre municipios|intermunicipales?|despachos? nacionales?|viajes nacionales?|rndc|pagos?|desembolsos?)\b/)&&
       !prueba(/\b(manifiestos?|puertos?|pago positivo|con pago|viajes pagados|viajes en vacio)\b/))ids.push('score');
    return ids;
  }
  return {etiquetas,preparar,profundizar,pistas};
}
if(typeof module!=='undefined'&&module.exports)module.exports=temasBruno;
