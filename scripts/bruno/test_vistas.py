"""Contratos con el HTML publicado. Sin red, DuckDB, ejecución de JS ni valores de un mes fijo."""
import copy
from pathlib import Path
import unittest
from unittest.mock import patch

import extraer as e


class VistasPublicas(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        raiz = Path(__file__).resolve().parents[2]
        cls.html = e.leer(raiz, "reportes/accesos-bogota-carga/index.html")
        cls.perfil = e.leer(raiz, "reportes/perfil-rutas-sicetac/index.html")
        cls.datos = e.datos_html(cls.html, "DATA")
        cls.rutas = e.datos_html(cls.perfil, "APP")

    def test_total_de_todas_las_mercancias_incluidas_las_sin_etiqueta(self):
        def fila(nombre, viajes, t):
            return dict(mercancia=nombre, naturaleza_carga=None, viajes_2029=viajes, toneladas_2029=t)
        filas = [fila("A", 1, 3), fila("A", 1, 3.5), fila("B", 4, 5), fila(None, 1, 1)]
        filas += [fila(str(i), 1, 1) for i in range(15)]
        resultado = e.zoom(filas, "2029", dict(viajes_2029=22, toneladas_2029=27.5))
        self.assertEqual(resultado["toneladas"], 28)
        self.assertEqual(resultado["leaders"]["toneladas"][0], ["A", "Sin naturaleza", 7])
        self.assertEqual(resultado["leaders"]["viajes"][0][0], "B")
        self.assertEqual(resultado["viajes"], 22)

    def test_integridad_de_todos_los_bloques(self):
        datos = e.accesos(self.html)
        self.assertNotIn("monthly", datos)
        self.assertEqual(set(datos["blocks"]), set(e.BLOQUES))
        self.assertEqual(datos["trips"], sum(
            b["corridors"]["__all__"]["viajes"] for b in datos["blocks"].values()))

    def test_faltante_mensual_desajuste_de_tarjeta_y_duplicados(self):
        def mutaciones():
            for campo in ("monthly", "blocks", "merchandise", "salidaCorridors"):
                a = self.datos[campo]
                yield campo + " ausente", {campo: a[1:]}
                yield campo + " repetido", {campo: a + a[:1]}
            k = dict(self.datos["kpis"])
            nombre = next(x for x in k if x.startswith("viajes_"))
            k[nombre] += 1
            yield "viajes", {"kpis": k}
            filas = list(self.datos["merchandise"])
            primero = dict(filas[0])
            m = next(x for x in primero if x.startswith("toneladas_"))
            primero[m] += 1
            filas[0] = primero
            yield "toneladas", {"merchandise": filas}
        for nombre, cambio in mutaciones():
            with self.subTest(cambio=nombre), patch.object(e, "datos_html", return_value={**self.datos, **cambio}):
                with self.assertRaises((ValueError, KeyError)):
                    e.accesos(self.html)

    def test_ausencia_de_controles_y_cambio_de_ventana(self):
        for campo in ("ventana Ene-", "paretoBlock", "paretoCorr", "paretoMetric", "Zoom al tipo de carga",
                      "Todos los corredores", "Total ${metric.label}"):
            with self.subTest(campo=campo), patch.object(e, "datos_html", return_value=self.datos):
                with self.assertRaises(ValueError):
                    e.accesos(self.html.replace(campo, "otro"))

    def test_id_distinto_aunque_coincidan_las_ciudades_y_los_km(self):
        fecha = self.rutas["cutDate"]
        datos = dict(cutDate=fecha, generatedAt=fecha+" 00:00",
                     summary=dict(departamentos=1, rutas=4),
                     departamentos=[dict(dep_origen="PRUEBA", rutas=4)],
                     rutas=[dict(id_sice=str(i), nombre="ORIGEN _ DESTINO", dep_origen="PRUEBA", km_total=k)
                            for i, k in ((7, 81), (2, 95), (8, 95), (9, 70))])
        with patch.object(e, "datos_html", return_value=datos):
            orden = e.perfil(self.perfil, fecha)["origins"]["PRUEBA"]["longest"]
        self.assertEqual([r[0] for r in orden], ["2", "8", "7"])

    def test_corte_de_la_ficha_y_corte_visible(self):
        for etiqueta in ("noviembre de 2026", "202611"):
            ficha = {"updated": "2026-12-13", "description": "Con corte estadístico " + etiqueta + "."}
            e.verificar_edicion(ficha, "202611", "contenido")
            self.assertEqual(ficha["dataCut"], "202611")
            with self.assertRaises(ValueError):
                e.verificar_edicion(ficha, "202610", "contenido")
            ficha["updated"] = "2026-10-30"
            with self.assertRaises(ValueError):
                e.verificar_edicion(ficha, "202611", "contenido")

    def test_perfil_incompatible(self):
        actualizado = self.rutas["generatedAt"].split()[0]
        with self.assertRaises(ValueError):
            e.perfil(self.perfil, "2000-01-01")
        for cambio in ("duplicada", "sin origen", "distancia", "total", "corte"):
            datos = copy.deepcopy(self.rutas)
            ruta = datos["rutas"][0]
            if cambio == "duplicada":
                ruta["id_sice"] = datos["rutas"][1]["id_sice"]
            if cambio == "sin origen":
                ruta["dep_origen"] = "DESCONOCIDO"
            if cambio == "distancia":
                ruta["km_total"] = float("nan")
            if cambio == "total":
                datos["summary"]["rutas"] += 1
            if cambio == "corte":
                datos["cutDate"] = "2000-01-01"
            with self.subTest(cambio=cambio), patch.object(e, "datos_html", return_value=datos):
                with self.assertRaises(ValueError):
                    e.perfil(self.perfil, actualizado)


if __name__ == "__main__":
    unittest.main()
