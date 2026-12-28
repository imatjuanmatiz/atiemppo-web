"""Índice de lectura del mismo checkout que los agregados. Nunca habilita cálculos."""
import hashlib
import re
import unicodedata
from collections import defaultdict
from datetime import date

from metadatos import MESES, huella

BASE = "https://atiemppo.com/reportes/"
PRESUPUESTO = "presupuesto-transporte-2027"
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
ERRORES = (KeyError, TypeError, ValueError, IndexError, OSError, AttributeError)


def verificar(ok):
    if not ok:
        raise ValueError("La fuente no permite confirmar la ficha")


def plano(texto):
    """Solo texto editorial acotado. El navegador construye los enlaces desde el catálogo."""
    verificar(isinstance(texto, str))
    limpio = " ".join(texto.replace("**", "").replace("`", "").split())
    verificar(0 < len(limpio) <= 1200 and not re.search(r"[<>@]|://|www\.|/(?:Users|private|home)/", limpio))
    return limpio


def clave(s):
    return " ".join(re.findall(r"[a-z0-9]+", unicodedata.normalize("NFD", s.lower())))


def unico(valores):
    valor, = valores
    return valor


def seccion(texto, titulo):
    return unico(re.findall(r"(?ms)^## " + re.escape(titulo) + r"\s*?\n(.*?)(?=^## |\Z)", texto))


def bloqueado(indice, motivo, slug=None):
    # Ningún mensaje incorpora títulos, contenido del documento ni rutas de la máquina.
    problema = {"reason": motivo}
    if slug:
        problema["id"] = slug
    if problema not in indice["issues"]:
        indice["issues"].append(problema)


def entradas_validas(catalogo, fuentes, indice, hoy):
    """Un alta opcional incompleta no retira los informes ya comprobados."""
    grupos = defaultdict(list)
    for entrada in catalogo:
        url = entrada.get("url") if isinstance(entrada, dict) else None
        ruta = re.fullmatch(r"/reportes/([a-z0-9-]+)/", str(url))
        if not ruta or not SLUG.fullmatch(ruta[1]):
            bloqueado(indice, "ruta_fuera_del_catalogo")
            continue
        grupos[ruta[1]].append(entrada)
    entradas = []
    for slug, filas in grupos.items():
        try:
            entrada = unico(filas)
            actualizada = date.fromisoformat(str(entrada["updated_at"]))
            verificar(actualizada.isoformat() <= hoy)
            verificar(date.fromisoformat(str(entrada.get("published_at", actualizada))) <= actualizada)
            if slug not in fuentes:
                plano(entrada["title"])
                plano(entrada["description"])
                verificar(slug not in {f["clave"] for f in fuentes.values()})
            entradas.append(entrada)
        except ERRORES:
            if slug in fuentes:
                raise ValueError(f"No se puede identificar la edición de {slug}") from None
            bloqueado(indice, "alta_ambigua_o_incompleta", slug)
    return entradas


def terminos(indice, md, pagina, json):
    # Las dos representaciones públicas deben coincidir, incluso si cambió solo una.
    tablas = defaultdict(list)
    for fila in seccion(md, "Diccionario").splitlines():
        if not fila.startswith("|") or fila.startswith(("| Término |", "| ---")):
            continue
        try:
            nombre, texto = fila.strip().strip("|").split("|")
            # Los enlaces de referencia al final no forman parte de la definición JSON-LD.
            texto = re.sub(r"\s+\[[^\]]+\]\(https://[^)]+\)\.?\s*$", "", texto)
            tablas[clave(plano(nombre))].append((plano(nombre), plano(texto)))
        except ERRORES:
            bloqueado(indice, "fila_incompleta")
    esquema = defaultdict(list)
    scripts = re.findall(r'<script\s+type="application/ld\+json">(.*?)</script>', pagina, re.S)
    conjunto = unico(obj for obj in map(json.decode, scripts)
                     if isinstance(obj, dict) and obj.get("@type") == "DefinedTermSet")
    verificar(conjunto["url"] == BASE + "definiciones/")
    for item in conjunto["hasDefinedTerm"]:
        try:
            verificar(item["@type"] == "DefinedTerm" and item["inDefinedTermSet"] == conjunto["url"])
            nombre = plano(item["name"])
            esquema[clave(nombre)].append((nombre, plano(item["description"])))
        except ERRORES:
            bloqueado(indice, "termino_estructurado_incompleto")
    verificar(tablas)
    for k in sorted(tablas.keys() | esquema.keys()):
        if not k or len(tablas[k]) != 1 or tablas[k] != esquema[k]:
            bloqueado(indice, "termino_ausente_duplicado_o_distinto", k[:80] or None)
            continue
        nombre, texto = tablas[k][0]
        termino = {"name": nombre, "text": texto}
        termino["proof"] = huella([indice["files"], termino])
        indice["terms"].append(termino)


