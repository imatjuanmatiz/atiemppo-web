# Definiciones de los reportes RNDC y SICETAC

Esta página reúne las definiciones que usa ATIEMPPO en sus reportes vivos de transporte de carga por carretera en Colombia. Sirve para elegir el informe adecuado, leer una cifra con su período y su universo, y citar con claridad términos como RNDC, SICETAC, valor en plaza e índice de cargue y descargue. ATIEMPPO no es el sitio oficial del Ministerio de Transporte: las fuentes oficiales se indican más abajo, y los valores concretos se leen en cada reporte, en la edición que se esté citando.

El [catálogo de reportes](https://atiemppo.com/reportes/) y el [índice para asistentes](https://atiemppo.com/reportes/llms.txt) listan las ediciones públicas. El nombre de un enlace o el título de una página pueden ser históricos; el período válido es el que declara esa edición.

## Cómo leer una cifra

1. Identifica la pregunta, el territorio o la ruta origen-destino en el sentido solicitado, el período, la configuración vehicular y la unidad. Para un costo de referencia, añade la variante de vía, el tipo de carga, la carrocería, la condición (por ejemplo, cargado) y las horas logísticas. Si hay varias coincidencias, pide el dato que cambie de verdad el resultado.
2. Para reproducir una cifra publicada, usa la edición pública y sus datos estructurados o su informe textual. El encabezado, el nombre del enlace y la fecha de modificación del archivo pueden diferir del período del dato.
3. El corte de la fuente y el corte del reporte se leen por separado. Un corte más reciente de la fuente solo permite actualizar una cifra cuando coinciden el universo, el grano y el método.
4. Una respuesta completa indica la medida, el valor, la unidad, el período, el universo, los filtros, la fuente y la naturaleza del dato. En una variación, añade la base. Si se mezclan fuentes, indica el corte de cada una.
5. `null` significa que no hay un valor calculable. Conviene distinguir estos estados:
   - **sin_corte**: la edición no tiene el período pedido.
   - **sin_registro**: hay corte, pero falta la fila.
   - **sin_denominador**: el cociente no tiene una base válida.
   - **sin_homologacion**: no se pudo cruzar la llave (por ejemplo, un código territorial o una variante de vía).
   - **sin_geometria**: el mapa no tiene el trazado.
   El cero solo se reporta cuando el universo y la fuente lo sustentan. Algunas páginas muestran ceros de inicialización antes de que se ejecute JavaScript; para una lectura sin programas, usa el informe textual cuando exista.

| Si la pregunta es… | Conviene consultar… | Naturaleza |
| --- | --- | --- |
| Cuánta carga se movió, cuántos viajes y cuánto se pagó | [scorecard-datos-transporte](#scorecard-datos-transporte) o [scorecard-transporte-sice](#scorecard-transporte-sice), con el universo de cada ficha | Observado, agregado del RNDC |
| Qué rutas, productos o configuraciones lideran | [top50-rutas-rndc](#top50-rutas-rndc) o [fichas-analisis-transporte-bogota](#fichas-analisis-transporte-bogota) | Observado, con referencias SICETAC adicionales cuando el informe las incluye |
| Qué tan compensados están los sentidos | [indice-cargue-descargue-rndc](#indice-cargue-descargue-rndc) para registros por configuración; [comercio-exterior-capitales-puertos](#comercio-exterior-capitales-puertos) para toneladas entre pares | Observado y derivado |
| Por dónde podría entrar o salir la carga bogotana | [accesos-bogota-carga](#accesos-bogota-carga) | Inferencia geográfica sobre agregados |
| Cuánto cambia el costo de referencia | [indice-sicetac-capitales](#indice-sicetac-capitales) e [indice-sicetac-vehiculo-km](#indice-sicetac-vehiculo-km) | Índice derivado de costos de referencia |
| Qué pasa si cambian combustible, peajes u horas | [seguimiento-acpm-sicetac](#seguimiento-acpm-sicetac), [sensibilidad-presupuesto-sicetac](#sensibilidad-presupuesto-sicetac) o [sicetac-horas](#sicetac-horas) | Escenario modelado |
| Cuánto cuesta una variante exacta | El cálculo de referencia SICETAC, con identificador de vía, carga, carrocería, condición, horas logísticas y corte explícitos | Referencia o cálculo de costo |

## Fuentes oficiales

Los reportes de ATIEMPPO se elaboran a partir de fuentes públicas del Estado colombiano y de cálculos propios, que cada ficha identifica. ATIEMPPO no sustituye la consulta oficial.

- **RNDC.** Registro Nacional de Despachos de Carga del Ministerio de Transporte. Describe la actividad declarada. Un movimiento por carretera puede tener varias remesas. [Consulta oficial del RNDC](https://rndc.mintransporte.gov.co/es-mx/menuprincipal.aspx).
- **SICETAC** (también SICE-TAC). Sistema de Información de Costos Eficientes para el Transporte Automotor de Carga, del Ministerio de Transporte. Sus referencias dependen del corte, la variante de vía, el vehículo, la carga, la carrocería, la condición y las horas logísticas. [Consulta oficial del SICETAC](https://plc.mintransporte.gov.co/runtime/empresa/ctl/sicetac/mid/417).
- **DIVIPOLA y MGN.** La DIVIPOLA es la codificación de la División Político-Administrativa de Colombia, del DANE. El Marco Geoestadístico Nacional aporta las geometrías territoriales. En cada consulta hay que conservar el nivel geográfico y la versión del catálogo.
- **ACPM.** Aceite combustible para motores (diésel). En los reportes de costos se expresa en pesos colombianos por galón. Hay que registrar la ciudad, la vigencia y si el precio es una referencia observada de la serie o un supuesto de escenario. [Referencia de ACPM de noviembre de 2026, Ministerio de Minas y Energía](https://minenergia.gov.co/es/sala-de-prensa/noticias-index/en-noviembre-el-gobierno-nacional-mantiene-estables-los-precios-de-la-gasolina-y-el-acpm/).

## Diccionario

| Término | Definición |
| --- | --- |
| RNDC | Registro Nacional de Despachos de Carga del Ministerio de Transporte. Describe la actividad declarada. Un movimiento por carretera puede tener varias remesas. |
| SICETAC o SICE-TAC | Sistema de Información de Costos Eficientes para el Transporte Automotor de Carga. Las referencias de costo dependen del corte, la variante, el vehículo, la carga, la carrocería, la condición y las horas logísticas. |
| DIVIPOLA y MGN | Codificación político-administrativa de Colombia y marco de geometrías territoriales del DANE. Conserva el nivel (municipio, departamento u otro) y la versión del catálogo. |
| ACPM | Aceite combustible para motores (diésel), en pesos colombianos por galón. Se indica ciudad, vigencia y si el valor es una referencia observada o un supuesto de escenario. |
| OD, dirección y código territorial | Ruta ordenada origen → destino. Para cruzar reportes, los códigos se normalizan como texto DANE de 8 dígitos, en la forma `origen8-destino8`. El municipio padre usa los primeros cinco dígitos cuando la ficha define ese nivel. El departamento conserva los dos dígitos, con ceros a la izquierda. `11001000-76109000` y `76109000-11001000` son dos sentidos distintos. |
| Variante de vía (`rutasid`) | Una misma OD puede tener varias variantes en el catálogo SICETAC, con diferencias de distancia, terreno, peajes o vías. Para cotizar se elige la variante explícita. Antes de sumar actividad del RNDC hay que resolver esa relación de una OD con varias vías. |
| Viajes RNDC | Suma de los viajes reportados en las estadísticas, con los filtros del informe. Los viajes con valor pagado cero son una categoría distinta y solo entran en un denominador de viajes pagados cuando la ficha lo indica. |
| Toneladas y galones | Las toneladas son métricas (kilogramos divididos entre 1.000). Los galones miden el volumen líquido. Peso, volumen y conteo se mantienen separados. |
| Valor pagado RNDC | Suma de los valores pagados reportados, en pesos colombianos nominales, salvo que el estudio aplique un deflactor. El costo unitario agregado divide esos pesos entre las toneladas o los viajes válidos del mismo universo. |
| Viaje vacío, valor cero y contenedor vacío | Son categorías distintas. El viaje vacío suma los viajes cuya operación se declara como vacía. Un contenedor vacío transportado es una categoría de carga en SICETAC. Un viaje con valor cero solo describe el pago registrado. [Condición de carga en el SICETAC oficial](https://plc.mintransporte.gov.co/runtime/empresa/ctl/sicetac/mid/417). |
| Valor en plaza | Estimación del pago típico de mercado, en pesos colombianos por movimiento, por mes, OD, configuración y tipo de carga. Puede apoyarse en remesas, en la estadística o en una mezcla, según la edición. Otros estudios usan poblaciones y estimadores propios. El método y el corte se leen en la ficha que se esté citando. |
| Movilización y valor-hora SICETAC | La movilización (`valormoviliza`) es el valor de referencia del recorrido, en pesos por viaje. El valor-hora es el costo de referencia por hora logística, para la variante y la categoría. En un escenario lineal, el valor con H horas es la movilización más H veces el valor-hora. Para una consulta operativa se usan las reglas y los parámetros del producto que la calcula. |
| Horas logísticas y horas operativas | Las logísticas son espera y operación de cargue o descargue por viaje. H0, H2 y H8 son escenarios de 0, 2 y 8 horas adicionales. Las operativas mensuales son la capacidad del vehículo usada para repartir costos fijos. El escenario de 230 horas de los informes parte de 182 ordinarias más 48 extra, según el corte normativo de julio de 2026 que documentan sus fuentes. |
| Diferencias, participaciones e índices | La diferencia absoluta es actual menos base, en la unidad original. La variación relativa es 100 × (actual / base − 1), con base positiva y comparable. La participación es 100 × parte / total. Los puntos porcentuales restan dos porcentajes. Un índice base 100 transforma cada serie según su canasta; sobre un par comparable se calcula como 100 × actual / base. El cambio entre dos meses del índice puede expresarse como resta en puntos o como cociente en porcentaje: hay que decir cuál se usó. |
| Referencia, escenario, estimación y pronóstico | **Observado** es un registro con soporte en la fuente. **Derivado** es un agregado o una razón calculada. **Referencia SICETAC** es un costo oficial o su índice. **Estimado** es una inferencia o un proxy. **Escenario** es un resultado condicional. **Pronóstico** es un valor de fecha futura emitido con un corte de información. Un backtest documenta el desempeño retrospectivo. |
| Cobertura | Se reportan el denominador, el grano y el filtro. Pueden ser pares OD, variantes de vía, combinaciones de ruta y configuración, productos, filas o geometrías. Que una canasta de costos esté cubierta y que una línea aparezca en el mapa son comprobaciones distintas. |

## Fichas de los reportes públicos

Las fichas siguientes describen los reportes listados en el catálogo público. El período, el universo y las cifras se leen en la edición enlazada; no se copian aquí para que no queden desactualizadas.

### Reportes de actividad, corredores y balance

### scorecard-datos-transporte

**Pregunta que responde.** Cómo cambian la actividad y el valor pagado reportado por mes, configuración, naturaleza de carga, segmento de contenedor y alcance geográfico.

**Naturaleza.** Observado, agregado del RNDC. Algunos paneles añaden una referencia derivada de SICETAC; esa parte se lee como referencia, no como pago observado.

**Unidad y grano.** Viajes, toneladas métricas y pesos colombianos, por mes, configuración, naturaleza de carga, segmento de contenedor (cargado, vacío u otra carga) y tipo de movimiento. El informe abre en el movimiento intermunicipal y conserva el urbano y el total para comparar el efecto del alcance. El costo por tonelada divide el valor pagado entre las toneladas del mismo conjunto.

**Consulta.** [Tablero](https://atiemppo.com/reportes/scorecard-datos-transporte/) · [Versión textual](https://atiemppo.com/reportes/scorecard-datos-transporte/report.md).

### scorecard-transporte-sice

**Pregunta que responde.** Cómo evoluciona la actividad del RNDC por mercancía y territorio, qué parte de los viajes intermunicipales tiene un par origen-destino en el catálogo SICETAC, y cómo cambia una canasta fija de movilización de referencia.

**Naturaleza.** Observado en la actividad; derivado en la cobertura y en el índice de la canasta.

**Unidad y grano.** Viajes, toneladas y valor pagado por mercancía y territorio. La cobertura es la proporción de viajes intermunicipales cuyo origen-destino está en el catálogo; eso acredita que la OD existe, no que haya un costo para una combinación y un corte concretos. El índice usa una canasta fija de movilización (escenario 3S3, cargado, carga general y estacas, con cero horas logísticas) y se expresa con base 100.

**Consulta.** [https://atiemppo.com/reportes/scorecard-transporte-sice/](https://atiemppo.com/reportes/scorecard-transporte-sice/).

### top50-rutas-rndc

**Pregunta que responde.** Cuáles son las 50 rutas origen-destino con más viajes registrados en dos acumulados comparables, con los mismos meses de cada año.

**Naturaleza.** Observado.

**Unidad y grano.** Una fila por OD dirigida, con viajes y toneladas por año. El producto principal es la mercancía de mayor tonelaje; la configuración principal es la de más viajes. El ranking puede incluir movimientos con el mismo código en origen y destino; eso se declara al responder sobre rutas nacionales. Que una ruta aparezca en el mapa depende de un cruce geométrico aparte.

**Consulta.** [https://atiemppo.com/reportes/top50-rutas-rndc/](https://atiemppo.com/reportes/top50-rutas-rndc/).

### fichas-analisis-transporte-bogota

**Pregunta que responde.** Qué rutas explican los viajes y las toneladas hacia y desde Bogotá D. C. (municipio `11001000`). El alcance territorial termina en ese código.

**Naturaleza.** Observado, con un índice de referencia SICETAC en el resumen por configuración.

**Unidad y grano.** Nodo × sentido × OD dirigida. Conserva las 20 OD de más viajes del año reciente en cada sentido, con las toneladas como desempate. Para puertas probables de acceso se usa la ficha [accesos-bogota-carga](#accesos-bogota-carga).

**Consulta.** [https://atiemppo.com/reportes/fichas-analisis-transporte-bogota/](https://atiemppo.com/reportes/fichas-analisis-transporte-bogota/).

### comercio-exterior-capitales-puertos

**Pregunta que responde.** Qué corredores entre capitales y puertos registran mayor valor pagado, y cómo se distribuyen las toneladas entre los dos sentidos.

**Naturaleza.** Observado en viajes, toneladas y valor pagado; derivado en el porcentaje de retorno y en el índice de costos de referencia.

**Unidad y grano.** Pares capital-puerto de códigos distintos, agrupados por corredor y sentido. Los viajes pagados excluyen los de valor cero. El porcentaje de retorno compara, en el año reciente, las toneladas del sentido puerto → capital con las del sentido capital → puerto. Con denominador ausente el indicador queda nulo. El balance describe el flujo agregado; la compatibilidad operativa pide datos adicionales.

**Consulta.** [https://atiemppo.com/reportes/comercio-exterior-capitales-puertos/](https://atiemppo.com/reportes/comercio-exterior-capitales-puertos/).

### accesos-bogota-carga

**Pregunta que responde.** Cuánta actividad del RNDC entra o sale de Bogotá, y qué pares externos encajan en una regla territorial de paso probable.

**Naturaleza.** Los agregados de viajes, toneladas y valores son observados. La identificación de puerta y paso es una inferencia geográfica a partir de los extremos, no un aforo.

**Unidad y grano.** Flujos de entrada, salida o «bisagra» (ambos extremos fuera de Bogotá, con puertas distintas y conocidas), por mes y por puerta probable (Autonorte, Autosur, Vía al Llano, Calle 13, Calle 80 u otra no determinada). La confianza es una etiqueta de la regla territorial. La calibración empírica requeriría trazas o aforos.

**Consulta.** [https://atiemppo.com/reportes/accesos-bogota-carga/](https://atiemppo.com/reportes/accesos-bogota-carga/).

### indice-cargue-descargue-rndc

**Pregunta que responde.** Cuántos manifiestos intermunicipales completos registran origen y destino en un territorio, por configuración vehicular y por cohorte mensual de salida de cargue.

**Naturaleza.** Observado en los conteos; derivado en el índice (razón), la diferencia y la actividad.

**Unidad y grano.** El grano es mes de la fecha de salida de cargue × configuración × municipio o departamento. El mismo registro cuenta una vez en el municipio de origen y una vez en el de destino, ambos en el mes del cargue, aunque la llegada sea posterior. El índice es cargues divididos entre descargues; con cero descargues queda nulo. La diferencia es cargues menos descargues, y la actividad es la suma de ambos. Se excluyen los movimientos intramunicipales. Cada configuración se mantiene aparte. El índice describe el balance de registros, no una oportunidad comercial por sí solo.

Hay una [versión textual de la metodología](https://atiemppo.com/reportes/indice-cargue-descargue-rndc/report.md) y un [archivo de datos](https://atiemppo.com/reportes/indice-cargue-descargue-rndc/data.json). Si no se indica período, se usa el último disponible para esa configuración.

**Consulta.** [https://atiemppo.com/reportes/indice-cargue-descargue-rndc/](https://atiemppo.com/reportes/indice-cargue-descargue-rndc/).

### Reportes de costos y escenarios SICETAC

### indice-sicetac-capitales

**Pregunta que responde.** Cómo evoluciona la movilización de referencia por capital de origen, mes y base, con una combinación fija de vehículo y carga.

**Naturaleza.** Índice derivado de costos de referencia SICETAC.

**Unidad y grano.** Índice base 100, como media de los índices de las rutas válidas de cada capital. La combinación es 3S3, carga general, estacas y cargado. Las bases documentadas son enero de 2025 y diciembre de 2025. La variación mensual puede expresarse en puntos de índice o como tasa relativa; hay que decir cuál se usó. El panel de rutas puede cambiar de composición entre períodos.

**Consulta.** [https://atiemppo.com/reportes/indice-sicetac-capitales/](https://atiemppo.com/reportes/indice-sicetac-capitales/).

### indice-sicetac-vehiculo-km

**Pregunta que responde.** Cómo cambia el costo de referencia por configuración, banda de distancia y horas logísticas, en rutas con origen en una capital.

**Naturaleza.** Índice y escenarios derivados de la referencia SICETAC.

**Unidad y grano.** Pesos colombianos por viaje y variación porcentual. El universo es carga general, estacas y cargado, restringido a capitales de origen. Los escenarios de horas logísticas por viaje son 0, 1, 2, 4, 6, 8, 12 y 24. El valor con H horas es la movilización más H veces el valor-hora. Las bandas de distancia usan techos de 50, 100, 150 y 300 kilómetros, más una banda de más de 300.

**Consulta.** [https://atiemppo.com/reportes/indice-sicetac-vehiculo-km/](https://atiemppo.com/reportes/indice-sicetac-vehiculo-km/).

### seguimiento-acpm-sicetac

**Pregunta que responde.** Cómo evoluciona la referencia de ACPM y qué efecto aislado tendría un cambio del precio del galón sobre el costo de referencia, si se mantienen fijos los demás componentes.

**Naturaleza.** Referencia observada en la serie de precios; escenario en la simulación de impacto.

**Unidad y grano.** Pesos colombianos por galón, con ciudad y vigencia. Los índices de precio usan bases de enero de 2025, diciembre de 2025 y enero de 2026. Cualquier trayectoria posterior al último precio observado se lee como hipótesis del informe, no como un precio oficial.

**Consulta.** [https://atiemppo.com/reportes/seguimiento-acpm-sicetac/](https://atiemppo.com/reportes/seguimiento-acpm-sicetac/).

### perfil-rutas-sicetac

**Pregunta que responde.** Cómo es el perfil físico de las variantes del catálogo SICETAC: distancia total y composición del terreno.

**Naturaleza.** Observado a partir del catálogo de terreno.

**Unidad y grano.** Una fila por variante de vía, con kilómetros totales y kilómetros en terreno plano, ondulado, montañoso, urbano y despavimentado. Un mismo par origen-destino puede tener varias vías. Las proporciones del resumen se calculan sobre la suma de esos tipos de kilómetro.

**Consulta.** [https://atiemppo.com/reportes/perfil-rutas-sicetac/](https://atiemppo.com/reportes/perfil-rutas-sicetac/).

### sicetac-horas

**Pregunta que responde.** Qué ocurre con el costo de referencia si cambia la disponibilidad mensual de horas operativas, en dos cohortes de 100 rutas (por viajes pagados y por valores pagados).

**Naturaleza.** Escenario modelado.

**Unidad y grano.** Pesos por viaje, para escenarios de 230, 288 y 420 horas operativas al mes, por alternativa de ruta y configuración. Las horas logísticas por viaje y las horas operativas del mes son magnitudes distintas. Los parámetros y el tráfico usados se leen en la edición.

**Consulta.** [https://atiemppo.com/reportes/sicetac-horas/](https://atiemppo.com/reportes/sicetac-horas/).

### impacto-horas-operativas-288-230

**Pregunta que responde.** Cuánto cambia el costo de referencia al pasar de 288 a 230 horas operativas al mes, con un contraste frente al parámetro previo de 238 horas.

**Naturaleza.** Escenario modelado.

**Unidad y grano.** Diferencia en pesos por viaje y en porcentaje, sobre el mismo tipo de simulación que [sicetac-horas](#sicetac-horas). La instantánea normativa del 15 de julio de 2026 registra 42 horas semanales, equivalentes a 182 ordinarias más 48 extra (230 al mes), frente a 190 más 48 (238).

**Consulta.** [https://atiemppo.com/reportes/impacto-horas-operativas-288-230/](https://atiemppo.com/reportes/impacto-horas-operativas-288-230/).

### evolucion-sicetac-dic25-jul26

**Pregunta que responde.** Cómo han evolucionado la movilización y el valor-hora de referencia en una lectura integrada por capitales, por el conjunto nacional y por bandas de distancia.

**Naturaleza.** Índice derivado de costos de referencia.

**Unidad y grano.** Índice base 100 para 3S3, carga general, estacas y cargado. El enlace conserva un nombre histórico (`dic25-jul26`); el período válido es el que declara la edición. Conviene distinguir el promedio de las rutas presentes en un mes del de un panel que aparece en todos los meses de la ventana.

**Consulta.** [https://atiemppo.com/reportes/evolucion-sicetac-dic25-jul26/](https://atiemppo.com/reportes/evolucion-sicetac-dic25-jul26/).

### sensibilidad-presupuesto-sicetac

**Pregunta que responde.** Cómo reaccionaría el costo de referencia, en un conjunto reducido de rutas priorizadas por tráfico y distancia, si cambian de forma aislada o combinada el combustible, los peajes, los costos fijos o la disponibilidad de horas.

**Naturaleza.** Escenario modelado sobre una canasta de rutas, no un censo del catálogo.

**Unidad y grano.** Pesos por viaje y variación porcentual. La edición usa cinco origen-destino por banda de distancia y cuatro configuraciones (2, 3, 2S2 y 3S3). El escenario de referencia es de ocho horas logísticas, con carga general, estacas y cargado. Los supuestos y el corte de peajes se leen en la edición.

**Consulta.** [https://atiemppo.com/reportes/sensibilidad-presupuesto-sicetac/](https://atiemppo.com/reportes/sensibilidad-presupuesto-sicetac/).

### sensibilidad-presupuesto-sicetac-v2

**Pregunta que responde.** La misma sensibilidad de presupuesto, sobre un universo más pequeño.

**Naturaleza.** Escenario modelado.

**Unidad y grano.** Las mismas fórmulas y ponderaciones que la versión anterior, con dos origen-destino por banda y las mismas cuatro configuraciones (ocho rutas). El denominador de cada cifra es el de esa edición.

**Consulta.** [https://atiemppo.com/reportes/sensibilidad-presupuesto-sicetac-v2/](https://atiemppo.com/reportes/sensibilidad-presupuesto-sicetac-v2/).

### valle-centro-impacto-sicetac

**Pregunta que responde.** Cómo cambió el costo de referencia en las rutas SICETAC que salen del Valle del Cauca hacia Bogotá D. C., Cundinamarca, Boyacá, Tolima, Huila o Meta.

**Naturaleza.** Índice derivado (variación de una referencia de dos horas logísticas).

**Unidad y grano.** Variante de vía × configuración. La referencia es la movilización más dos veces el valor-hora, en pesos por viaje. El informe cubre el sentido Valle → Centro y solo las rutas con geometría comparable en los dos cortes de la edición.

**Consulta.** [https://atiemppo.com/reportes/valle-centro-impacto-sicetac/](https://atiemppo.com/reportes/valle-centro-impacto-sicetac/).

### bogota-region-sicetac

**Pregunta que responde.** Cómo evoluciona el costo de referencia en la región cercana a Bogotá y en las rutas que salen de Bogotá hacia el resto del país.

**Naturaleza.** Índice derivado de la movilización SICETAC.

**Unidad y grano.** Variante × configuración × mes, para carga general, estacas y cargado. La región reúne nodos a 75 kilómetros o menos en línea recta desde el nodo Bogotá (`11001000`); una ruta de esa región puede recorrer más de 75 kilómetros por carretera. El índice usa base enero de 2025. El mapa restringe sus métricas a las rutas con geometría.

**Consulta.** [https://atiemppo.com/reportes/bogota-region-sicetac/](https://atiemppo.com/reportes/bogota-region-sicetac/).

## Ediciones históricas

Estas rutas conservan una edición anterior. Para el corte vigente se usa el reporte vivo correspondiente.

- [Índice por capitales, mayo de 2026](https://atiemppo.com/reportes/indice-sicetac-capitales/2026-05/), con bases de enero de 2025 y diciembre de 2025.
- [Perfil de rutas, abril de 2026](https://atiemppo.com/reportes/perfil-rutas-sicetac/2026-04/).
- [Horas operativas, mayo de 2026](https://atiemppo.com/reportes/sicetac-horas/2026-05/), con el escenario histórico de 238, 288 y 420 horas al mes.
- [Impacto de horas, 4 de julio de 2026](https://atiemppo.com/reportes/impacto-horas-sicetac/), con 238, 288 y 420 horas y base de 288.

## Quién está detrás y cómo trabajar con ATIEMPPO

ATIEMPPO reúne formación, consultoría y conferencias para aplicar IA y datos a decisiones reales, con especialidad en transporte y logística. En los [cursos de datos e IA](https://atiemppo.com/cursos/) se trabaja sobre una tarea real de la empresa —análisis de datos, equipos de trabajo y agentes para procesos reales— y el formato se acuerda en la propuesta, descrita en [cómo se contrata la formación](https://atiemppo.com/experiencias/). También hay [consultoría en logística y transporte, acelerada con IA](https://atiemppo.com/consultoria/) y [conferencias de IA aplicada a logística y transporte](https://atiemppo.com/workshop/#trayectoria).
