"""Regresiones de cortes y contrato, sin red, credenciales ni fechas del reloj."""
import json
from pathlib import Path
import tempfile
import unittest
from collections import Counter

import extraer as e
import metadatos as m


def ejemplo_matriz(anio):
    fin, base = str(anio) + "01", str(anio - 1) + "12"
    clave = "acumulado_" + str(anio)
    bandas = ["1-50 km", "51-100 km", "101-150 km", "151-300 km", ">300 km"]
    config = ["2L1", "2", "3", "2S2"]
    celdas = [dict(comparison_key=clave, horas_logisticas=h, configuracion=c, rango_km=b,
                   rutas=20, km_promedio=30, aumento_pct_promedio=4.755 if h == 2 else 99)
              for b in bandas for c in config for h in (2, 8)]
    return dict(annualBasePeriod=base, currentPeriod=fin, annualComparisonKey=clave,
                sourceQuality=dict(period=fin, coverage_complete=True), scope="capital_origins",
                comparisons=[dict(key=clave, base_period=base, current_period=fin)],
                configOrder=config, rangeOrder=bandas, matrix=celdas)


class Renovacion(unittest.TestCase):
    def setUp(self):
        self.raiz = Path(__file__).resolve().parents[2]
        self.regla = m.CONTRATO[m.KM]
        self.ids = Counter([*self.regla["controls"], self.regla["anchor"]])
        self.pagina = 'DATA.annualComparisonKey value="pct">Aumento % aumento_pct_promedio'
        self.ficha = dict(id=m.KM, description="Matriz", name="Índice por km", updated="2029-01-03")
        self.ficha["metadata"] = m.metadata(m.KM, self.ficha, self.ids, self.pagina, {"index.html": "a" * 64})

    def leer(self, datos):
        return m.muestra(self.raiz, m.KM, self.pagina, self.ficha, self.ids, lambda *_: datos, e.JSON, e.leer)

    def test_nuevo_corte_cambia_huella_sin_reimportar_paquete(self):
        anterior = self.leer(ejemplo_matriz(2028))
        nuevo = self.leer(ejemplo_matriz(2029))
        self.assertNotEqual(nuevo["proof"], anterior["proof"])
        self.assertNotEqual(nuevo["digest"], anterior["digest"])
        self.assertEqual(nuevo["period"], "202812–202901")
        self.assertEqual(nuevo["rows"][0][1].splitlines()[0], "4,76%")

    def test_mismo_corte_cambia_valor(self):
        datos = ejemplo_matriz(2029)
        primer = self.leer(datos)
        datos["matrix"][0]["aumento_pct_promedio"] = 0
        segundo = self.leer(datos)
        self.assertNotEqual(primer["digest"], segundo["digest"])
        self.assertTrue(segundo["rows"][0][1].startswith("0%"))

    def test_filtros_periodo_y_cobertura(self):
        for alterar in [lambda d: d.update(scope="nacional"), lambda d: d.update(currentPeriod="202913"),
                        lambda d: d["sourceQuality"].update(coverage_complete=False),
                        lambda d: d["comparisons"][0].update(base_period="202805"),
                        lambda d: d["matrix"].append(d["matrix"][0]),
                        lambda d: d["matrix"][0].update(aumento_pct_promedio=None),
                        lambda d: d["matrix"][0].update(aumento_pct_promedio=float("nan")),
                        lambda d: d["matrix"][0].update(horas_logisticas=4)]:
            datos = ejemplo_matriz(2029)
            alterar(datos)
            with self.assertRaises((ValueError, KeyError)):
                self.leer(datos)

    def test_corte_futuro_o_incompatible_con_tarjeta(self):
        with self.assertRaises(ValueError):
            self.leer(ejemplo_matriz(2030))
        self.ficha["description"] = "Corte estadístico 202812"
        with self.assertRaises(ValueError):
            self.leer(ejemplo_matriz(2029))

    def test_no_reutiliza_vista_sin_ancla_o_filtro(self):
        self.ids[self.regla["anchor"]] = 2
        with self.assertRaises(ValueError):
            self.leer(ejemplo_matriz(2029))
        self.ids[self.regla["anchor"]] = 1
        self.ficha["metadata"]["controls"].remove("hours")
        with self.assertRaises(ValueError):
            self.leer(ejemplo_matriz(2029))

    def test_anexo_ausente_conserva_guia(self):
        with tempfile.TemporaryDirectory() as tmp:
            raiz = Path(tmp).resolve()
            pagina = raiz / "reportes" / m.PRESUPUESTO / "index.html"
            pagina.parent.mkdir(parents=True)
            pagina.write_text('<script src="data.js"></script>')
            archivos = m.firmas(raiz, m.PRESUPUESTO, m.PRESUPUESTO)
            self.assertEqual(list(archivos), ["index.html"])
            self.ficha["metadata"]["files"] = archivos
            with self.assertRaisesRegex(ValueError, "Falta el anexo"):
                m.muestra(raiz, m.PRESUPUESTO, pagina.read_text(), self.ficha, self.ids,
                          e.datos_html, e.JSON, e.leer)

    def test_anexo_solo_literal(self):
        with tempfile.TemporaryDirectory() as tmp:
            raiz = Path(tmp).resolve()
            ruta = raiz / "reportes" / m.PRESUPUESTO / "data.js"
            ruta.parent.mkdir(parents=True)
            def leer():
                return m.externa(raiz, m.PRESUPUESTO, '<script src="data.js"></script>', "data.js",
                                 "SIM_TOP10_SICETAC", e.JSON, e.leer)
            for texto in ['{"a":2,"a":3}', '{}; calcular()', 'obtener()', '{"x":NaN}']:
                ruta.write_text("window.SIM_TOP10_SICETAC=" + texto + ";")
                with self.assertRaises(ValueError):
                    leer()
            ruta.write_text('window.SIM_TOP10_SICETAC={"x": 1};')
            self.assertEqual(leer(), {"x": 1})

    def test_cobertura_del_checkout_de_bruno(self):
        fuentes = json.loads(e.CONFIG.read_text())
        self.assertNotIn("presupuesto-transporte-2027", fuentes,
                         "Si pasa de ficha a fuente, retirar ambas exclusiones de bruno-reportes.yml")
        for nombres in m.ANEXOS.values():
            for nombre in nombres:
                self.assertTrue(nombre == "report.md" or nombre.endswith((".js", ".json")),
                                f"Revisar los filtros de push y checkout de bruno-reportes.yml para {nombre}")

    def test_mismo_conjunto_de_fuentes(self):
        fuentes = json.loads(e.CONFIG.read_text())
        self.assertEqual({r["clave"] for r in fuentes.values()}, set(m.CONTRATO))
        self.assertEqual({k for k, r in m.CONTRATO.items() if "anchor" in r}, set(m.CONTRATO) - e.CLAVES)
        self.assertEqual(m.ventana("202701", True), "202601–202601")
