# Índice de cargue y descargue RNDC: ciudades y departamentos

**Corte:** 2026-10 por fecha de salida de cargue  ·  **Configuración inicial:** 3S3  ·  **Periodo:** 202501–202610

## Lectura principal

El índice compara los manifiestos completos intermunicipales con origen en un territorio frente a los manifiestos completos con destino en ese territorio. Ambos extremos del mismo registro se asignan al mes de salida del cargue, aunque la llegada ocurra después. La vista inicial usa 3S3 y cada configuración vehicular se mantiene separada.

El [mapa interactivo](https://atiemppo.com/reportes/indice-cargue-descargue-rndc/#mapa) abre con todos los municipios con registros y coordenadas en el corte. Tiene filtros por mes, configuración y nivel geográfico. Los colores distinguen índices menores que 1, iguales a 1 y mayores que 1. La trama indica que falta el denominador. Para municipios sin coordenadas en el maestro DIVIPOLA se utiliza un punto interior del polígono del DANE MGN 2025. La [infografía descargable](https://atiemppo.com/reportes/indice-cargue-descargue-rndc/infografia-cargue-descargue-rndc.png) compara tres series de la configuración 3S3. Consulta también las [definiciones RNDC y SICETAC](https://atiemppo.com/reportes/definiciones/) y el [catálogo de Reportes Vivos](https://atiemppo.com/reportes/).

### Principales municipios

| Municipio | Departamento | Manifiestos con origen | Manifiestos con destino | Diferencia | Índice |
|---|---|---:|---:|---:|---:|
| BUENAVENTURA | VALLE DEL CAUCA | 35.859 | 14.710 | 21.149 | 2,44 |
| CARTAGENA DE INDIAS | BOLÍVAR | 24.370 | 15.227 | 9.143 | 1,60 |
| BARRANQUILLA | ATLÁNTICO | 17.689 | 17.721 | -32 | 1,00 |
| BOGOTÁ, D.C. | BOGOTÁ, D.C. | 11.466 | 21.245 | -9.779 | 0,54 |
| SANTA MARTA | MAGDALENA | 13.728 | 6.965 | 6.763 | 1,97 |
| YUMBO | VALLE DEL CAUCA | 9.857 | 9.861 | -4 | 1,00 |
| TOCANCIPÁ | CUNDINAMARCA | 8.949 | 7.576 | 1.373 | 1,18 |
| MEDELLÍN | ANTIOQUIA | 4.646 | 8.103 | -3.457 | 0,57 |
| FUNZA | CUNDINAMARCA | 4.041 | 6.718 | -2.677 | 0,60 |
| PALMIRA | VALLE DEL CAUCA | 4.106 | 6.563 | -2.457 | 0,63 |

### Departamentos consolidados

| Departamento | Manifiestos con origen | Manifiestos con destino | Diferencia | Índice |
|---|---:|---:|---:|---:|
| VALLE DEL CAUCA | 63.907 | 52.089 | 11.818 | 1,23 |
| CUNDINAMARCA | 40.660 | 43.707 | -3.047 | 0,93 |
| ANTIOQUIA | 36.860 | 44.385 | -7.525 | 0,83 |
| ATLÁNTICO | 27.866 | 29.422 | -1.556 | 0,95 |
| BOLÍVAR | 26.502 | 17.841 | 8.661 | 1,49 |
| SANTANDER | 18.526 | 16.541 | 1.985 | 1,12 |
| BOGOTÁ, D.C. | 11.466 | 21.245 | -9.779 | 0,54 |
| MAGDALENA | 21.180 | 11.059 | 10.121 | 1,92 |
| BOYACÁ | 15.708 | 7.946 | 7.762 | 1,98 |
| META | 12.213 | 10.503 | 1.710 | 1,16 |

## Definición y alcance

- Fuente de las mediciones: registros de `manifiestos_detalle`; no se usó la tabla de estadísticas agregadas. Cada fila con campos completos cuenta una vez en origen y una vez en destino. El TXT carece de un radicado único para identificar manifiestos.
- Se incluyen manifiestos con fecha de salida y llegada válidas, llegada igual o posterior a la salida, códigos de origen y destino reconocidos, configuración vehicular y archivo fuente identificados.
- Cargue: conteo de manifiestos completos con origen en el territorio. Descargue: conteo de esos mismos manifiestos con destino en el territorio. El destino se agrupa por el mes de salida del cargue, incluso cuando su fecha de llegada cae en el mes siguiente.
- Índice: manifiestos con origen ÷ manifiestos con destino. La diferencia es origen menos destino. Un índice mayor que 1 indica más manifiestos que salen; menor que 1, más manifiestos que llegan.
- La vista intermunicipal excluye manifiestos cuyo origen y destino corresponden al mismo municipio, una vez consolidados los centros poblados al municipio padre mediante el maestro DIVIPOLA.
- Las configuraciones vehiculares se comparan por separado. El informe no suma configuraciones de capacidades distintas.
- Cobertura: 28.029.489 manifiestos completos en 22 archivos fuente; 28.029.489 filas tienen fecha de cargue dentro de la cohorte 202501–202610. Se excluyeron 0 filas de esa cohorte por no cumplir todos los criterios de inclusión.
- La última fecha de llegada registrada entre los manifiestos completos incluidos es 2026-12-01; La cohorte de cargue puede incluir llegadas de meses posteriores.
- El maestro DIVIPOLA aporta los códigos y nombres territoriales. El código RNDC 27086000 se homologa al código oficial 27493000 de Nuevo Belén de Bajirá. El índice se calcula desde las filas con campos completos.

Fuente: Ministerio de Transporte, RNDC (`manifiestos_detalle`). Cálculos ATIEMPPO 2026.
