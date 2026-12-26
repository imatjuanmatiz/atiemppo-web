"""Genera el extracto público para Bruno a partir de un solo checkout del sitio.

Se ejecuta sin red. No ejecuta scripts de los reportes. Solo los informes
listados en el catálogo y en fuentes.json son aptos para este consumidor.
"""

import argparse
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from collections import Counter
from datetime import date, datetime
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo


# -I excluye el directorio del script. Solo se importa el módulo de este checkout.
sys.path.insert(0, str(Path(__file__).resolve().parent))
import metadatos


MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
CORTOS = [m[:3] for m in MESES]
PERFIL = "perfil-rutas-sicetac"
CLAVES = {PERFIL, "score", "sice", "balance", "top", "ports", "access", "acpm", "cap", "diesel"}
CONFIG = Path(__file__).with_name("fuentes.json")
FECHA_LOCAL = ZoneInfo("America/Bogota")


def exigir(ok, motivo):
    if not ok:
        raise ValueError(motivo)


def guardar(tabla, clave, valor):
    exigir(clave not in tabla, f"Clave repetida: {clave}")
    tabla[clave] = valor


def objeto(pares):
    resultado = dict(pares)
    if len(resultado) != len(pares):
        # Solo recorremos los pares en Python para identificar la primera clave repetida.
        vistos = {}
        for clave, valor in pares:
            guardar(vistos, clave, valor)
    return resultado


def invalido(token):
    raise ValueError(f"Número JSON inválido: {token}")


JSON = json.JSONDecoder(object_pairs_hook=objeto, parse_constant=invalido)


def series_scorecard(texto):
    """Valida el JSON completo y conserva solo las dos series que coteja nacional()."""
    campos = ("monthly", "monthly_movements")

    def seleccionar(pares):
        # El decodificador entrega los hijos antes que la raíz. Soltar cada ruta
        # en este punto evita acumular los diccionarios de detalle en sus listas.
        fila = objeto(pares)
        if "mes" in fila or ("monthly" in fila and "monthly_movements" in fila):
            return fila
        return None

    datos = json.loads(texto, object_pairs_hook=seleccionar, parse_constant=invalido)
    exigir(isinstance(datos, dict) and all(isinstance(datos.get(c), list) for c in campos),
           "Faltan series mensuales del Scorecard")
    for campo in campos:
        exigir(all(isinstance(fila, dict) and "mes" in fila for fila in datos[campo]),
               f"Fila mensual sin mes en {campo}")
    return {campo: datos[campo] for campo in campos}


def validar_numero(valor, *, entero=False, positivo=False):
    exigir(type(valor) in (float, int) and math.isfinite(valor) and valor >= 0, "Número inválido")
    if positivo:
        exigir(valor > 0, "Se esperaba una cantidad mayor que cero")
    if entero:
        exigir(valor == int(valor) and valor <= 2**53 - 1, "Conteo o monto entero inválido")
        return int(valor)
    return valor


def fecha(valor):
    valor = str(valor)
    exigir(re.fullmatch(r"20\d\d-\d\d-\d\d", valor), f"Fecha inválida: {valor}")
    return date.fromisoformat(valor).isoformat()


def mes(valor):
    p = str(valor)
    exigir(re.fullmatch(r"20\d\d(?:0[1-9]|1[0-2])", p), f"Mes inválido: {p}")
    return p


def mes_fecha(valor):
    return fecha(valor)[:7].replace("-", "")


def periodo(etiqueta):
    nombre, anio = etiqueta.lower().split()
    return mes(anio + f"{CORTOS.index(nombre) + 1:02}")


def meses(inicio, fin):
    def ordinal(p):
        return int(p[:4]) * 12 + int(p[4:]) - 1
    exigir(inicio <= fin, "Intervalo invertido")
    return [f"{n // 12}{n % 12 + 1:02}" for n in range(ordinal(inicio), ordinal(fin) + 1)]


def etiqueta_base(base):
    return CORTOS[int(base[4:]) - 1].title() + "-" + base[2:4] + "=100"


def leer(raiz, ruta, limite=32_000_000):
    archivo = raiz / ruta
    exigir(archivo.resolve() == archivo and archivo.is_file(), f"Falta la fuente regular {ruta}")
    exigir(0 < archivo.stat().st_size <= limite, f"Tamaño inesperado en {ruta}")
    return archivo.read_text(encoding="utf-8-sig")


def yaml_catalogo(texto):
    """Ruby con Psych está disponible donde se compila Jekyll. PyYAML es opcional."""
    try:
        import yaml
    except ImportError:
        ruby = """
          require 'yaml'
          require 'json'
          doc = STDIN.read
          datos = YAML.safe_load(doc)
          Psych.parse(doc).root.children.each do |entry|
            keys = entry.children.each_slice(2).map { |key, _| key.value }
            abort 'Campo YAML repetido' unless keys.uniq == keys
          end
          print JSON.generate(datos)
        """
        salida = subprocess.run(["ruby", "-e", ruby], input=texto, capture_output=True,
                                encoding="utf-8", timeout=15, check=False)
        exigir(salida.returncode == 0, "No se pudo leer _data/reportes.yml con Ruby y YAML seguro")
        return JSON.decode(salida.stdout)

    class Lector(yaml.SafeLoader):
        def construct_mapping(self, node, deep=False):
            campos = [k.value for k, _ in node.value]
            exigir(len(campos) == len(set(campos)), "Campo YAML repetido")
            return super().construct_mapping(node, deep=deep)

    return yaml.load(texto, Loader=Lector)


