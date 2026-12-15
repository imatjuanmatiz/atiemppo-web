"""Metadatos y muestras regenerables. Solo JSON literal y tablas públicas del checkout.

vistas_publicas.json conserva el contrato de presentación (unidades, ejes,
controles). No contiene valores de negocio ni la fecha de una edición.
"""
import hashlib
import html
import json
import math
import re
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from statistics import median


MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
CONTRATO = json.loads(Path(__file__).with_name("vistas_publicas.json").read_text(encoding="utf8"))
FICHA = "fichas-analisis-transporte-bogota"
HORAS = "impacto-horas-operativas-288-230"
KM = "indice-sicetac-vehiculo-km"
VALLE = "valle-centro-impacto-sicetac"
PRESUPUESTO = "sensibilidad-presupuesto-sicetac"
REGION = "bogota-region-sicetac"
CIUDADES = "evolucion-sicetac-dic25-jul26"
RUTAS = "sicetac-horas"
GEO = "rutas_valle_centro_impacto_sicetac_data.js"
ANEXOS = {"score": ["report.md", "scorecard_data.json"], "balance": ["data.json"],
          VALLE: [GEO], PRESUPUESTO: ["data.js"], PRESUPUESTO + "-v2": ["data.js"]}


def comprobar(ok, razon="La vista cambió"):
    if not ok:
        raise ValueError(razon)


