"""Pruebas sin red. Las series sintéticas no forman parte del extracto público."""

import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import extraer as e


def ejemplo_nacional():
    meses = e.meses("202501", "202701")
    doc = [
        "Corte: **ene 2027** · rango RNDC: **202501–202701**.",
        "## Lectura acumulada ene",
        "| Indicador intermunicipal | 2027 | 2026 | Variación |",
        "| Valores pagados (COP) | 400 | 400 | 0% |",
        "| Toneladas | 4,0 | 4,0 | 0% |",
        "| Viajes | 2 | 2 | 0% |",
        "## Referencia: efecto de reincorporar movimientos urbanos",
        "| Indicador acumulado | 2027 intermunicipal | 2027 todos | 2026 intermunicipal | 2026 todos |",
        "| Valores pagados (COP) | 400 | 450 | 400 | 450 |",
        "| Toneladas | 4,0 | 5,0 | 4,0 | 5,0 |",
        "| Viajes | 2 | 3 | 2 | 3 |",
        "## Serie mensual observada",
        "| Mes | Viajes | Toneladas | Valor pagado (COP) | COP/t |",
    ]
    rndc = {"period": 202701, "monthly": {"*": []}}
    serie = {"monthly": [], "monthly_movements": []}
    for p in meses:
        nombre = e.CORTOS[int(p[4:]) - 1]
        doc.append(f"| {nombre} {p[:4]} | 2 | 4,0 | 400 | 100 |")
        serie["monthly"].append(dict(mes=p, viajes=3, toneladas=5, valor_pagado=450))
        serie["monthly_movements"].extend([
            dict(mes=p, viajes=2, toneladas=4, valor_pagado=400, tipo_movimiento="Intermunicipal"),
            dict(mes=p, viajes=1, toneladas=1, valor_pagado=50, tipo_movimiento="Urbano (origen = destino)"),
        ])
        if p.endswith("01"):
            rndc["monthly"]["*"].extend([[1, p, 2, 4, 400, 0], [2, p, 3, 5, 450, 1]])
    return "\n".join(doc), rndc, serie


def canasta():
    return dict(base="202512", period="202701", cutDate="2027-01-01", missingCombinations=0,
                referenceCount=1, catalog=[1], basket=1, baseEligible=1,
                trend=[[202512, 100.0, 1], [202612, 102.5, 2], [202701, 104.0, 3]])