def abrir(raiz, leer, json):
    indice = {"version": 1, "files": {}, "terms": [], "cards": {}, "issues": []}
    fichas = {}
    try:
        md = leer(raiz, "reportes/definiciones/report.md", 1_000_000)
        html = leer(raiz, "reportes/definiciones/index.html", 1_000_000)
        verificar(html.count("include_relative report.md") == 1 and "markdownify" in html)
        for archivo in ("report.md", "index.html"):
            indice["files"][archivo] = hashlib.sha256((raiz / "reportes/definiciones" / archivo).read_bytes()).hexdigest()
    except ERRORES:
        bloqueado(indice, "diccionario_no_disponible")
        return indice, fichas
    try:
        terminos(indice, md, html, json)
    except ERRORES:
        bloqueado(indice, "glosario_no_verificable")
    try:
        cuerpo = seccion(md, "Fichas de los reportes públicos")
    except ERRORES:
        bloqueado(indice, "seccion_de_fichas_ausente")
        return indice, fichas
    vistos = set()
    for bloque in re.split(r"(?m)^### ", cuerpo)[1:]:
        slug, _, contenido = bloque.partition("\n")
        if not SLUG.fullmatch(slug):
            continue
        try:
            verificar(slug not in vistos)
            vistos.add(slug)
            campos = defaultdict(list)
            for campo, valor in re.findall(r"(?m)^\*\*([^*]+)\.\*\* (.+)$", contenido):
                campos[campo].append(valor)
            verificar(BASE + slug + "/" in unico(campos["Consulta"]))
            fichas[slug] = {
                "mode": "dictionary", "question": plano(unico(campos["Pregunta que responde"])),
                "nature": plano(unico(campos["Naturaleza"])), "method": plano(unico(campos["Unidad y grano"])),
            }
        except ERRORES:
            fichas.pop(slug, None)
            bloqueado(indice, "metodo_incompleto_duplicado_o_distinto", slug)
    return indice, fichas


def fecha_larga(iso):
    dia = date.fromisoformat(iso)
    return f"{dia.day} de {MESES[dia.month - 1]} de {dia.year}"


def mes(nombre):
    verificar(re.fullmatch(r"20\d{2}(?:0[1-9]|1[0-2])", nombre))
    return f"{MESES[int(nombre[4:]) - 1]} de {nombre[:4]}"


def presupuestal(meta, texto, pagina):
    base, inicio, fin = meta["data_cut"], meta["rndc_start"], meta["rndc_cut"]
    verificar(meta["forecast_year"] == 2027 and inicio <= fin <= base.replace("-", "")[:6])
    verificar(pagina.count('id="metodo"') == 1 and "Actualizado el " + fecha_larga(meta["updated_at"]) in texto)
    alcance = seccion(texto, "Alcance y fuentes")
    verificar("SICE-TAC de Mintransporte del " + fecha_larga(base) in alcance)
    ranking = unico(s for s in alcance.splitlines() if s.startswith("El ranking utiliza "))
    desde = mes(inicio).split(" de ")[0] if inicio[:4] == fin[:4] else mes(inicio)
    verificar(f"RNDC de {desde} a {mes(fin)}." in ranking)
    hora = unico(s for s in texto.splitlines() if s.startswith("La hora de 2027 "))
    return {"method": plano(hora + " " + ranking), "nature": plano(meta["alcance"]),
            "period": f"Proyección 2027 · SICE-TAC {base.replace('-', '')} · RNDC {inicio}–{fin}",
            "anchor": "metodo", "mode": "report"}


