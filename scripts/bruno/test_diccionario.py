"""Altas, renovación e incoherencias aisladas, con publicaciones ficticias."""
import contextlib
import hashlib
import io
import json
from pathlib import Path
import tempfile
import unittest

import extraer as e
import diccionario as dc


class Diccionario(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.raiz = Path(tmp.name).resolve()
        self.dic = self.raiz / "reportes/definiciones"
        self.dic.mkdir(parents=True)
        self.slug = "reporte-nuevo"
        self.ruta = self.raiz / "reportes" / self.slug
        self.ruta.mkdir()
        self.web = self.ruta / "index.html"
        self.web.write_text('<h1 id="detalle">Prueba</h1>', encoding="utf-8")
        self.entrada = {"title": "Reporte nuevo", "description": "Serie de ejemplo.",
                        "url": f"/reportes/{self.slug}/", "published_at": "2026-02-01",
                        "updated_at": "2026-03-05"}
        self.ficha = """### reporte-nuevo

**Pregunta que responde.** Cuántos viajes se registran.
**Naturaleza.** Observado.
**Unidad y grano.** Viajes por municipio.
**Consulta.** [Tablero](https://atiemppo.com/reportes/reporte-nuevo/).
"""
        self.fuente()

    def fuente(self, extra="", fichas="", segundo="Valor unitario."):
        origen = dc.BASE + "definiciones/"
        terminos = [{"@type": "DefinedTerm", "inDefinedTermSet": origen, "name": t, "description": desc}
                    for t, desc in [("Cantidad", "Conteo."), ("Valor", segundo)]]
        esquema = {"@type": "DefinedTermSet", "url": origen, "hasDefinedTerm": terminos}
        html = ('<script type="application/ld+json">' + json.dumps(esquema) +
                '</script>\n{% include_relative report.md %}\n{{ definiciones_md | markdownify }}')
        md = ("## Diccionario\n\n| Término | Definición |\n| --- | --- |\n| Cantidad | Conteo. |\n"
              "| Valor | Valor unitario. |\n" + extra + "\n## Fichas de los reportes públicos\n\n"
              + fichas + "\n## Ediciones históricas\n\n" + self.ficha)
        (self.dic / "index.html").write_text(html, encoding="utf-8")
        (self.dic / "report.md").write_text(md, encoding="utf-8")

    def generar(self, entradas=None):
        datos = {"built": "2026-05-10", "reports": {}}
        indice, fichas = dc.abrir(self.raiz, e.leer, e.JSON)
        validas = dc.entradas_validas(entradas or [self.entrada], {}, indice, datos["built"])
        with contextlib.redirect_stdout(io.StringIO()):
            dc.completar(datos, self.raiz, validas, indice, fichas, {}, {}, e.leer, e.JSON)
        self.assertFalse(datos["reports"])
        self.assertNotIn(str(self.raiz), json.dumps(datos))
        return datos["knowledge"]

    def publicar(self, corte="2026-02-28", metodo="Se cuentan los viajes por destino."):
        texto = self.ruta / "report.md"
        texto.write_text("# Reporte\n## Metodología\n\n" + metodo +
                         "\n\n## Ejemplos\n\n| 42.525 | 4 |\n", encoding="utf-8")
        huellas = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in (self.web, texto)}
        meta = {"slug": self.slug, "updated_at": self.entrada["updated_at"], "data_cut": corte,
                "sha256": huellas, "unidad": "Viajes", "fuente": "Catálogo público", "alcance": "Agregado.",
                "descarga": {"requiere": "campo excluido del índice"}}
        (self.ruta / "metadatos.json").write_text(json.dumps(meta), encoding="utf-8")

    def test_alta_editorial_sin_metodo_ni_corte_no_inventa_uno(self):
        d = self.generar()
        c = d["cards"][self.slug]
        self.assertEqual(c["mode"], "catalog")
        self.assertIsNone(c["period"])
        self.assertNotIn("method", c)
        self.assertEqual({x["reason"] for x in d["issues"]}, {"sin_corte_verificado", "sin_metodo"})

    def test_alta_con_ficha_sin_extractor_no_hereda_cifras(self):
        self.fuente(fichas=self.ficha)
        c = self.generar()["cards"][self.slug]
        self.assertEqual(c["mode"], "dictionary")
        self.assertEqual(c["method"], "Viajes por municipio.")
        self.assertIsNone(c["edition"])
        self.assertIsNone(c["period"])

    def test_renovacion_y_recuperacion_sin_cambiar_codigo(self):
        self.publicar()
        d = self.generar()
        c = d["cards"][self.slug]
        self.assertFalse(d["issues"])
        self.assertEqual(c["period"], "20260228")
        self.assertEqual(c["method"], "Se cuentan los viajes por destino.")
        for fuera in ("42.525", "campo excluido"):
            self.assertNotIn(fuera, json.dumps(c))
        self.entrada["updated_at"] = "2026-04-06"
        self.assertEqual(self.generar()["cards"][self.slug]["mode"], "review")
        self.publicar("2026-03-31", "Se agrupa por origen.")
        nueva = self.generar()["cards"][self.slug]
        self.assertEqual(nueva["period"], "20260331")
        self.assertNotEqual(c["proof"], nueva["proof"])
        self.assertEqual(nueva["method"], "Se agrupa por origen.")
        self.web.write_text("Otra edición", encoding="utf-8")
        self.assertEqual(self.generar()["cards"][self.slug]["mode"], "review")
        self.publicar("2026-03-31")
        self.assertEqual(self.generar()["cards"][self.slug]["mode"], "report")

    def test_texto_y_corte_ajeno_a_la_ficha_se_aislan(self):
        for fecha in ("2026-12-01", "2026-02-30", ""):
            self.publicar(fecha)
            self.assertEqual(self.generar()["cards"][self.slug]["mode"], "review")
        self.publicar()
        self.entrada["description"] = "Con corte estadístico enero de 2026."
        self.assertEqual(self.generar()["cards"][self.slug]["mode"], "review")
        self.entrada["description"] = "Con corte estadístico 202602."
        (self.ruta / "report.md").write_text("Edición sin verificar", encoding="utf-8")
        self.assertEqual(self.generar()["cards"][self.slug]["mode"], "review")
        self.assertEqual(len(self.generar()["terms"]), 2)

    def test_solo_cae_el_termino_conflictivo(self):
        for cambio in ({"segundo": "Otra definición."}, {"extra": "| Valor | Repetido. |\n"}):
            self.fuente(**cambio, fichas=self.ficha)
            indice = self.generar()
            self.assertEqual([r["name"] for r in indice["terms"]], ["Cantidad"])
            self.assertEqual(indice["cards"][self.slug]["mode"], "dictionary")
            self.assertIn("termino_ausente_duplicado_o_distinto", [x["reason"] for x in indice["issues"]])

    def test_fichas_no_inequivocas_no_usan_ediciones_historicas(self):
        for cuerpo in (self.ficha * 2, self.ficha.replace("Unidad y grano", "Otro campo"),
                       self.ficha.replace("reportes/reporte-nuevo/", "reportes/otro/")):
            self.fuente(fichas=cuerpo)
            indice = self.generar()
            self.assertEqual(indice["cards"][self.slug]["mode"], "catalog")
            self.assertEqual(len(indice["terms"]), 2)

    def test_los_meses_de_ponderacion_no_heredan_la_fecha_de_costos(self):
        documento = """- Corte SICE-TAC del 1 de diciembre de 2026.
El cruce usa viajes pagados RNDC de agosto a octubre de 2026.
## Universo y cálculo

Se modelan variantes.
El indicador regional es un promedio.
"""
        def calcular(meses):
            escenario = {"rndc": {"meses": [{"fecha_mes": f"2026-{m:02d}-01"} for m in meses]}}
            return dc.combustible(documento, '<div id="metodo">', "2026-12-01", escenario)
        self.assertEqual(calcular([8, 9, 10])["weightPeriod"], "RNDC 202608–202610")
        for meses in ([8, 10], [8, 9, 10, 11], [8, 8, 9, 10], []):
            with self.assertRaises(ValueError):
                calcular(meses)

    def test_un_documento_ausente_no_borra_otra_fuente(self):
        self.publicar()
        (self.dic / "report.md").unlink()
        d = self.generar()
        self.assertEqual(d["cards"][self.slug]["mode"], "report")
        self.assertEqual(d["terms"], [])
        self.assertIn("diccionario_no_disponible", [x["reason"] for x in d["issues"]])

    def test_altas_incompletas_o_ambiguas_no_reemplazan_el_catalogo(self):
        malo = dict(self.entrada, url="/reportes/otro/")
        entradas = [self.entrada, malo, malo, dict(malo, url="/reportes/../"),
                    dict(malo, url="/reportes/futuro/", updated_at="2029-01-01")]
        indice = self.generar(entradas)
        self.assertEqual(list(indice["cards"]), [self.slug])
        self.assertEqual(len(indice["issues"]), 5)