class PruebaDelExtracto(unittest.TestCase):
    def test_mas_de_dos_anios_y_huecos_sin_cero(self):
        corte, datos = e.nacional(*ejemplo_nacional())
        self.assertEqual(corte, "202701")
        self.assertEqual(len(datos["inter"]), 25)
        self.assertEqual(len(datos["all"]), 3)
        self.assertIsNone(datos["inter"]["202612"][3])
        self.assertNotIn("202612", datos["all"])
        self.assertEqual(e.comparativo(corte), ("2026", "2027", "enero"))

    def test_scorecard_conserva_solo_las_series_y_su_cotejo(self):
        texto, rndc, serie = ejemplo_nacional()
        completo = dict(latest_routes=[{"viajes": 100}], cube=[{"mes": "202701"}],
                        monthly_movements=serie["monthly_movements"], monthly=serie["monthly"],
                        matrix_2026=[{"viajes": 200}])
        extraida = e.series_scorecard(json.dumps(completo))
        self.assertEqual(extraida, serie)
        self.assertEqual(e.nacional(texto, rndc, extraida), e.nacional(texto, rndc, completo))

    def test_scorecard_valida_incluso_el_detalle_descartado(self):
        for detalle in ('{"a":1,"b":2,"a":3,"b":4}', '{"costos":[NaN]}', 'Infinity', '-Infinity', '[1,]'):
            texto = '{"monthly":[],"monthly_movements":[],"rutas":[' + detalle + ']}'
            with self.subTest(detalle=detalle), self.assertRaises(ValueError):
                e.series_scorecard(texto)
        with self.assertRaisesRegex(ValueError, "Clave repetida: monthly"):
            e.series_scorecard('{"monthly":[],"monthly_movements":[],"monthly":[]}')
        with self.assertRaisesRegex(ValueError, "Clave repetida: mes"):
            e.series_scorecard('{"monthly":[{"mes":1,"mes":2}],"monthly_movements":[]}')

    def test_scorecard_no_descarta_filas_mensuales_invalidas(self):
        for cambio in ({"monthly": [{}]}, {"monthly_movements": [None]}, {"monthly": {}},
                       {"monthly_movements": [{"viajes": 10}]}):
            datos = {"monthly": [], "monthly_movements": []} | cambio
            with self.subTest(cambio=cambio), self.assertRaises(ValueError):
                e.series_scorecard(json.dumps(datos))
        with self.assertRaises(ValueError):
            e.series_scorecard('{"detalle":{"monthly":[],"monthly_movements":[]}}')

    def test_no_traslada_la_base_al_anio_previo(self):
        base, serie = e.indice_nacional(canasta())
        self.assertEqual(base, "202512")
        self.assertEqual(e.etiqueta_base(base), "Dic-25=100")
        self.assertNotIn("202611", serie)

    def test_rechaza_fechas_y_numeros_invalidos(self):
        for p in ("202700", "202713", "20271", "2026.10"):
            with self.subTest(p=p), self.assertRaises(ValueError):
                e.mes(p)
        for dato in (float("nan"), float("inf"), -1, 1.5, True, "100"):
            with self.subTest(dato=dato), self.assertRaises(ValueError):
                e.validar_numero(dato, entero=True)

    def test_rechaza_mes_publicado_con_dos_universos_incompatibles(self):
        texto, rndc, serie = ejemplo_nacional()
        rndc["monthly"]["*"][-1][2] = 1
        with self.assertRaises(ValueError):
            e.nacional(texto, rndc, serie)

    def test_rechaza_cambio_solo_en_acumulado_principal(self):
        texto, rndc, serie = ejemplo_nacional()
        with self.assertRaises(ValueError):
            e.nacional(texto.replace("| 400 | 400 |", "| 500 | 400 |"), rndc, serie)

    def test_rechaza_mezcla_de_cortes(self):
        texto, rndc, serie = ejemplo_nacional()
        rndc["period"] = 202702
        with self.assertRaises(ValueError):
            e.nacional(texto, rndc, serie)
        with self.assertRaises(ValueError):
            e.ranking("enero-marzo 2026 vs 2027", "202702", set())

    def test_rechaza_base_falsa_y_cobertura_parcial(self):
        for cambio in (dict(base="202612"), dict(missingCombinations=1), dict(period=202702)):
            with self.subTest(cambio=cambio), self.assertRaises(ValueError):
                e.indice_nacional(canasta() | cambio)

    def test_ignora_proyeccion_acpm(self):
        obj = dict(summary=dict(mes_actual="202611", acpm_actual=10, acpm_serie_meses=1),
                   acpmSeries=[dict(mes_codigo="202611", mes_vigencia="2026-11-01", acpm_cop_galon=10)],
                   acpmProjection=[dict(mes_codigo="202612", acpm_cop_galon=12)])
        self.assertEqual(e.combustible(obj), {"202611": 10})

    def test_rechaza_javascript_y_duplicados(self):
        self.assertEqual(e.datos_html("const APP = [1];", "APP"), [1])
        for texto in ('const APP = {"a": 1, "a": 2};', "const APP = [1] + [2];",
                      "const APP = obtener();", "const APP = [1]; const APP = [2];", "const APP = [NaN];"):
            with self.subTest(texto=texto), self.assertRaises(ValueError):
                e.datos_html(texto, "APP")

    def test_rechaza_municipio_y_saldo_incoherentes(self):
        datos = dict(municipalCounts=dict(fields=["municipalityIndex", "cargue", "descargue"],
                     municipalities=[dict(code="11001000", name="Bogotá", department="Bogotá")],
                     byConfiguration={"3S3": {"202701": [0, 3, 3]}}),
                     configurations=[dict(code="3S3", monthsAvailable=["202701"],
                                          firstMonth="202701", lastMonth="202701")],
                     source=dict(periodStart="202701", periodEnd="202701"),
                     latestByConfiguration={"3S3": "202701"}, rows=[])
        self.assertEqual(e.municipios(datos)[2]["202701"][0], [3, 3])
        for plana in ([1, 3, 3], [0, 3, 4], [0, 3, 3, 0, 3, 3], [0, 3]):
            datos["municipalCounts"]["byConfiguration"]["3S3"]["202701"] = plana
            with self.subTest(plana=plana), self.assertRaises(ValueError):
                e.municipios(datos)

    def test_no_acepta_ancla_en_un_comentario_o_en_un_script(self):
        anclas = e.Anclas()
        anclas.feed('<!-- <p id="falso"> --><script>let a = \'<p id="falso">\';</script><a id="real">')
        self.assertEqual(dict(anclas.ids), {"real": 1})

    def test_no_sustituye_la_edicion_si_falla_la_escritura(self):
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "actual.json"
            e.escribir(ruta, {"mes": "202701"})
            with patch.object(e.os, "replace", side_effect=OSError("prueba")):
                with self.assertRaises(OSError):
                    e.escribir(ruta, {"mes": "202702"})
            self.assertEqual(json.loads(ruta.read_bytes()), {"mes": "202701"})
            self.assertEqual(list(ruta.parent.iterdir()), [ruta])


if __name__ == "__main__":
    unittest.main()