def combustible(texto, pagina, corte, escenario):
    verificar(pagina.count('id="metodo"') == 1 and "- Corte SICE-TAC del " + fecha_larga(corte) + "." in texto)
    seccion_diesel = seccion(texto, "Universo y cálculo")
    metodos = [unico(s for s in seccion_diesel.splitlines() if s.startswith(prefijo))
               for prefijo in ("Se modelan ", "El indicador regional es ")]
    # La exposición se pondera con un período RNDC distinto del corte SICE-TAC.
    fechas = [date.fromisoformat(r["fecha_mes"]) for r in escenario["rndc"]["meses"]]
    ordinales = [f.year * 12 + f.month for f in fechas]
    verificar(fechas and fechas[-1] <= date.fromisoformat(corte) and
              ordinales == list(range(ordinales[0], ordinales[-1] + 1)))
    inicio, fin = [f.strftime("%Y%m") for f in (fechas[0], fechas[-1])]
    desde = mes(inicio).split(" de ")[0] if inicio[:4] == fin[:4] else mes(inicio)
    verificar(f"viajes pagados RNDC de {desde} a {mes(fin)}" in texto)
    return {"method": plano(" ".join(metodos)), "nature": "Escenario de diésel por galón y viaje de ida.",
            "weightPeriod": f"RNDC {inicio}–{fin}",
            "anchor": "metodo", "mode": "report"}


def nuevas_fuentes(raiz, ficha, entrada, leer, json):
    """Alta por catálogo. El contrato opcional de metadatos sigue el de Presupuesto."""
    slug, archivos = ficha["id"], ficha["files"]
    carpeta = raiz / "reportes" / slug

    def archivo(nombre, limite=1_000_000):
        texto = leer(raiz, f"reportes/{slug}/{nombre}", limite)
        archivos[nombre] = hashlib.sha256((carpeta / nombre).read_bytes()).hexdigest()
        return texto

    pagina = archivo("index.html", 32_000_000)
    hay_meta = (carpeta / "metadatos.json").is_file()
    hay_texto = (carpeta / "report.md").is_file()
    if slug == PRESUPUESTO:
        verificar(hay_meta and hay_texto)
    if hay_meta:
        meta = json.decode(archivo("metadatos.json"))
        verificar(meta["slug"] == slug and meta["updated_at"] == ficha["updated"] and
                  meta.get("status", "publicado") == "publicado")
        verificar(meta["sha256"]["index.html"] == archivos["index.html"] and
                  meta.get("artifact_sha256", archivos["index.html"]) == archivos["index.html"])
        corte = meta["data_cut"]
        verificar(date.fromisoformat(corte).isoformat() == corte <= ficha["updated"])
        declarado = re.search(r"\bcorte estadístico (20\d{4}|[a-z]+ de 20\d\d)\b", ficha["description"].lower())
        if declarado:
            periodo = corte.replace("-", "")[:6]
            verificar(declarado[1] in (periodo, mes(periodo)))
        ficha.update(period=corte.replace("-", ""), unit=plano(meta["unidad"]), source=plano(meta["fuente"]))
    if not hay_texto:
        return
    verificar(entrada.get("text_url", BASE + slug + "/report.md") == BASE + slug + "/report.md")
    texto = archivo("report.md")
    if hay_meta:
        verificar(meta["sha256"]["report.md"] == archivos["report.md"])
    if slug == PRESUPUESTO:
        ficha.update(presupuestal(meta, texto, pagina))
    elif ficha["mode"] == "catalog" and "## Metodología" in texto and hay_meta:
        # Un solo párrafo explícito. Nunca leer tablas, scripts, descargas o campos arbitrarios.
        metodo = unico(p for p in seccion(texto, "Metodología").split("\n\n") if p.strip())
        verificar("|" not in metodo and not metodo.lstrip().startswith("#"))
        ficha.update(method=plano(metodo), nature=plano(meta["alcance"]), mode="report")