def huella(objeto):
    texto = json.dumps(objeto, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(texto.encode()).hexdigest()


def firmas(raiz, clave, slug):
    archivos = {}
    for nombre in ["index.html", *ANEXOS.get(clave, [])]:
        ruta = raiz / "reportes" / slug / nombre
        if nombre != "index.html" and "anchor" in CONTRATO[clave] and not ruta.exists():
            continue  # La guía permanece disponible. El lector rechazará la tabla sin el anexo.
        comprobar(ruta.resolve() == ruta and ruta.is_file() and 0 < ruta.stat().st_size <= 100_000_000,
                  "Artefacto público ausente o inválido")
        archivos[nombre] = hashlib.sha256(ruta.read_bytes()).hexdigest()
    return archivos


def mes(p):
    comprobar(isinstance(p, str) and re.fullmatch(r"20\d\d(?:0[1-9]|1[012])", p), "Período inválido")
    return p


def fecha(s):
    comprobar(date.fromisoformat(s).isoformat() == s)
    return s.replace("-", "")


def abreviar(p):
    return MESES[int(mes(p)[-2:]) - 1][:3].upper()


def numero(n):
    comprobar(type(n) in (float, int) and math.isfinite(n) and abs(n) < 2**53, "Valor ausente o no finito")
    return n


def fmt(n, dec=0, fijo=False):
    """Redondeo de las tablas en es-CO. Conserva la precisión que ve el lector."""
    x = Decimal(str(numero(n))).quantize(Decimal(1).scaleb(-dec), rounding=ROUND_HALF_UP)
    texto = format(x, f",.{dec}f")
    if not fijo and dec:
        texto = texto.rstrip("0").rstrip(".")
    return texto.translate(str.maketrans(",.", ".,"))


def conteo(n):
    comprobar(numero(n) >= 0 and n == int(n))
    return fmt(n)


def cop(n):
    comprobar(numero(n) >= 0)
    return "$\xa0" + fmt(n)


def ventana(fin, previo=False):
    periodo = mes(fin)
    otra = str(int(periodo[:4]) - int(previo)) + periodo[-2:]
    return otra[:4] + "01–" + otra


def externa(raiz, clave, pagina, nombre, variable, decodificador, leer):
    patron = rf'<script\b[^>]*\bsrc="(?:\./)?{re.escape(nombre)}(?:\?[^"]*)?"'
    comprobar(len(re.findall(patron, pagina)) == 1, "El reporte ya no carga el anexo")
    texto = leer(raiz, f"reportes/{clave}/{nombre}")
    inicio = re.match(r"\s*window\." + variable + r"\s*=\s*", texto)
    comprobar(inicio, "Asignación de datos ausente")
    datos, fin = decodificador.raw_decode(texto, inicio.end())
    comprobar(texto[fin:].strip() in ("", ";"), "Se esperaba solo JSON literal")
    return datos


def bogota(pagina, datos):
    comprobar("costo_km_promedio" in pagina and "configMatrix" in pagina)
    inicio, fin = (mes(datos["kpis"][k]) for k in ["periodo_base", "periodo_latest"])
    filas = [r for r in datos["matrix"] if r["configuracion"] == "3S3"][:4]
    valores = [[r["rango_km"], r["tipo_via_dominante"], conteo(r["rutas"]), cop(r["costo_promedio"]),
                fmt(r["indice_promedio"], 1), cop(r["costo_km_promedio"])] for r in filas]
    comprobar(len({tuple(f[:2]) for f in valores}) == len(valores))
    return f"{fin} · base {inicio}", [inicio, fin], CONTRATO[REGION]["headers"], valores


def ciudades(pagina, datos):
    periodos = [mes(r["periodo"]) for r in datos["national"]]
    inicio, fin = min(periodos), max(periodos)
    historia = {(r["capital"], mes(r["periodo"])): r["indice"] for r in datos["cityHistory"]}
    base = min(p for _, p in historia)
    columnas = [f"ÍNDICE {abreviar(p)}-{p[2:4]}" for p in (inicio, fin)]
    comprobar(all(f"<TH>{col}</TH>" in pagina.upper() for col in columnas))
    cabecera = ["CAPITAL", "RUTAS", *columnas, "CAMBIO PUNTOS", "VARIACIÓN"]
    filas = []
    for r in datos["cityCompare"][:4]:
        ciudad = r["capital"]
        # Algunos generadores históricos conservaron sufijos de meses antiguos.
        # Mandan los dos encabezados visibles y las observaciones de la serie.
        v1, v2 = r["indice_dic"], r["indice_jul"]
        comprobar(all(fmt(historia[ciudad, p], 2) == fmt(v, 2) for p, v in [(inicio, v1), (fin, v2)]))
        comprobar(abs(v2 - v1 - r["delta_puntos"]) < .0001 and
                  abs((v2 / v1 - 1) * 100 - r["variacion_pct"]) < .0001)
        filas.append([ciudad, conteo(r["rutas"]), fmt(v1, 2, True), fmt(v2, 2, True),
                      "+" + fmt(r["delta_puntos"], 2, True), ('+' if r['variacion_pct'] >= 0 else '') + fmt(r['variacion_pct'], 1, True) + '%'])
    return f"{inicio}–{fin}", [base, inicio, fin], cabecera, filas


def ficha_bogota(pagina, datos):
    corte = re.findall(r"Corte enero[-–]([a-z]+) (20\d\d) vs\.? (20\d\d)\.", pagina)
    comprobar(len(corte) == 1, "Ventana territorial ambigua")
    nombre, anterior, actual = corte[0]
    comprobar(int(actual) == int(anterior) + 1)
    fin = mes(actual + f"{MESES.index(nombre) + 1:02}")
    seccion = pagina.split('id="territorio-11001000"', 1)[1].split("</article>", 1)[0]
    comprobar("Principal ruta hacia Bogotá" in seccion)
    tabla = seccion.split("<tr><th>#", 1)[1].split("</table>", 1)[0]
    cabecera = ["#", *re.findall(r"<th>([^<]+)</th>", tabla)]
    comprobar(cabecera == ["#", "Ruta", "Viajes " + anterior[2:], "Viajes " + actual[2:], "Var.",
                           "Ton " + anterior[2:], "Ton " + actual[2:], "Var. ton", "Producto principal " + actual])
    hacia = [r for r in datos if r["direction"] == "destino_puerto" and r["port_code"] == "11001000"]
    filas = []
    for i, contenido in enumerate(re.findall(r"<tr>(.*?)</tr>", tabla, re.S)[:4]):
        def limpio(celda):
            return html.unescape(re.sub(r'</?(?:b|small|em|i)(?: class="[^"]*")?>', "",
                                        celda.replace("<small>", "\n")).strip())
        fila = [limpio(c) for c in re.findall(r"<td>(.*?)</td>", contenido, re.S)]
        r = hacia[i]
        comprobar(int(fila[0]) == r["rank"] == i + 1 and fila[1] == f'{r["origen"]} -> {r["destino"]}\n{r["route"]}')
        for a, v, t in [(anterior, 2, 5), (actual, 3, 6)]:
            comprobar(fila[v] == conteo(r["viajes_" + a]) and fila[t] == fmt(r["toneladas_" + a]),
                      "Discrepancia entre la ficha y sus rutas")
        filas.append(fila)
    return ventana(fin, True) + " vs " + ventana(fin), [actual + "01", fin], cabecera, filas


def matriz(clave, pagina, datos):
    anual = clave == KM
    if anual:
        inicio, fin = mes(datos["annualBasePeriod"]), mes(datos["currentPeriod"])
        comparacion = datos["annualComparisonKey"]
        referencia, = [r for r in datos["comparisons"] if r["key"] == comparacion]
        comprobar(datos["scope"] == "capital_origins" and datos["sourceQuality"]["coverage_complete"] is True
                  and fin == referencia["current_period"] == datos["sourceQuality"]["period"]
                  and inicio == referencia["base_period"] == str(int(fin[:4]) - 1) + "12"
                  and comparacion == "acumulado_" + fin[:4] and "DATA.annualComparisonKey" in pagina,
                  "Cambió la comparación acumulada o la cobertura")
        periodo = f"{inicio}–{fin}"
        columnas = [r for r in datos["matrix"] if r["comparison_key"] == comparacion and r["horas_logisticas"] == 2]
        campo, metrica, dec = "configuracion", "aumento_pct_promedio", 2
        comprobar('value="pct">Aumento %' in pagina)
    else:
        inicio = mes(datos["national"]["base_table"].rsplit("_", 1)[1])
        fin = fecha(datos.get("costDate", datos["normativa"]["fecha_vigencia"][:10]))
        comprobar(datos["national"]["cost_table"].endswith("_" + fin) and datos["baseHours"] == 288
                  and datos["currentHours"] == 230 and 'value="pct">Impacto %' in pagina)
        periodo = f"muestra {inicio} · costos {fin}"
        columnas = datos["matrix"]
        campo, metrica, dec = "configuracion_analisis", "impacto_pct_ponderado", 1
    rangos = datos["rangeOrder"]
    comprobar(len(rangos) == len(set(rangos)) == (5 if anual else 6) and metrica in pagina)
    comprobar(all(re.fullmatch(r"(?:\d+-\d+|>\d+) km", r) for r in rangos))
    valores = {(r[campo], r["rango_km"]): r for r in columnas}
    comprobar(len(valores) == len(columnas), "Celda de matriz duplicada")
    filas = []
    for config in datos["configOrder"]:
        if not any(c == config for c, _ in valores):
            continue
        fila = [config]
        for rango in rangos:
            r = valores[config, rango]
            comprobar(r["rutas"] > 0 and r["km_promedio"] > 0)
            fila.append(fmt(r[metrica], dec) + "%\n" + conteo(r["rutas"]) + " rutas · km prom. " + fmt(r["km_promedio"]))
        filas.append(fila)
        if len(filas) == 4:
            break
    return periodo, [inicio, fin], ["VEHÍCULO", *(r.upper() for r in rangos)], filas


def presupuesto(clave, pagina, datos):
    meta = datos["meta"]
    inicio, fin = [mes(s.replace("-", "")) for s in meta["rango_rndc"].split(" a ")]
    costos = fecha(meta["corte"])
    escenario = "combinado_1000"
    comprobar(datos["scenarios"][escenario] == {"titulo": "Todo junto · ACPM +$1.000", "subtitulo": "costo +8% y −1 hora"}
              and datos["configs"][0] == "2" and meta["records"] == len(datos["rows"])
              and meta["rutas_por_banda"] == (2 if clave.endswith("-v2") else 5)
              and inicio[:4] == fin[:4] and "base_h8_api" in pagina and escenario in pagina,
              "Cambió el escenario de presupuesto")
    cabecera = ["BANDA\n· #", "RUTA", f"VIAJES\n{abreviar(inicio)}–{abreviar(fin)}", "KM",
                "VALOR HOY\nH8 OFICIAL", "VALOR ESPERADO\nH8 SIMULADO", "IMPACTO\nCOP", "IMPACTO\n%"]
    filas = []
    for r in [x for x in datos["rows"] if x["configuracion"] == "2"][:4]:
        ton = fmt(r["toneladas_" + fin[:4]])
        viajes = conteo(r["viajes_" + fin[:4]])
        antes, despues = r["base_h8_api"], r[escenario + "_final"]
        delta, pct = r[escenario], r[escenario + "_pct"]
        comprobar(antes > 0 and delta >= 0 and abs(despues - antes - delta) < 1
                  and abs(delta / antes * 100 - pct) < .01, "Escenario inconsistente")
        filas.append([r["banda_km"] + "\n#" + str(r["rango_en_banda"]),
                      r["ruta"] + "\n" + ton + " toneladas · ID SICE " + str(r["rutasid"]),
                      viajes, fmt(r["km"]), "$ " + fmt(antes), "$ " + fmt(despues),
                      "+$ " + fmt(delta), "+" + fmt(pct, 1) + "%"])
    return f"RNDC {inicio}–{fin} · SICE-TAC {costos}", [inicio, fin, costos], cabecera, filas


def valle(pagina, datos):
    meta = datos["metadata"]
    fin, inicio = [mes(p) for p in meta["comparacion"].split(" vs ")]
    comprobar(meta["horas_logisticas"] == 2 and meta["total_rutas_geojson"] == len(datos["features"])
              and "v >= 30" in pagina)
    resultados = []
    for config in meta["configs"]:
        valores = [r["properties"]["metricas"].get(config, {}).get("variacion_pct") for r in datos["features"]]
        validos = sorted(numero(n) for n in valores if n is not None)
        comprobar(len(validos) == meta["stats"][config]["con_dato"])
        if not validos:
            continue
        prom = sum(validos) / len(validos)
        fila = [config, conteo(len(validos)), *(fmt(n, 1) + "%" for n in (prom, median(validos), max(validos))),
                conteo(sum(n >= 30 for n in validos))]
        resultados.append((prom, fila))
    filas = [f for _, f in sorted(resultados, key=lambda p: -p[0])[:4]]
    return f"{inicio}–{fin}", [inicio, fin], CONTRATO[VALLE]["headers"], filas


def horas_ruta(pagina, datos, archivos):
    dia, nombre, anio = re.findall(r"costos fijos actualizados al (\d\d?)-([a-z]{3})-(20\d\d)", pagina)[0]
    mes_costos = [s[:3] for s in MESES].index(nombre) + 1
    fin = fecha(f"{anio}-{mes_costos:02}-{int(dia):02}")
    # Este HTML publica la vigencia de costos pero omite el mes de la muestra.
    # La evidencia del productor de mayo solo es válida para el artefacto revisado.
    sellado = archivos["index.html"] == "689271b0769c00580c3cb4982616743946ded83db87b6f6892f4997fd272f63e"
    fechas = (["202605"] if sellado else []) + [fin]
    periodo = ("muestra 202605 · " if sellado else "") + "costos " + fin
    if "samplePeriod" in datos:
        muestra_rndc = mes(datos["samplePeriod"])
        comprobar(f"Muestra RNDC {MESES[int(muestra_rndc[4:])-1]} de {muestra_rndc[:4]}" in pagina
                  and muestra_rndc <= fin[:6], "Muestra de horas incompatible")
        fechas = [muestra_rndc, fin]
        periodo = f"muestra {muestra_rndc} · costos {fin}"
    ranking = "top100_viajes_pagados"
    comprobar(any(x["ranking"] == ranking and x["base"] == 288 and x["escenario_comparado"] == 230
                  for x in datos["summary"]) and "impacto_total_potencial_abs" in pagina)
    candidatos = [r for r in datos["routes"] if r["ranking"] == ranking and r["escenario_horas_habiles_mes"] == 230]
    filas = []
    for r in sorted(candidatos, key=lambda x: -abs(numero(x["impacto_total_potencial"])))[:4]:
        nombre = r["nombre_sice"] + "\n" + r["mun_origen"] + " → " + r["mun_destino"]
        banda = datos["rangeLabels"].get(r["rango_ruta"], r["rango_ruta"])
        filas.append([str(r["rank_importancia"]), nombre, r["tipo_vehiculo"], banda, fmt(r["km_total"], 2),
                      conteo(r["viajes_pagados"]), cop(r["total_viaje_escenario"]), cop(r["delta_vs_288"]),
                      fmt(r["delta_pct_vs_288"] * 100, 1, True) + "%",
                      "$ " + fmt(r["impacto_total_potencial"] / 1e6, 1) + " millones COP", cop(r["delta_por_100_km"])])
    return periodo, fechas, CONTRATO[RUTAS]["headers"], filas


def extraer_tabla(raiz, clave, pagina, archivos, datos_html, decodificador, leer):
    if clave == FICHA:
        return ficha_bogota(pagina, datos_html(pagina, "ROUTES"))
    if clave in (HORAS, KM):
        return matriz(clave, pagina, datos_html(pagina, "DATA"))
    if clave == CIUDADES:
        return ciudades(pagina, datos_html(pagina, "DATA"))
    if clave == REGION:
        return bogota(pagina, datos_html(pagina, "DATA"))
    if clave == RUTAS:
        return horas_ruta(pagina, datos_html(pagina, "APP"), archivos)
    if clave == VALLE:
        return valle(pagina, externa(raiz, clave, pagina, GEO, "SICETAC_VARIACION_DATA", decodificador, leer))
    comprobar(clave in (PRESUPUESTO, PRESUPUESTO + "-v2"))
    datos = externa(raiz, clave, pagina, "data.js", "SIM_TOP10_SICETAC", decodificador, leer)
    return presupuesto(clave, pagina, datos)


def metadata(clave, ficha, ids, pagina, archivos, anclas=()):
    regla = CONTRATO[clave]

    def presente(control):
        if ids[control] == 1:
            return True
        if clave == "access" and control in ("paretoBlock", "paretoCorr", "paretoMetric"):
            return ids["paretoControls"] == 1 and pagina.count(f'id="{control}"') == 1
        generado = re.fullmatch(r"((?:salida|entrada|bizagra)Controls)(Corr|Search)", control)
        return bool(clave == "access" and generado and ids[generado[1]] == 1
                    and 'id="${containerId}' + generado[2] + '"' in pagina)

    vista = {k: regla[k] for k in ["source", "grain", "direction", "unit"]}
    base = "https://atiemppo.com/reportes/" + ficha["id"] + "/#"
    vista["controls"] = [c for c in regla["controls"] if presente(c)]
    enlaces = dict.fromkeys([*regla["views"], regla.get("anchor"), *anclas])
    vista["links"] = [base + ancla for ancla in enlaces if ancla and ids[ancla] == 1]
    vista["files"] = archivos
    vista["status"] = "review"
    return vista


def muestra(raiz, clave, pagina, ficha, ids, datos_html, decodificador, leer):
    regla, meta = CONTRATO[clave], ficha["metadata"]
    ancla = regla["anchor"]
    comprobar(set(meta["files"]) == {"index.html", *ANEXOS.get(clave, [])}, "Falta el anexo de la tabla")
    comprobar(ids[ancla] == 1 and meta["controls"] == regla["controls"], "Cambió la tabla o un filtro")
    comprobar(set(regla["filters"]) <= set(meta["controls"]), "Filtros de la tabla ausentes")
    periodo, fechas, columnas, filas = extraer_tabla(raiz, clave, pagina, meta["files"], datos_html, decodificador, leer)
    comprobar(fechas == sorted(fechas) and fechas[-1] <= fecha(ficha["updated"])[:len(fechas[-1])],
              "Corte posterior a la publicación")
    declarado = re.search(r"\bcorte estadístico (20\d{4})\b", ficha["description"].lower())
    if declarado:
        comprobar(declarado[1] == fechas[-1][:6], "Corte del catálogo y de la tabla incompatibles")
    comprobar(len(filas) == len({f[0] + "\n" + f[1] for f in filas}) == 4 and
              all(len(f) == len(columnas) for f in filas), "Tabla incompleta")
    comprobar(all(isinstance(s, str) and s.strip() and len(s) <= 230 and not re.search(r"[<\x00-\x09\x0b-\x1f]", s)
                  for fila in [columnas, *filas] for s in fila), "Texto inválido en una celda")
    tabla = dict(id=ficha["id"], updated=ficha["updated"], name=ficha["name"], anchor=ancla,
                 period=periodo, dates=fechas, source=meta["source"], unit=meta["unit"],
                 files=meta["files"], filters=regla["filters"], headers=columnas, rows=filas)
    # Evitar que los controles predeterminados de otro gráfico se confundan con
    # filtros aplicados a la cifra. Las matrices cruzan todas sus filas y bandas.
    aplicados = {
        FICHA: {"territory": "11001000", "direction": "destino_puerto", "rank": "viajes"},
        KM: {"comparison": "acumulado_" + fechas[-1][:4], "hours": "2", "metric": "pct", "scope": "capital_origins"},
        HORAS: {"baseHours": "288", "currentHours": "230", "metric": "pct", "vehicle": "all"},
        REGION: {"configMatrix": "3S3"},
        CIUDADES: {"comparison": periodo, "base": fechas[0]},
        VALLE: {"origin": "all", "vehicle": "all", "hours": "2", "comparison": periodo},
        RUTAS: {k: regla["filters"][k] for k in ("rankingSelect", "routeScenarioSelect", "routeSort", "vehicleSelect")
                if k in regla["filters"]},
    }
    tabla["applied"] = aplicados.get(clave, regla["filters"])
    tabla["proof"] = huella({"contract": regla, "files": meta["files"], "dates": fechas})
    tabla["digest"] = huella(tabla)
    return tabla


def completar(datos, tablas):
    fin, accesos = datos["cut"], datos["access"]["cut"]
    capitales = [p for serie in datos["cap"].values() for p in serie]
    periodos = {"score": fin, "top": ventana(fin), "ports": ventana(fin, True) + " vs " + ventana(fin),
                "access": ventana(accesos) + " vs " + ventana(accesos, True),
                "sice": ventana(fin) + " · catálogo " + max(datos["sice"]),
                "cap": max(capitales) + " · bases " + " y ".join(sorted([datos["base"], *datos["capBases"]])),
                "balance": max(datos["loads"]), "acpm": min(datos["acpm"]) + "–" + max(datos["acpm"]),
                "perfil-rutas-sicetac": fecha(datos["profile"]["cut"]),
                "diesel": fecha(datos["fuelDate"]) + " · escenario H8"}
    # Separar la referencia puntual cuando le falta el mes anterior.
    serie = sorted(datos["acpm"])
    ultimo = serie[-1]
    anterior = str(int(ultimo) - (89 if ultimo.endswith("01") else 1))
    if len(serie) > 1 and anterior not in serie and ultimo == fecha(datos["fuelDate"])[:6]:
        periodos["acpm"] = f"{serie[0]}–{serie[-2]} · referencia SICE-TAC {ultimo}"
    for clave, ficha in datos["reports"].items():
        meta = ficha["metadata"]
        if clave in periodos:
            meta.update(period=periodos[clave], status="series")
        elif clave in tablas:
            t = tablas[clave]
            meta.update(period=t["period"], status="sample", defaults=t["filters"], filters=t["applied"])
        meta["proof"] = huella(ficha)
    datos["samples"] = {"version": 1, "tables": tablas,
                        "index": huella({k: r["metadata"]["proof"] for k, r in datos["reports"].items()})}
    return datos
