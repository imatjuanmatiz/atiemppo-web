# ¿El rojo del listado vial coincide con lo que dice el reporte?

**El ensayo corrige 12 errores de ajuste y ninguno de reserva.** La reserva conserva los mismos dos falsos positivos. Se recomienda mantener las reglas en pruebas.

La [vista inglesa](../../en/novedades-en-vias/app.js) recurre a `fallbackListado()` cuando un corte llega sin filas editoriales. Colorea en rojo un evento activo si su tipo indica cierre total o su severidad es crítica. Aquí se propone evaluar el rojo como afirmación de interrupción total vigente en al menos un punto. Hace falta confirmar este significado con el responsable editorial, en especial para restricciones de carga.

La prueba reproduce 37 cortes archivados del 15 de julio al 16 de agosto de 2026. El [archivo de la revisión de referencia](../../novedades-en-vias/estado_vial.json) corresponde al 12 de noviembre y tiene 28 filas editoriales que tienen prioridad. La [ruta en español](../../novedades-en-vias/index.html) remite a otro visor. El ensayo no verifica la operación de los canales, la detección de publicaciones ni el estado real de las carreteras.

## Repetir en la raíz del repositorio

Usar un clon con historial completo de Git y Node.js 20 o posterior. La prueba se ejecutó con Node 24.24.0. No requiere paquetes, credenciales, servicios ni acceso a la red.

```sh
node _evals/semaforo-vial/evaluar.cjs --autoprueba
```

El comando reproduce el piloto y la versión de referencia, ejecuta el JavaScript del árbol de trabajo con los mismos cortes, prueba las dos reglas, imprime los intervalos y comprueba que el calificador detecte deterioros. Agregar `--json` devuelve el detalle por ID, incluidas las matrices de confusión y los resultados sin dudas.

- **Salida 0** si se conservan los aciertos anteriores. Un resultado igual a la base pasa el control, sin acreditar una mejora.
- **Salida 1** si el visor actual o la propuesta final pierden algún acierto de la base en cualquiera de las dos partes. La propuesta también debe conservar sus propios aciertos congelados. Un acierto nuevo en otra fila no compensa una pérdida.
- **Salida 2** si el conjunto cambia o no puede evaluarse, por ejemplo por historial incompleto, un evento duplicado, un color desconocido o un cambio incompatible en el renderizador.

[Guía de anotación](ANOTACION.md) · [40 salidas exploradas](exploracion.tsv) · [100 respuestas razonadas](casos.tsv) · [Línea base e intervalos](base.json) · [Reglas ensayadas](propuesta.cjs) · [Predicciones congeladas](reserva.json)

## Resultados del 31 de diciembre de 2026

Cada celda contiene el conteo y la tasa con su intervalo de Wilson del 95 %. Un falso negativo es un rojo omitido. Un falso positivo es un rojo que el texto no sustenta. Las tasas de error se dividen por los rojos y los naranjas esperados respectivamente.

| Conjunto y versión | Aciertos | Falsos negativos | Falsos positivos |
|---|---|---|---|
| Ajuste · base | 63/75 · 84,0 % [74,1–90,6] | 1/13 · 7,7 % [1,4–33,3] | 11/62 · 17,7 % [10,2–29,0] |
| Ajuste · vigencia y negación | 74/75 · 98,7 % [92,8–99,8] | 1/13 · 7,7 % [1,4–33,3] | 0/62 · 0 % [0–5,8] |
| Ajuste · ambas reglas | 75/75 · 100 % [95,1–100] | 0/13 · 0 % [0–22,8] | 0/62 · 0 % [0–5,8] |
| Reserva · base y cada variante | 23/25 · 92,0 % [75,0–97,8] | 0/3 · 0 % [0–56,1] | 2/22 · 9,1 % [2,5–27,8] |
| Total · base | 86/100 · 86,0 % [77,9–91,5] | 1/16 · 6,3 % [1,1–28,3] | 13/84 · 15,5 % [9,3–24,7] |
| Total · ambas reglas | 98/100 · 98,0 % [93,0–99,4] | 0/16 · 0 % [0–19,4] | 2/84 · 2,4 % [0,7–8,3] |

El ajuste subió 16 puntos porcentuales. El cambio en reserva fue de 0 puntos. La suma de ambos grupos incluye las filas empleadas para diseñar las reglas. Al retirar los 34 casos con alguna duda, la base pasa de 45/50 a 50/50 con la propuesta en ajuste. En reserva ambas obtienen 14/16.

### Qué falló en las 100 filas

| Error de la referencia | Casos | ID |
|---|---:|---|
| Cierre previo o vigencia sin confirmar | 6 | V001, V039, V046, V063, V065, V095 |
| Paso parcial o negación explícita de cierre total | 4 | V012, V018, V034, V090 |
| Habilitación o normalización posterior | 2 | V033, V045 |
| Horario de cierre ya terminado | 1 | V021 |
| Puntos cerrados dentro de una fila mixta, omitidos por el visor | 1 | V043 |

La primera regla revisa expresiones de duda, negación y restablecimiento. La segunda detecta puntos que siguen cerrados dentro de una fila activa. Solo recuperó V043, caso que uno de los dos revisores marcó con duda. Los patrones pueden fallar ante varias secuencias de hechos en un mismo texto. No deben usarse para tomar decisiones de despacho.

**Los dos rojos que sobran en reserva.** En [V021, Areneras](https://github.com/imatjuanmatiz/atiemppo-web/blob/b4e6631bec92daf337c87f866851d0e2808776d3/novedades-en-vias/estado_vial.json) la ventana terminaba a las 13:30 y el corte era a las 17:00. En [V033, Bosconia–Valledupar](https://github.com/imatjuanmatiz/atiemppo-web/blob/a9f9cb77a78a0e5c6c5fd2a73ae5aaab288010be/novedades-en-vias/estado_vial.json) el resumen registra habilitación después del bloqueo. El ensayo quedó congelado antes de revisar esos dos resultados. Para otro ensayo, evaluar el orden de los hechos y los horarios en cortes nuevos.

## Qué tan confiable es la prueba

El calificador es exacto y determinista. Compara el icono renderizado con una respuesta binaria. Dos revisores de IA de la misma familia, sin el color observado, coincidieron en 100/100 etiquetas. Esa coincidencia no mide acuerdo con una persona. Hay 16 filas con duda de ambos y 18 con duda de uno. Las respuestas del responsable editorial siguen pendientes. Priorizar V001, V004, V023, V030, V039, V051, V065, V066, V067, V075, V081, V084, V085, V086, V095 y V099, además de V043 por su efecto sobre las omisiones.

El [primer commit](https://github.com/imatjuanmatiz/atiemppo-web/commit/390afa4ea10d70322388b36ed24ff5838a893f07) fija el conjunto y la referencia. El [segundo](https://github.com/imatjuanmatiz/atiemppo-web/commit/e526a6409db71702d7e058f84a02454ea5d948d3) fija la propuesta previa a la apertura de la reserva. No hay coincidencias de ID ni de texto normalizado entre grupos. Se separaron 16 familias para ajuste y 17 para reserva. Se comparten 16 cortes que aportan 23 de los 25 eventos reservados. La separación por familia deja abierta la validación en fechas nuevas.

Los tres rojos esperados de reserva corresponden a solo dos familias. Incluso con cero omisiones, el intervalo orientativo de falsos negativos llega a 56,1 %. Los intervalos por fila suponen independencia. La repetición de hechos, las dudas editoriales y la selección intencional limitan su interpretación. El resultado no demuestra que la propuesta mejore otras entradas.
