# Presupuesto de transporte 2027 · Diésel y horas logísticas

[Simular un viaje](https://atiemppo.com/reportes/presupuesto-transporte-2027/#simular) · [Consultar las rutas](https://atiemppo.com/reportes/presupuesto-transporte-2027/#rutas) · [Solicitar el PDF gerencial](https://atiemppo.com/reportes/presupuesto-transporte-2027/#pdf-gerencial)

El Dato Logístico · ATIEMPPO · Publicado el 17 de diciembre de 2026 · Actualizado el 19 de diciembre de 2026

## ¿Cómo cambia el costo por viaje?

Con ocho horas logísticas, la variación media frente a diciembre de 2026 es del 5,89 % si el diésel se mantiene en $11.616 por galón. Con $1.000 más por galón llega al 7,90 %. Cada una de las 90.855 combinaciones de variante y vehículo pesa lo mismo, independientemente del volumen de viajes.

| Aumento del ACPM por galón | Variación media | Funza → Bogotá, C2 | Buenaventura → Bogotá, 3S3 |
|---:|---:|---:|---:|
| +$0 | 5,89 % | $608.869 | $5.060.366 |
| +$500 | 6,89 % | $610.419 | $5.117.402 |
| +$1.000 | 7,90 % | $611.969 | $5.174.438 |
| +$2.000 | 9,91 % | $615.069 | $5.288.511 |
| +$3.000 | 11,92 % | $618.169 | $5.402.583 |
| +$4.000 | 13,93 % | $621.270 | $5.516.655 |
| +$5.000 | 15,94 % | $624.370 | $5.630.727 |

Valores en COP por viaje para carga general en estacas, vehículo cargado. En diciembre de 2026 los recorridos costaban $565.614 (ID 11016) y $4.807.591 (ID 154), respectivamente. Con el mismo incremento de $1.000 por galón, reducir de ocho a cuatro horas logísticas en Buenaventura → Bogotá lleva la proyección de $5.174.438 a $4.787.232.

## ¿Cuánto vale una hora logística?

| Ruta y vehículo | Hora actual, dic. 2026 | Hora esperada, 2027 | Aumento por hora | Variación | Ahorro de 8 a 4 h, dic. 2026 | Ahorro de 8 a 4 h, 2027 |
|---|---:|---:|---:|---:|---:|---:|
| Funza → Bogotá · C2 | $56.571 | $61.220 | +$4.649 | +8,22 % | $226.284 | $244.882 |
| Buenaventura → Bogotá · 3S3 | $89.890 | $96.802 | +$6.912 | +7,69 % | $359.560 | $387.207 |

La hora de 2027 suma a la de diciembre el aumento mensual del componente laboral y de los demás costos fijos, dividido entre 230 horas y multiplicado por 1,199824. El cambio de precio del diésel afecta el viaje y deja intacta la hora logística.

Con ocho horas en el 3S3, el tiempo logístico pasa de $719.120 a $774.414. Estos subtotales ya están incluidos en el viaje. Cada ahorro se calcula con el valor de la hora del año correspondiente y se redondea al peso al final.

Al pasar de ocho a cuatro horas ahorras 240 minutos (4 h) por viaje. Para saber cuánto tiempo tendrías que ahorrar para compensar solo el alza del diésel, divide el sobrecosto del combustible por el valor de la hora de 2027. El simulador muestra los minutos y, entre paréntesis, las horas decimales.

## ¿Cómo reproducir un escenario?

1. Elige origen y destino en el sentido del viaje. Selecciona la variante y el vehículo.
2. Ajusta de 0 a 8 horas logísticas totales en pasos de media hora y el aumento del diésel de $0 a $5.000 por galón.
3. [Compara las combinaciones de horas y combustible](https://atiemppo.com/reportes/presupuesto-transporte-2027/#escenarios). La referencia de diciembre usa las mismas horas que el escenario elegido.
4. Para consultar los recorridos más frecuentes, escoge el ranking nacional o una de las cinco bandas de distancia. Cada límite superior se incluye en su banda.

## Alcance y fuentes

El simulador limita a 8 horas la suma de espera, cargue y descargue por viaje. Para el pago al titular del vehículo, el umbral de 8 horas se evalúa por separado para cargue y descargue, incluyendo la espera de cada actividad. La simulación no liquida excedentes. Consulta el [artículo 15 del Decreto 1017 de 2025](https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=264276) y la [pregunta 17 de Mintransporte](https://plc.mintransporte.gov.co/SiceTAC/Preguntas-frecuentes).

SICE-TAC de Mintransporte del 1 de diciembre de 2026. Se modelan 10.095 variantes, 8.852 pares dirigidos y nueve configuraciones. El ajuste del 11,1 % sobre el componente laboral se basa en el [anuncio de salario y auxilio para 2027](https://www.presidencia.gov.co/prensa/Paginas/Salario-minimo-para-2027-aumenta-10-1-revela-presidente-Abelardo-De-La-Espriella-20261215.aspx). El [IPC estimado para el cierre de 2026](https://forbes.co/economia-y-finanzas/analistas-esperan-que-el-banco-de-la-republica-mantenga-la-tasa-en-1225-en-diciembre) de 6,79 % se aplica al resto de costos fijos, los variables por kilómetro y los peajes. El diésel se ajusta por separado. Para C2 y livianos se omite el incremento de la caseta Unisabana en 230 variantes. Son estimaciones presupuestales de ATIEMPPO sujetas a cambios en los parámetros oficiales.

El ranking utiliza viajes del RNDC de enero a noviembre de 2026. Para cada par dirigido se toma la variante de menor ID. Los viajes se repiten por configuración en los CSV y deben contarse una sola vez por par. Las 100 rutas nacionales están incluidas entre las 500 por distancia.

[100 rutas nacionales](https://atiemppo.com/reportes/presupuesto-transporte-2027/100-rutas-nacionales.csv) · [500 rutas por distancia](https://atiemppo.com/reportes/presupuesto-transporte-2027/500-rutas-por-distancia.csv) · [Metodología](https://atiemppo.com/reportes/presupuesto-transporte-2027/#metodo) · [Metadatos](https://atiemppo.com/reportes/presupuesto-transporte-2027/metadatos.json)