def scorecard(ficha, texto, datos, html, indice):
    # Se usa el mismo selector poblado por el tablero, no un catálogo externo de vehículos.
    try:
        verificar(html.count('id="config"') == 1 and "DATA.filters.configuraciones" in html)
        opciones = defaultdict(list)
        for r in datos["filters"]["configuraciones"]:
            if re.fullmatch(r"[0-9A-Z]{1,12}", r["value"]):
                opciones[r["value"]].append(plano(r["label"]))
        # Una lista de pares evita que JavaScript reordene las claves numéricas 2, 3 y 4.
        ficha["vehicles"] = [[k, unico(v)] for k, v in opciones.items() if len(v) == 1]
        if len(opciones) != len(ficha["vehicles"]):
            bloqueado(indice, "configuracion_ambigua", ficha["id"])
    except ERRORES:
        bloqueado(indice, "configuracion_no_verificable", ficha["id"])
    try:
        ficha["movement"] = plano(unico(s for s in texto.splitlines()
                                        if s.startswith("La lectura principal usa únicamente movimientos ")
                                        and "municipio de origen" in s and "municipio de destino" in s))
    except ERRORES:
        bloqueado(indice, "alcance_intermunicipal_no_verificable", ficha["id"])


def completar(datos, raiz, entradas, indice, fichas, serie, paginas, leer, json, *, escenario=None):
    existentes = {informe["id"]: (k, informe) for k, informe in datos["reports"].items()}
    for entrada in entradas:
        slug = entrada["url"].split("/")[2]  # validado en catalogo()
        k, informe = existentes.get(slug, (slug, {}))
        meta = informe.get("metadata", {})
        ficha = {"id": slug, "key": k, "updated": str(entrada.get("updated_at", "")),
                 "mode": "catalog", "files": dict(meta.get("files", {})), "edition": meta.get("proof"),
                 "period": meta.get("period"), "source": meta.get("source"), "unit": meta.get("unit")}
        try:
            verificar(SLUG.fullmatch(slug) and ficha["updated"] <= datos["built"])
            ficha.update(name=plano(entrada["title"]), description=plano(entrada["description"]))
            if slug in fichas:
                ficha.update(fichas[slug])
            if not informe:
                nuevas_fuentes(raiz, ficha, entrada, leer, json)
            elif k == "diesel" and slug not in fichas:
                texto = leer(raiz, f"reportes/{slug}/report.md", 1_000_000)
                ficha["files"]["report.md"] = hashlib.sha256((raiz / "reportes" / slug / "report.md").read_bytes()).hexdigest()
                ficha.update(combustible(texto, paginas[k], datos["fuelDate"], escenario))
            elif k == "score":
                scorecard(ficha, leer(raiz, f"reportes/{slug}/report.md"), serie, paginas[k], indice)
            if ficha["mode"] == "catalog":
                bloqueado(indice, "sin_metodo", slug)
            if not ficha["period"]:
                bloqueado(indice, "sin_corte_verificado", slug)
        except ERRORES:
            # Evitar que un documento incompleto llegue al navegador, incluso parcialmente.
            ficha = {campo: ficha[campo] for campo in ("id", "key", "updated", "edition", "files")}
            ficha["mode"] = "review"
            bloqueado(indice, "ficha_en_revision", slug)
        origen = indice["files"] if ficha["mode"] == "dictionary" else {}
        ficha["proof"] = huella([origen, ficha])
        indice["cards"][slug] = ficha
    for slug in sorted(fichas.keys() - indice["cards"].keys()):
        bloqueado(indice, "metodo_fuera_del_catalogo", slug)
    for aviso in indice["issues"]:
        print("::warning::Bruno", aviso["reason"], aviso.get("id", ""))
    datos["knowledge"] = indice
    return datos
