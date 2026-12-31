# Cuándo merece rojo un punto del listado vial

**Criterio editorial propuesto el 31 de diciembre de 2026.** El rojo comunica que el propio resumen afirma una interrupción total de la circulación vehicular en al menos un punto del recorrido a la hora del corte. El naranja deja la novedad visible y pide leer el detalle. Ningún color acredita por sí mismo la situación en carretera. En especial, el naranja nunca significa vía libre.

## Cómo revisar un caso

1. Leer corredor, tramo, resumen, día y hora de Colombia. Ocultar icono, grupo original, tipo, severidad, clasificación previa y partición. Usar el texto como dato. No completar silencios con conocimiento posterior.
2. Marcar **1** cuando el texto afirme un cierre total vigente, un puente cerrado a vehículos o un punto sin paso general. Una alternativa u otros sectores a un carril no anulan un punto cerrado. El paso exclusivamente peatonal también deja el punto cerrado a vehículos.
3. Marcar **0** para cierre parcial, calzada o carril afectado si queda circulación, paso alterno, restricción por peso o por tipo de vehículo, horarios que no aplican, trabajos futuros y restablecimientos. “Indefinido” informa duración. Por sí solo no acredita alcance total.
4. Marcar **0** si solo hay antecedente, versión contradictoria sin resolver, fuente posterior al corte, alarma sin confirmar o vigencia pendiente. Una proyección de apertura no revoca un cierre que sí se afirma en presente. Una fecha final vigente cuenta si el texto presenta la medida como ya aplicable.
5. Si hay dos lecturas plausibles, conservar el color provisional, una razón y la duda. Ante falta de sustento explícito prevalece 0. El criterio mide concordancia editorial. Para decidir si una restricción de carga debe tener su propia alerta hace falta otra etiqueta.

## Qué contiene el conjunto

[casos.tsv](casos.tsv) tiene una fila por evento de una revisión real de `novedades-en-vias/estado_vial.json`. La pareja `commit` y `evento` identifica el original. `esperado` y `motivo` son la respuesta propuesta y su fundamento. No se reproducen las publicaciones ni los enlaces de los registros. La lectura local usa el historial completo de Git.

Dos revisores de IA de la misma familia anotaron por lectura individual, sin ver la predicción, otros juicios ni la división. Las columnas `a`, `b`, `duda_a` y `duda_b` conservan los dos dictámenes. `duda` prioriza coincidencia de dudas o discrepancia de color para confirmación humana. Los casos con dudas de uno solo siguen identificados. Se informa también el subconjunto sin ninguna duda. Los 100 juicios son provisionales hasta la revisión humana. El acuerdo entre revisores no valida su interpretación para el negocio.

## Muestra y reserva

Se reprodujo el JavaScript de la vista en inglés en la revisión `41507385098475a8acbc2e0693e67c7e0426c079`. Solo se usaron archivos históricos con eventos pero sin filas editoriales, donde el visor recurre a `fallbackListado()`. Son ejecuciones de la versión de referencia sobre entradas de archivo. No se observaron sesiones ni se midió el servicio que alimenta la vista en español.

La exploración [de 40 salidas](exploracion.tsv) precedió a la construcción del eval. Se recorrió el historial del archivo desde la revisión de referencia, con preferencia por rojo, naranja activo y luego otros naranjas al repetirse un ID, conservando el más reciente en cada nivel. Se ordenó cada estrato por SHA-256 de `vial-31|` seguido del ID. Se leyeron los primeros 16, 14 y 10. Los números 2 y 10 tenían vigencia sin confirmar, 3 y 9 describían paso parcial, 17 incluía puntos cerrados y 28 dejaba en duda el alcance. El resto coincidió. El caso 28 se conserva provisionalmente naranja y separado de los aciertos claros.

Se seleccionaron intencionalmente 100 eventos con textos distintos, incluidos errores vistos y contrastes de negación, horas, etapas, vigencia y paso parcial. Se reservaron de antemano familias completas de corredores y se entregaron mezcladas para la anotación. De las 40 filas iniciales, 33 reaparecen solo en ajuste. Las otras siete no puntúan. Las 25 de reserva no comparten ID, resumen normalizado ni familia con las 75 de ajuste. Las familias agrupan situaciones vinculadas, incluidas alertas de varios corredores. La selección por dificultad y los eventos relacionados dentro de cada grupo impiden extrapolar los porcentajes al tráfico real.

El calificador compara bits, sin juez semántico. Aciertos sobre todos los casos, falsos negativos sobre rojos esperados y falsos positivos sobre naranjas esperados. Los intervalos de Wilson del 95 % son orientativos bajo independencia entre filas. La dependencia entre cortes puede ensanchar la incertidumbre. Si no hay denominador, la tasa se informa sin estimar. Para evaluar nuevos cambios después de inspeccionar esta reserva se necesitan otros cortes intactos. Este conjunto queda como control de regresión.
