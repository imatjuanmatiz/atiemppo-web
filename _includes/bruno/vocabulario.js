// Solo autoriza agregados cuando la pregunta no añade un filtro ajeno a la tabla.
// El vocabulario no se usa para interpretar operadores, fechas ni sentido.
function vocabularioPublico() {
  const palabras=`
  % a incluye incluyen contar cuantas variaban indicador fueron esos registran tuvieron registro abr abril accesos actual acumulada acumulado acumulados acumulamos acumulando adicionando ago agosto
  agrega agregado agregando agregar ahora al alcanzaron anadiendo ano anos anterior anteriores anual
  aumentaron aumento ayudas bajaron bajo balance bruno buen buenas buenos busca buscar cada calcula cambia
  cambiaron cambio carga cargada cargado cargaron carretera caso cayeron cayo cero cierre cifra cifras circularon
  ciudad ciudades colombia colombiana colombianas colombiano colombianos como compara comparacion comparada
  comparado comparalo comparame comparamos comparan comparando comparar compare comparemos comportamiento
  con conocer consulta consultar contando contar conteo contra contrario cop corredor corredores corrido
  corte crecieron crecimiento crecio creo cual cuales cuando cuanta cuantas cuanto cuantos cuenta cuentame
  cuentan dame dar darme dato datos dc de declarado declarados declararon del dentro desde despachos
  destino di dia dic dice diciembre diciendo diferencia digame dime dimelo dinero direccion disminucion
  disminuyeron disminuyo disponible durante ejecutaron ejemplo el en ene enero entonces entrada entradas
  entran entraron entre enviaron equivalen eran es esa ese eso esos esta estaba estaban estadistica
  estadisticas estan estas este estos excluir excluye excluyendo excluyo extremos favor feb febrero
  finalmente frente fue fueron ha habitual hacemos hacen hacia han hasta hay haz hicieron hizo hola hoy
  hubo ida igual incluidos incluir incluyamos incluyan incluye incluyendo incluyo incremento informa
  informe informes ingresaron interanual interanuales intermunicipal intermunicipales interurbanos
  intramunicipal intramunicipales inversa inverso jul julio jun junio la las le llegan llegaron llego lleva
  llevamos lo logistica los mantenido mar marzo mas may mayo mayor me mensual mes meses mi misma mismo
  monto montos mostrar mostraron movieron moviliza movilizacion movilizada movilizadas movilizado
  movilizados movilizaron movilizo movimiento movimientos movio muestra muestrame muestran muestre mueven
  municipal municipio municipios nacional nacionales necesito nivel no noches nov noviembre nuevos numero o
  oct octubre operacion origen otra pagada pagadas pagado pagados pagan pagaron pago pagos pais panorama
  para participacion participar pasa pasada pasado pasan pasaron paso periodo periodos permanece peso pesos
  plata podrias por porcentaje porfa portal positivo positivos pregunta presentaron previo principales
  probable puedes puerto puertos que queda quedo quiero quisiera realizaron reciente recorridos recuento
  registra registradas registrado registrados registran registraron registros regreso remanente reportadas
  reportado reportados reportan reportaron reporte reportes reporto representa representan representaron
  respecto resulta reves comparala comparandolo comparandola revisa rn rndc rumbo ruta rutas saber sabes saca sale salida salidas saliendo
  salieron salio se sea sentido sep sept septiembre seria serian si sin sobre solamente solo son su
  subieron subio suma sumamos suman sumando sumaron sus t tabla tambien tampoco tardes tengo terrestre
  tiene tienen toda todas todo todos ton tonelada toneladas tonelaje tons top total totales totalizaron
  transportada transportadas transportado transportados transportaron transporte transporto trayecto
  trayectos tu ultima ultimo ultimos un una unicamente unitario urbana urbanas urbano urbanos va vacia
  vacias vacio vacios valor valores van variacion variaron vario varios venian ver versus viajaron viaje
  viajes vienen volumen volumenes vs vuelta w y veo transportaron transporto vehicular puedes puedo transportada transportado trasladaron circularon son envio verificar reviso
  `.trim().split(/\s+/);
  const permitidas=new Set(palabras);
  return function comprensible(words,geoMatches) {
    const lugares=new Set();
    geoMatches.forEach(g=>{for(let i=g.start;i<g.end;i++)lugares.add(i)});
    return words.every((w,i)=>lugares.has(i)||permitidas.has(w)||/^(?:19|20|21)\d{2}(?:0[1-9]|1[0-2])?$/.test(w));
  }
}

if(typeof module!=='undefined'&&module.exports)module.exports=vocabularioPublico;