class Anclas(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = Counter()

    def handle_starttag(self, tag, attrs):
        for clave, valor in attrs:
            if clave == "id":
                self.ids[valor] += 1


def verificar_muestra(raiz, slug, pagina, ficha, entrada, tabla):
    """Autoriza solo la tabla de esta edición. Un cambio deja disponible la guía."""
    if (not tabla or tabla.get('id') != slug or tabla.get('name') != ficha['name']
            or ficha['updated'] != tabla.get('updated')):
        return False
    if metadatos.huella({k: v for k, v in tabla.items() if k != 'digest'}) != tabla.get('digest'):
        return False
    archivos = tabla.get('files', {})
    if 'index.html' not in archivos:
        return False
    for nombre, sha in archivos.items():
        if not re.fullmatch(r'[a-zA-Z0-9_-]+\.(?:html|js|json|md)', nombre):
            return False
        archivo = raiz / 'reportes' / slug / nombre
        if (not archivo.is_file() or archivo.resolve() != archivo or archivo.stat().st_size > 100_000_000
                or hashlib.sha256(archivo.read_bytes()).hexdigest() != sha):
            return False
    if pagina.count('id="' + tabla['anchor'] + '"') != 1:
        return False
    ficha.update(tableDigest=tabla['digest'], description=entrada['description'])
    return True


def catalogo(raiz, hoy):
    muestras = {}
    fuentes = JSON.decode(CONFIG.read_text(encoding="utf-8"))
    entradas = yaml_catalogo(leer(raiz, "_data/reportes.yml", 512_000))
    guia = leer(raiz, "reportes/definiciones/report.md", 1_000_000)
    fichas = {}
    for bloque in re.split(r"(?m)^### ", guia)[1:]:
        titulo, _, contenido = bloque.partition("\n")
        preguntas = re.findall(r"(?m)^\*\*Pregunta que responde\.\*\* (.+)$", contenido)
        if preguntas:
            exigir(len(preguntas) == 1, f"Definición ambigua: {titulo}")
            guardar(fichas, titulo.strip(), preguntas[0].strip().replace("`", ""))
    informes, paginas, vistos = {}, {}, set()
    # Es el orden que aplica Liquid a la biblioteca y al índice de reportes.
    for entrada in reversed(sorted(entradas, key=lambda e: fecha(e["updated_at"]))):
        id_url = re.fullmatch(r"/reportes/([a-z0-9-]+)/", entrada["url"])
        exigir(id_url, "La URL del reporte no corresponde a una ruta pública de la biblioteca")
        slug = id_url[1]
        exigir(slug not in vistos, "El catálogo repite una ruta")
        vistos.add(slug)
        if slug not in fuentes:
            # La ficha pública de Jekyll basta para orientar. Sus cifras requieren validación.
            print(f"::notice::Solo ficha pública para {slug}. Sin extracción de cifras.")
            continue
        regla = fuentes[slug]
        clave = regla["clave"]
        actualizada = fecha(entrada["updated_at"])
        exigir(fecha(entrada["published_at"]) <= actualizada <= hoy, f"Fecha editorial inválida: {slug}")
        pagina = leer(raiz, f"reportes/{slug}/index.html")
        anclas = Anclas()
        anclas.feed(pagina)
        anclas.close()
        for ancla in regla["anclas"]:
            if ancla == regla.get("ancla_muestra"):
                continue  # Si la tabla cambia, solo caduca esa muestra. La guía tiene otra ancla.
            exigir(anclas.ids[ancla] == 1, f"Ancla ausente o repetida: {slug}#{ancla}")
        if clave in CLAVES:
            paginas[clave] = pagina
        if clave == "diesel":
            ayuda = "Cómo cambia el costo de ida al simular un alza del diésel por galón con ocho horas logísticas."
        else:
            exigir(slug in fichas, f"Falta la ficha de definiciones de {slug}")
            ayuda = fichas[slug]
        exigir(all(isinstance(v, str) and v.strip() and "<" not in v for v in
                   (entrada["title"], entrada["theme"], ayuda)), f"Texto editorial inválido: {slug}")
        guardar(informes, clave, {
            "id": slug, "name": entrada["title"], "topic": entrada["theme"], "help": ayuda,
            "keywords": regla["terminos"], "updated": actualizada,
        })
        ficha = informes[clave]
        ficha["description"] = entrada["description"]
        archivos = metadatos.firmas(raiz, clave, slug)
        ficha["metadata"] = metadatos.metadata(clave, ficha, anclas.ids, pagina, archivos, regla["anclas"])
        if clave not in CLAVES:
            try:
                tabla = metadatos.muestra(raiz, clave, pagina, ficha, anclas.ids, datos_html, JSON, leer)
                exigir(tabla["anchor"] in regla["anclas"] and
                       verificar_muestra(raiz, slug, pagina, ficha, entrada, tabla), "Fuente no verificada")
                muestras[clave] = tabla
            except (OSError, ValueError, TypeError, KeyError, IndexError, ArithmeticError, AttributeError) as error:
                print(f"::warning::Muestra de {slug} en revisión. Se conserva la orientación. {error}")
    exigir({r["id"] for r in informes.values()} == set(fuentes),
           "Se retiró un reporte del catálogo. Revisar sus enlaces y datos antes de publicar")
    exigir(set(paginas) == CLAVES, "Falta un reporte con cifras")
    return informes, paginas, muestras


def datos_html(pagina, nombre, *, etiqueta=False):
    """Lee únicamente un objeto o arreglo JSON. No evalúa JavaScript."""
    marca = re.escape(nombre)
    patron = (rf'<script\s+id="{marca}"\s+type="application/json">\s*'
              if etiqueta else rf"\bconst\s+{marca}\s*=\s*")
    marcas = list(re.finditer(patron, pagina))
    exigir(len(marcas) == 1, f"No se identificó una fuente única para {nombre}")
    datos, final = JSON.raw_decode(pagina, marcas[0].end())
    exigir(pagina[final:].lstrip().startswith("</script>" if etiqueta else ";"),
           f"Fin de JSON inesperado: {nombre}")
    return datos


def numero_co(celda):
    exigir(re.fullmatch(r"(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?", celda), "Número colombiano inválido")
    return float(celda.replace(".", "").replace(",", "."))


def tabla_md(texto, encabezado):
    bloques = texto.split(encabezado + "\n")
    exigir(len(bloques) == 2, f"Falta el apartado {encabezado}")
    lineas = bloques[1].split("\n## ", 1)[0].splitlines()
    return [[v.strip() for v in fila.strip("|").split("|")] for fila in lineas if fila.startswith("| ")]


def comprobar_fila(fila, viajes, toneladas, cop, p):
    exigir(fila[0] == viajes and abs(fila[1] - toneladas) < 0.051 and fila[2] == cop,
           f"Los Scorecards difieren en {p}")


def nacional(texto, rndc, serie):
    corte = mes(rndc["period"])
    marcas = re.findall(r"Corte: \*\*([^*]+)\*\* · rango RNDC: \*\*(\d{6})[–-](\d{6})\*\*", texto)
    exigir(len(marcas) == 1 and periodo(marcas[0][0]) == marcas[0][2] == corte,
           "Cortes RNDC incompatibles")
    desde = mes(marcas[0][1])
    tabla = tabla_md(texto, "## Serie mensual observada")
    exigir(tabla[0] == ["Mes", "Viajes", "Toneladas", "Valor pagado (COP)", "COP/t"],
           "Cambiaron las unidades del Scorecard")
    movimientos = {}
    for r in serie["monthly_movements"]:
        p = mes(r["mes"])
        if p < desde:
            continue
        alcance = r["tipo_movimiento"]
        exigir(alcance in ("Intermunicipal", "Urbano (origen = destino)"), f"Universo desconocido en {p}")
        guardar(movimientos.setdefault(p, {}), alcance, [
            validar_numero(r["viajes"], entero=True), validar_numero(r["toneladas"]),
            validar_numero(r["valor_pagado"], entero=True)])
    exigir(sorted(movimientos) == meses(desde, corte), "Cobertura mensual incompleta")
    actividad = {"inter": {}, "all": {}}
    for universo, periodo_id, viajes, ton, cop, vacios in rndc["monthly"]["*"]:
        p = mes(periodo_id)
        exigir(p <= corte, "Hay datos después del corte RNDC")
        if p < desde:
            continue
        exigir(type(universo) is int and universo in (1, 2), "Universo RNDC no admitido")
        clave = "inter" if universo == 1 else "all"
        fila = [validar_numero(viajes, entero=True), round(validar_numero(ton), 3),
                validar_numero(cop, entero=True), validar_numero(vacios, entero=True)]
        exigir(fila[3] <= fila[0], f"Viajes vacíos mayores al total en {p}")
        guardar(actividad[clave], p, fila)
    exigir(actividad["inter"].keys() == actividad["all"].keys() and corte in actividad["all"],
           "Los dos universos del Scorecard no se pueden comparar")
    totales = {}
    for r in serie["monthly"]:
        p = mes(r["mes"])
        if p < desde:
            continue
        partes = movimientos[p]
        exigir(len(partes) == 2, f"Falta un universo en {p}")
        suma = [sum(c) for c in zip(*partes.values())]
        comprobar_fila(suma, r["viajes"], r["toneladas"], r["valor_pagado"], p)
        guardar(totales, p, suma)
        if p in actividad["all"]:
            comprobar_fila(actividad["all"][p], *suma, p)
            comprobar_fila(actividad["inter"][p], *partes["Intermunicipal"], p)
            exigir(all(a >= b for a, b in zip(actividad["all"][p], actividad["inter"][p])),
                   f"Subtotal superior al total en {p}")
    exigir(totales.keys() == movimientos.keys(), "Faltan totales mensuales")
    meses_md = []
    for etiqueta, v, ton, pago, unitario in tabla[1:]:
        p = periodo(etiqueta)
        meses_md.append(p)
        viajes, toneladas, cop, valor_t = map(numero_co, (v, ton, pago, unitario))
        fila = movimientos[p]["Intermunicipal"]
        comprobar_fila(fila, viajes, toneladas, cop, p)
        exigir(fila[1] > 0 and abs(cop / fila[1] - valor_t) < 0.51, f"COP/t incompatible en {p}")
        if p not in actividad["inter"]:
            # El otro informe puede limitar los dos años a meses equivalentes.
            # El primero conserva su serie mensual pero no reporta la operación W.
            actividad["inter"][p] = [int(viajes), toneladas, int(cop), None]
    exigir(meses_md == meses(desde, corte), "Serie textual desordenada o incompleta")
    anio = int(corte[:4])
    anios = (str(anio - 1), str(anio))
    titulos = re.findall(r"(?m)^## Lectura acumulada [^\n]+", texto)
    exigir(len(titulos) == 1, "Falta la lectura acumulada intermunicipal")
    principal = tabla_md(texto, titulos[0])
    exigir(principal[0][0] == "Indicador intermunicipal", "Cambió el alcance principal del Scorecard")
    filas = tabla_md(texto, "## Referencia: efecto de reincorporar movimientos urbanos")
    columnas = filas[0]
    exigir(columnas[0] == "Indicador acumulado", "Falta el acumulado por universo")
    for y in anios:
        ventana = meses(y + "01", y + corte[4:])
        exigir(set(ventana) <= set(actividad["all"]), f"Comparativo incompleto en {y}")
        for clave, marca in (("inter", "intermunicipal"), ("all", "todos")):
            col = columnas.index(f"{y} {marca}")
            for i, concepto in enumerate(["Viajes", "Toneladas", "Valores pagados (COP)"]):
                celdas = [f[col] for f in filas[1:] if f[0] == concepto]
                suma = sum(actividad[clave][p][i] for p in ventana)
                if clave == "inter":
                    valores = [f[principal[0].index(y)] for f in principal[1:] if f[0] == concepto]
                    exigir(valores == celdas, f"Las dos tablas discrepan en {concepto} de {y}")
                exigir(len(celdas) == 1 and abs(suma - numero_co(celdas[0])) < 0.051,
                       f"Acumulado inconsistente: {concepto}, {clave}, {y}")
    return corte, actividad


def indice_nacional(sice):
    base, corte = mes(sice["base"]), mes(sice["period"])
    exigir(mes_fecha(sice["cutDate"]) == corte, "Fecha del índice SICE-TAC incompatible")
    exigir(sice["missingCombinations"] == 0 and sice["referenceCount"] == len(sice["catalog"])
           and 0 < sice["basket"] <= sice["baseEligible"], "Cobertura SICE-TAC incompleta")
    indice = {}
    for p, valor, _ in sice["trend"]:
        guardar(indice, mes(p), validar_numero(valor, positivo=True))
    exigir(indice and min(indice) == base and indice[base] == 100 and max(indice) == corte,
           "Base o corte SICE-TAC inválido")
    return base, dict(sorted(indice.items()))


def capitales(app, base):
    serie = {}
    corte = mes(app["currentPeriod"])
    calidad = app["sourceQuality"]
    exigir(calidad["coverage_complete"] is True and mes(calidad["period"]) == corte,
           "Cobertura de capitales incompleta")
    for r in app["series"]:
        if r["base"] == etiqueta_base(base):
            guardar(serie.setdefault(r["capital"], {}), mes(r["periodo"]),
                    round(validar_numero(r["indice"], positivo=True), 6))
    exigir(len(serie) == app["summary"]["capitales"] > 0, "No hay una serie por capital de la misma base")
    periodos = list(map(mes, app["periods"]))
    exigir(periodos == sorted(set(periodos)) and max(periodos) == corte, "Meses de capitales inválidos")
    for capital, valores in serie.items():
        exigir(sorted(valores) == periodos and valores.get(base) == 100, f"Base o serie inválida en {capital}")
    return serie


def combustible(app):
    resumen = app["summary"]
    corte = mes(resumen["mes_actual"])
    observados = {}
    # No incorporar los escenarios de acpmProjection en la serie observada.
    for r in app["acpmSeries"]:
        p = mes(r["mes_codigo"])
        exigir(mes_fecha(r["mes_vigencia"]) == p and p <= corte, f"Mes de ACPM inválido: {p}")
        guardar(observados, p, float(validar_numero(r["acpm_cop_galon"], positivo=True)))
    exigir(max(observados) == corte and observados[corte] == resumen["acpm_actual"]
           and len(observados) == resumen["acpm_serie_meses"], "Corte de ACPM incompatible")
    return observados


BLOQUES = {
    "salida_bogota": ("salida", "Bogotá → destinos"),
    "entrada_bogota": ("entrada", "Orígenes → Bogotá"),
    "paso_probable_bogota": ("bizagra", "Bizagras"),
}
METRICAS = ("viajes", "toneladas")


def texto_corto(s, n):
    exigir(isinstance(s, str) and s.strip() and not re.search(r"[<\x00-\x1f]", s),
           "Etiqueta pública inválida")
    return s if len(s) <= n else s[:n - 1] + "…"


def cuadrar(a, b, metrica):
    # Las toneladas tienen tres decimales. Solo se admite ruido de coma flotante.
    exigir(math.isclose(a, b, rel_tol=0, abs_tol=0 if metrica == "viajes" else 0.00001),
           f"No cuadra el agregado de {metrica} en Accesos")


def zoom(filas, anio, control):
    """Mismo agrupamiento, orden estable y precisión que paretoRows y renderPareto."""
    grupos = {}
    for r in filas:
        clave = (r["mercancia"], r["naturaleza_carga"])
        cantidades = grupos.setdefault(clave, dict.fromkeys(METRICAS, 0))
        for m in METRICAS:
            cantidades[m] += validar_numero(r[f"{m}_{anio}"], entero=m == "viajes")
    exigir(grupos, "Filtro vacío del Zoom")
    resultado = {"leaders": {}}
    for m in METRICAS:
        ranking = sorted(grupos.items(), key=lambda x: -x[1][m])
        # El resumen suma todas las filas agrupadas, incluidas las sin etiqueta.
        total = 0
        for _, valores in ranking:
            total += valores[m]
        cuadrar(total, validar_numero(control[f"{m}_{anio}"], entero=m == "viajes"), m)
        resultado[m] = math.floor(total + 0.5)
        resultado["leaders"][m] = [
            [texto_corto(nombre, 120 if i == 0 else 82), texto_corto(tipo or "Sin naturaleza", 70),
             math.floor(valores[m] + 0.5)]
            for i, ((nombre, tipo), valores) in enumerate(ranking[:3]) if nombre and valores[m] > 0
        ]
    return resultado


def accesos(pagina):
    app = datos_html(pagina, "DATA")
    # El período lo fija la tarjeta visible, no el último mes de otra publicación.
    tarjetas = re.findall(r'kpiCard\("Viajes (20\d\d)",\s*fmtTrips\(k\.viajes_\1\),\s*'
                          r'"ventana Ene-([A-Za-z]{3}) comparable"\)', pagina)
    exigir(len(tarjetas) == 1, "Ventana comparable de Accesos ausente o ambigua")
    anio, final = tarjetas[0]
    corte = periodo(final + " " + anio)
    previo = str(int(anio) - 1)
    exigir(f"Total ${{metric.label}} {anio}" in pagina and "Zoom al tipo de carga" in pagina
           and f"Ene-{final} {anio} vs Ene-{final} {previo}" in pagina
           and f'fmtTon(k.toneladas_{anio})' in pagina
           and '<option value="__all__">Todos los corredores</option>' in pagina,
           "El Zoom y las tarjetas tienen ediciones distintas")
    # Estos selectores se generan en el navegador, fuera del árbol de anclas estáticas.
    for campo, label in (("paretoBlock", "Bloque"), ("paretoCorr", "Corredor"), ("paretoMetric", "Métrica")):
        exigir(pagina.count(f'<label>{label}</label><select id="{campo}">') == 1,
               f"Cambió el control {campo} del Zoom")
    for m in METRICAS:
        exigir(f'<option value="{m}">{m.title()}</option>' in pagina
               and f'current:"{m}_{anio}"' in pagina, "Cambió la métrica del Zoom")

    # La serie mensual sirve exclusivamente para conciliar. No se ofrece al público
    # como resultado mensual porque la página no dibuja esos valores.
    serie, bloques, filas = {}, {}, {}
    for r in app["monthly"]:
        guardar(serie, (r["tipo_flujo_bogota"], mes(r["mes"])), r)
    periodos = {p for y in (previo, anio) for p in meses(y + "01", y + corte[4:])}
    exigir(set(serie) == {(b, p) for b in BLOQUES for p in periodos},
           "Meses o sentidos incompatibles en Accesos")
    for r in app["blocks"]:
        guardar(bloques, r["tipo_flujo_bogota"], r)
    exigir(bloques.keys() == BLOQUES.keys(), "Bloques de Accesos incompletos")
    for r in app["merchandise"]:
        b, c = r["tipo_flujo_bogota"], r["corredor"]
        exigir(b in bloques and c != "__all__" and c == texto_corto(c, 90), "Corredor inválido")
        guardar(filas.setdefault(b, {}).setdefault(c, {}), (r["mercancia"], r["naturaleza_carga"]), r)

    kpi, vistas = app["kpis"], {}
    for b, (prefijo, etiqueta) in BLOQUES.items():
        exigir(f'<option value="{b}">{etiqueta}</option>' in pagina, "Cambió un bloque del Zoom")
        controles = {}
        for r in app[prefijo + "Corridors"]:
            guardar(controles, r["corredor"], r)
        exigir(controles.keys() == filas[b].keys(), "Corredores del Zoom incompletos")
        for y in (previo, anio):
            for m in METRICAS:
                campo = f"{m}_{y}"
                total = validar_numero(bloques[b][campo], entero=m == "viajes")
                cuadrar(math.fsum(validar_numero(serie[b, p][m], entero=m == "viajes")
                                   for p in periodos if p.startswith(y)), total, m)
                for c, filas_c in filas[b].items():
                    cuadrar(math.fsum(validar_numero(r[campo], entero=m == "viajes") for r in filas_c.values()),
                            validar_numero(controles[c][campo], entero=m == "viajes"), m)
                cuadrar(math.fsum(r[campo] for r in controles.values()), total, m)
        cuadrar(validar_numero(kpi[f"{prefijo}_ton_{anio}"]), bloques[b][f"toneladas_{anio}"], "toneladas")
        corredores = {"__all__": zoom((r for r in app["merchandise"] if r["tipo_flujo_bogota"] == b),
                                      anio, bloques[b])}
        for c in sorted(controles):
            corredores[c] = zoom(filas[b][c].values(), anio, controles[c])
        vistas[b] = {"label": etiqueta, "corridors": corredores}
    for m in METRICAS:
        campo = f"{m}_{anio}"
        cuadrar(math.fsum(r[campo] for r in bloques.values()), validar_numero(kpi[campo], entero=m == "viajes"), m)
    return {"cut": corte, "trips": int(kpi[f"viajes_{anio}"]),
            "millions": math.floor(kpi[f"toneladas_{anio}"] / 100_000 + 0.5) / 10, "blocks": vistas}


def perfil(pagina, actualizado):
    """Primeras variantes visibles por departamento. La identidad es el ID SICE."""
    app = datos_html(pagina, "APP")
    corte = fecha(app["cutDate"])
    generado = fecha(app["generatedAt"].split(" ")[0])
    exigir(corte <= generado <= actualizado and f"con corte del {corte}." in pagina,
           "Fecha del perfil SICETAC incompatible")
    exigir('for="depSelect">Departamento origen' in pagina
           and 'for="routeTypeSelect">Rutas extremas' in pagina
           and '<option value="topLargas">Más largas</option>' in pagina
           and "topLargas:'km_total'" in pagina, "Cambió la vista de distancias SICETAC")
    departamentos, ids = {}, set()
    for r in app["departamentos"]:
        dep = texto_corto(r["dep_origen"], 80)
        exigir(dep == r["dep_origen"] and dep.isupper(), "Departamento inválido")
        guardar(departamentos, dep, validar_numero(r["rutas"], entero=True, positivo=True))
    grupos = {"all": [], **{dep: [] for dep in departamentos}}
    for r in app["rutas"]:
        ident, dep = r["id_sice"], r["dep_origen"]
        exigir(re.fullmatch(r"\d{1,10}", ident) and ident not in ids and dep in departamentos,
               "Identificador u origen de ruta SICETAC inválido")
        ids.add(ident)
        fila = [ident, texto_corto(r["nombre"], 180), validar_numero(r["km_total"], positivo=True)]
        grupos[dep].append(fila)
        grupos["all"].append(fila)
    exigir(len(departamentos) == app["summary"]["departamentos"] and departamentos, "Faltan departamentos")
    departamentos["all"] = validar_numero(app["summary"]["rutas"], entero=True, positivo=True)
    origenes = {}
    for dep, lista in grupos.items():
        exigir(len(lista) == departamentos[dep], "Recuento de rutas SICETAC incompatible")
        origenes[dep] = {"count": len(lista), "longest": sorted(lista, key=lambda x: -x[2])[:3]}
    return {"cut": corte, "origins": origenes}

def codigo(valor):
    valor = str(valor)
    exigir(re.fullmatch(r"\d{7,8}", valor), "Código territorial inválido")
    return valor.zfill(8)


def municipios(datos):
    registros = datos["municipalCounts"]
    exigir(registros["fields"] == ["municipalityIndex", "cargue", "descargue"],
           "Cambió la estructura de los flujos municipales")
    pueblos, por_codigo = [], {}
    for lugar in registros["municipalities"]:
        cod = codigo(lugar["code"])
        guardar(por_codigo, cod, len(pueblos))
        pueblos.append([cod, lugar["name"], lugar["department"]])
    seleccion = [r for r in datos["configurations"] if r["code"] == "3S3"]
    exigir(len(seleccion) == 1, "No se identifica la configuración 3S3")
    config = seleccion[0]
    celdas = registros["byConfiguration"]["3S3"]
    exigir(sorted(celdas) == config["monthsAvailable"] and min(celdas) == config["firstMonth"]
           and max(celdas) == config["lastMonth"] == datos["latestByConfiguration"]["3S3"]
           and mes(datos["source"]["periodStart"]) <= min(celdas)
           and max(celdas) <= mes(datos["source"]["periodEnd"]), "Cobertura municipal incoherente")
    cargas = {}
    for p, plana in sorted(celdas.items()):
        exigir(plana and len(plana) % 3 == 0, f"Serie municipal incompleta en {p}")
        filas = {}
        for i in range(0, len(plana), 3):
            indice, origen, destino = plana[i:i + 3]
            exigir(type(indice) is int and 0 <= indice < len(pueblos), "Índice municipal inválido")
            guardar(filas, indice, [validar_numero(origen, entero=True), validar_numero(destino, entero=True)])
        exigir(sum(c for c, _ in filas.values()) == sum(d for _, d in filas.values()),
               f"Los manifiestos 3S3 de origen y destino no cuadran en {p}")
        cargas[mes(p)] = filas
    for r in datos["rows"]:
        if r["configuration"] == "3S3" and r["level"] == "municipio":
            idx = por_codigo[codigo(r["code"])]
            exigir(cargas[r["month"]][idx] == [r["cargue"], r["descargue"]],
                   "La tabla municipal no coincide con el mapa de flujos")
    return pueblos, set(por_codigo), cargas


def corredor(a, b, codigos):
    a, b = codigo(a), codigo(b)
    exigir(a in codigos and b in codigos, "Trayecto sin correspondencia municipal")
    return a + "-" + b


def comparativo(corte):
    actual = int(corte[:4])
    fin = int(corte[-2:])
    ventana = "enero" + ("-" + MESES[fin - 1] if fin > 1 else "")
    return str(actual - 1), str(actual), ventana


def ranking(pagina, corte, codigos):
    previo, actual, ventana = comparativo(corte)
    periodos = re.findall(r"\b(enero(?:[-–][a-z]+)? 20\d{2} vs 20\d{2})\b", pagina.lower())
    exigir({p.replace("–", "-") for p in periodos} == {f"{ventana} {previo} vs {actual}"},
           "El Top 50 y el corte RNDC tienen períodos distintos")
    resultado = {}
    anterior = math.inf
    for r in sorted(datos_html(pagina, "ROUTES"), key=lambda x: x["rank"]):
        clave = corredor(*r["route"].split("-"), codigos)
        fila = [validar_numero(r["rank"], entero=True)]
        for y in (previo, actual):
            fila.extend([validar_numero(r[f"viajes_{y}"], entero=True),
                         round(validar_numero(r[f"toneladas_{y}"]), 3)])
        total = fila[1] + fila[3]
        exigir(anterior >= total and fila[0] == len(resultado) + 1, "Ranking incoherente en el Top 50")
        guardar(resultado, clave, fila)
        anterior = total
    exigir(len(resultado) == 50, "Faltan corredores del Top 50")
    return resultado


def puertos(app, corte, codigos, top):
    previo, actual, ventana = comparativo(corte)
    resumen = app["summary"]
    exigir(resumen["corte"].lower().replace("–", "-") == f"{ventana} {actual} vs {ventana} {previo}"
           and resumen["comparison_months"] == list(range(1, int(corte[4:]) + 1)),
           "La ventana de puertos difiere del corte RNDC")
    exigir(len(app["top"]) == resumen["corredores"] > 0, "Muestra portuaria incompleta")
    por_sentido, mensual, salida = {}, {}, {}
    for r in app["directions"]:
        a, b = r["capital_code"], r["puerto_code"]
        exigir(r["sentido"] in ("capital_puerto", "puerto_capital"), "Sentido de corredor desconocido")
        if r["sentido"] == "puerto_capital":
            a, b = b, a
        clave = corredor(a, b, codigos)
        guardar(por_sentido, (clave, str(r["periodo"])),
                [validar_numero(r["viajes"], entero=True), round(validar_numero(r["toneladas"]), 3),
                 float(validar_numero(r["valores"], entero=True))])
    for r in app["mensual"]:
        clave = corredor(r["capital_code"], r["puerto_code"], codigos)
        guardar(mensual.setdefault(clave, {}), mes(r["mes"]), r)
    for r in app["top"]:
        a, b = r["capital_code"], r["puerto_code"]
        ida = corredor(a, b, codigos)
        vuelta = corredor(b, a, codigos)
        for clave in (ida, vuelta):
            valores = por_sentido[clave, previo] + por_sentido[clave, actual]
            if clave in top:
                exigir(top[clave][1] >= valores[0] and top[clave][3] >= valores[3],
                       f"Los viajes pagados superan al total en {clave}")
            guardar(salida, clave, valores)
        for j, y in enumerate((previo, actual)):
            periodo_meses = meses(y + "01", y + corte[4:])
            for i, campo in enumerate(("viajes", "toneladas", "valores")):
                suma = salida[ida][3*j + i] + salida[vuelta][3*j + i]
                serie = sum(mensual[ida][p][campo] for p in periodo_meses)
                total = r[f"{campo}_{y}"]
                exigir(abs(suma - total) < 0.001 and abs(serie - total) < 0.001,
                       f"Totales por sentido incoherentes en {ida}, {y}, {campo}")
    return salida


def simulador(datos, codigos):
    tipos = {"general_estacas_cargado": "estacas", "general_furgon_cargado": "furgon",
             "carga_refrigerada_furgon_refrigerado_cargado": "refrigerado"}
    diesel = {}
    for r in datos["cities"]:
        par = corredor(r["origen_dane_8"], r["destino_dane_8"], codigos)
        vehiculo = r["vehiculo"]
        exigir(vehiculo in datos["configs"] and re.fullmatch(r"[A-Z0-9]+", vehiculo),
               "Configuración desconocida en la simulación")
        clave = "-".join((par, vehiculo, tipos[r["categoria"]]))
        via = str(r["rutasid"])
        exigir(re.fullmatch(r"\d+", via), "Identificador de vía inválido")
        base = validar_numero(r["base_h8"], positivo=True)
        delta = validar_numero(r["delta1000_h8"], positivo=True)
        exigir(abs(base - r["movilizacion_cop"] - 8 * r["hora_cop"]) < 0.01
               and abs(8 * delta - r["delta8000_h8"]) < 0.001
               and abs(base + 8 * delta - r["sim8000_h8"]) < 0.001,
               f"No se reconcilia el escenario de ocho horas en la vía {via}")
        guardar(diesel.setdefault(clave, {}), via, [base, delta, validar_numero(r["distancia_km"], positivo=True)])
    exigir(diesel, "Simulador vacío")
    return diesel


def verificar_edicion(ficha, corte, pagina):
    """Coteja el corte estadístico contra la ficha cuando esta lo declara."""
    limite = mes_fecha(corte) if "-" in corte else mes(corte)
    exigir(limite <= mes_fecha(ficha["updated"]), "Corte posterior a la ficha del reporte")
    declarado = re.search(r"\bcorte estadístico (20\d{4}|[a-z]+ de 20\d\d)\b",
                          ficha["description"].lower())
    if declarado:
        valor = declarado[1]
        if not valor.isdigit():
            nombre, anio = valor.split(" de ")
            valor = anio + f"{MESES.index(nombre) + 1:02}"
        exigir(mes(valor) == limite, "El corte del catálogo y el de la vista no coinciden")
    ficha["dataCut"] = corte
    ficha["sha256"] = hashlib.sha256(pagina.encode()).hexdigest()


def extraer(raiz, hoy):
    informes, paginas, muestras = catalogo(raiz, hoy)
    score = "reportes/" + informes["score"]["id"] + "/"
    # Evitar que los dos Scorecards completos coincidan en memoria.
    serie = series_scorecard(leer(raiz, score + "scorecard_data.json", 100_000_000))
    ficha = datos_html(paginas.pop("sice"), "scorecard-data", etiqueta=True)
    corte, actividad = nacional(leer(raiz, score + "report.md"), ficha["rndc"], serie)
    base, sice = indice_nacional(ficha["sice"])
    del ficha
    app_capitales = datos_html(paginas["cap"], "APP")
    capital = capitales(app_capitales, base)
    # El selector Base tiene series distintas. Nunca se rebasa el índice a mano.
    bases = {}
    for etiqueta in sorted({r["base"] for r in app_capitales["series"]}):
        patron = re.fullmatch(r"([A-Za-z]{3})-(\d\d)=100", etiqueta)
        if not patron or f"<option>{etiqueta}</option>" not in paginas["cap"]:
            continue
        p = periodo(patron[1] + " 20" + patron[2])
        if p != base:
            try:
                bases[p] = capitales(app_capitales, p)
            except (ValueError, KeyError, TypeError):
                print(f"::warning::Base alternativa {p} no verificada")
    acpm = combustible(datos_html(paginas["acpm"], "APP"))
    flujos = accesos(paginas["access"])
    rutas = perfil(paginas[PERFIL], informes[PERFIL]["updated"])
    for clave, hasta in (("access", flujos["cut"]), ("top", corte), (PERFIL, rutas["cut"])):
        verificar_edicion(informes[clave], hasta, paginas[clave])
    mapa = JSON.decode(leer(raiz, "reportes/" + informes["balance"]["id"] + "/data.json"))
    exigir(mapa == datos_html(paginas["balance"], "DATA"), "El mapa y el JSON municipal no coinciden")
    pueblos, codigos, cargas = municipios(mapa)
    top = ranking(paginas["top"], corte, codigos)
    app_puertos = datos_html(paginas["ports"], "APP")
    puertos_od = puertos(app_puertos, corte, codigos, top)
    # puertos() ya cotejó el acumulado de la tabla con meses e ida y regreso.
    totales = {r["capital_code"] + "-" + r["puerto_code"]:
               [validar_numero(r["toneladas_" + y]) for y in [str(int(corte[:4])-1), corte[:4]]]
               for r in app_puertos["top"]}
    escenario = datos_html(paginas["diesel"], "reportData", etiqueta=True)
    diesel = simulador(escenario, codigos)
    cortes = [corte, max(sice), max(acpm), flujos["cut"], mes_fecha(rutas["cut"]), max(cargas), mes_fecha(escenario["cut"]),
              max(max(serie) for serie in capital.values())]
    exigir(max(cortes) <= mes_fecha(hoy), "Un corte excede la fecha de generación")
    return metadatos.completar({
        "schema": 2, "built": hoy, "cut": corte, "base": base,
        "fuelDate": fecha(escenario["cut"]), "fuelBase": validar_numero(escenario["price"], positivo=True),
        "reports": informes, "activity": actividad, "sice": sice, "acpm": acpm, "cap": capital,
        "access": flujos, "profile": rutas, "top": top, "ports": puertos_od, "diesel": diesel,
        "towns": pueblos, "loads": cargas, "capBases": bases, "portTons": totales,
    }, muestras)


def escribir(destino, datos):
    contenido = json.dumps(datos, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode()
    destino.parent.mkdir(parents=True, exist_ok=True)
    temporal = tempfile.NamedTemporaryFile(dir=destino.parent, delete=False)
    try:
        with temporal:
            temporal.write(contenido)
        os.replace(temporal.name, destino)
    finally:
        Path(temporal.name).unlink(missing_ok=True)
    return hashlib.sha256(contenido).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True, help="Raíz del checkout del sitio")
    parser.add_argument("--out", type=Path, required=True, help="Archivo JSON de salida")
    parser.add_argument("--fecha", default=datetime.now(FECHA_LOCAL).date().isoformat(),
                        help="Fecha de generación AAAA-MM-DD. Por defecto se usa el día en Bogotá")
    args = parser.parse_args()
    try:
        exigir(args.out.suffix == ".json", "La salida debe ser un archivo JSON")
        raiz = args.root.resolve(strict=True)
        destino = args.out.resolve()
        exigir(not args.out.is_symlink() and destino != CONFIG.resolve() and
               not destino.is_relative_to(raiz / "_data"), "Destino reservado para archivos de entrada")
        for nombre in ("scorecard-datos-transporte/scorecard_data.json", "indice-cargue-descargue-rndc/data.json"):
            exigir(destino != raiz / "reportes" / nombre, "El destino no puede ser una fuente de datos")
        datos = extraer(raiz, fecha(args.fecha))
        huella = escribir(args.out, datos)
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError,
            ArithmeticError, subprocess.SubprocessError) as error:
        parser.exit(1, f"No se generó el extracto de Bruno. {error}\n")
    print(json.dumps({
        "sha256": huella, "fecha": datos["built"], "informes": len(datos["reports"]),
        "informes_con_cifras": len(CLAVES), "rndc": datos["cut"], "indice": max(datos["sice"]),
        "informes_con_muestra": sum("tableDigest" in r for r in datos["reports"].values()),
        "base_indice": datos["base"], "acpm": max(datos["acpm"]), "cargue_3S3": max(datos["loads"]),
        "capitales": max(max(s) for s in datos["cap"].values()), "accesos": datos["access"]["cut"],
        "perfil_sicetac": datos["profile"]["cut"],
        "escenario_diesel": datos["fuelDate"],
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
