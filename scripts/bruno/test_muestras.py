"""Pruebas locales del contrato de muestras. No requieren el proyecto productor."""
from pathlib import Path
import hashlib
import json
import tempfile
import unittest

import extraer as e
import recibir_metadatos as entrada
import metadatos


def huella(b):
    return hashlib.sha256(b).hexdigest()


class Muestras(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.sub = self.root / 'reportes' / 'ensayo'
        self.sub.mkdir(parents=True)
        self.pagina = '<table id="muestra"></table>'
        self.html = self.sub / 'index.html'
        self.html.write_text(self.pagina)
        self.datos = self.sub / 'data.js'
        self.datos.write_text('const filas = [];')
        self.tabla = dict(id='ensayo', updated='2026-12-13', name='Tabla de ensayo',
                          anchor='muestra', rows=[['una', '123']], filters={'config':'2'},
                          files={f.name:huella(f.read_bytes()) for f in [self.html, self.datos]})
        self.tabla['digest'] = metadatos.huella(self.tabla)
        self.ficha = dict(updated='2026-12-13', name='Tabla de ensayo')

    def validar(self):
        return e.verificar_muestra(self.root, 'ensayo', self.pagina, self.ficha,
                                   dict(description='Descripción vigente'), self.tabla)

    def test_muestra_completa(self):
        self.assertTrue(self.validar())
        self.assertEqual(self.ficha['tableDigest'], self.tabla['digest'])

    def test_misma_fecha_cambia_un_archivo_asociado(self):
        self.datos.write_bytes(b'otra tabla')
        self.assertFalse(self.validar())
        self.assertNotIn('tableDigest', self.ficha)

    def test_misma_fecha_otro_html(self):
        self.html.write_text(self.pagina + ' ')
        self.assertFalse(self.validar())

    def test_falta_un_archivo(self):
        self.datos.rename(self.sub / 'fuente-cambiada.js')
        self.assertFalse(self.validar())

    def test_cambia_solo_la_fecha(self):
        self.ficha['updated'] = '2026-12-14'
        self.assertFalse(self.validar())

    def test_cambian_filtros_o_cifra_sin_validar(self):
        self.tabla['filters']['config'] = '3S3'
        self.assertFalse(self.validar())
        self.tabla['filters']['config'] = '2'
        self.tabla['rows'][0][1] = '0'
        self.assertFalse(self.validar())

    def test_indice_no_revisado(self):
        (self.root / 'index.json').write_text('{"esquema":1,"informes":[]}')
        with self.assertRaisesRegex(ValueError, 'Huella incompatible'):
            entrada.recibir(self.root, self.root)

    def test_estructura_de_la_muestra_revisada(self):
        ruta = Path(__file__).resolve().parents[2] / '_includes/bruno/muestras.json'
        m = entrada.leer(ruta)
        self.assertEqual(m['index'], entrada.INDICE)
        self.assertEqual(m['tables'].keys(), entrada.TABLAS.keys())
        for clave, t in m['tables'].items():
            firma = t.pop('digest')
            self.assertEqual(firma, huella(json.dumps(t, ensure_ascii=False, sort_keys=True).encode()))
            self.assertEqual(t['anchor'], entrada.TABLAS[clave])
            self.assertEqual(len(t['rows']), 4)
            self.assertTrue(all(len(r) == len(t['headers']) for r in t['rows']))
