"""Contraste histórico del paquete de RNDC recibido el 14 de diciembre.

La producción usa extraer.py y metadatos.py en cada publicación. Este lector
reproduce únicamente la referencia de pruebas, sin ejecutar los informes.
"""
import argparse
import hashlib
from html.parser import HTMLParser
import json
import math
from pathlib import Path
import re

# La revisión comprende cabeceras, orden, períodos, unidades, filtros y escenarios.
# Cada nuevo contrato se inspecciona antes de incorporar su huella y sus preguntas.
INDICE = '718a18fe77e635a4683bd6db763f5da08eb02fa0a7a6679a88443820526f169e'
# La tabla ofrece un destino más preciso que algunos selectores del informe.
TABLAS = {
    'bogota-region-sicetac': 'matrixTable',
    'evolucion-sicetac-dic25-jul26': 'cityMatrix',
    'fichas-analisis-transporte-bogota': 'territorio-11001000',
    'impacto-horas-operativas-288-230': 'matrix',
    'indice-sicetac-vehiculo-km': 'matrixTable',
    'sensibilidad-presupuesto-sicetac': 'tbody',
    'sensibilidad-presupuesto-sicetac-v2': 'tbody',
    'sicetac-horas': 'routeBody',
    'valle-centro-impacto-sicetac': 'vehicleMatrix',
}


def validar(condicion, mensaje):
    if not condicion:
        raise ValueError(mensaje)


def bytes_de(p, limite=2_000_000):
    validar(p.resolve() == p and p.is_file() and 0 < p.stat().st_size <= limite, f'Archivo no válido: {p.name}')
    return p.read_bytes()


def huella(datos):
    return hashlib.sha256(datos).hexdigest()


def leer(p, sha=None):
    b = bytes_de(p)
    validar(sha is None or huella(b) == sha, f'Huella incompatible en {p.name}')
    return json.loads(b)


class Anclas(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []

    def handle_starttag(self, tag, attrs):
        self.ids.extend(v for k, v in attrs if k == 'id')


def comprobar_vistas(m, d):
    secciones = {s['ancla']: s['filas'] for s in m['secciones']}
    if m['clave'] == 'access':
        a = d['access']
        validar(int(secciones['kpis'][0][4].replace('.', '')) == a['trips'], 'Viajes incompatibles')
        zoom = secciones['tipo-carga']
        esperadas = {(b, c, u): fila[u] for b, bloq in a['blocks'].items()
                     for c, fila in bloq['corridors'].items() for u in ('toneladas', 'viajes')}
        recibidas = {(r['bloque'], r['corredor'], r['metrica']): r['total'] for r in zoom}
        validar(len(zoom) == len(esperadas) and recibidas == esperadas, 'Zoom incompatible')
        validar(all(int(r['visible'][-1].replace('.', '')) == r['total'] for r in zoom), 'Zoom sin respaldo')
    if m['clave'] == 'top':
        valores = {r['ruta']: [r['posicion'], r['viajes'], r['toneladas']] for r in secciones['q']}
        esperado = {k: [v[0], v[3], math.floor(v[4] + .5)] for k, v in d['top'].items()}
        validar(len(secciones['q']) == 50 and valores == esperado, 'Top 50 incompatible')
    if m['clave'] == 'perfil-rutas-sicetac':
        grupo = d['profile']['origins']['all']
        validar(secciones['routeCount'][0]['variantes'] == grupo['count'], 'Cobertura de Perfil')
        for fila, (ident, _, km) in zip(secciones['depSelect']['muestra'], grupo['longest']):
            validar(fila[0] == ident and float(fila[4].replace('.', '').replace(',', '.')) == km,
                    'Orden o distancia de la variante')


def recibir(web, paquete):
    indice = leer(paquete / 'index.json', INDICE)
    d = leer(web / 'assets/datos/bruno.json')
    fichas = d['reports']
    validar(indice['esquema'] == 1 and indice['version'] == d['built'].replace('-', ''), 'Edición distinta')
    validar({i['clave'] for i in indice['informes']} == fichas.keys() and
            len(indice['informes']) == len(fichas) == 19, 'Catálogo incompatible')
    nuevas, n_archivos, n_secciones = {}, 0, 0
    for item in indice['informes']:
        slug, clave = item['id'], item['clave']
        ficha = fichas[clave]
        url = f'https://atiemppo.com/reportes/{slug}/'
        validar(re.fullmatch('[a-z0-9-]+', slug) and item['archivo'] == slug + '.json'
                and item['url'] == url and slug == ficha['id'], 'Identificador o destino incorrecto')
        m = leer(paquete / item['archivo'], item['sha256'])
        validar(all(m[k] == item[k] for k in ('id','clave','nombre','actualizacion','periodo'))
                and m['version'] == indice['version'] and m['esquema'] == 1
                and m['actualizacion'] == ficha['updated'] and m['nombre'] == ficha['name']
                and m['definicion'] == ficha['help'] and m['terminos'] == ficha['keywords'], 'Ficha incompatible')
        anclas = Anclas()
        for nombre, sha in m['artefactos_sha256'].items():
            validar(re.fullmatch(r'[a-zA-Z0-9_-]+\.(?:html|md|js|json)', nombre), 'Archivo fuera de alcance')
            datos = bytes_de(web / 'reportes' / slug / nombre, 100_000_000)
            validar(huella(datos) == sha, f'Informe desactualizado: {slug}/{nombre}')
            if nombre == 'index.html':
                anclas.feed(datos.decode('utf-8'))
                anclas.close()
            n_archivos += 1
        validar(m['navegacion']['estado'] == 'orientacion', 'Navegación ambigua')
        for s in [m['navegacion'], *m['secciones']]:
            validar(anclas.ids.count(s['ancla']) == 1 and s['enlace'] == url + '#' + s['ancla'],
                    f'Ancla ausente o repetida: {slug}')
        validar(all(s['estado'] == 'vista_verificada' and s['precision'] and s['unidad']
                    and s['filas'] for s in m['secciones']), 'Sección sin evidencia')
        n_secciones += len(m['secciones'])
        comprobar_vistas(m, d)
        if clave not in TABLAS:
            continue  # No reemplazar las series y agregados que ya tienen más cobertura.
        validar(anclas.ids.count(TABLAS[clave]) == 1 and len(m['secciones']) == 1, 'Tabla ambigua')
        s = m['secciones'][0]
        columnas, filas = s['filas']['cabecera'], s['filas']['muestra']
        validar(len(filas) == 4 and all(len(r) == len(columnas) for r in filas), 'Tabla incompleta')
        validar(all(isinstance(x, str) and 0 < len(x) <= 240 and
                    not re.search(r'(?i)<|https?:|file:|/Users/|@|[{}\x00]', x)
                    for r in [columnas, *filas] for x in r), 'Celda fuera del contrato')
        tabla = dict(id=slug, updated=ficha['updated'], name=ficha['name'], anchor=TABLAS[clave],
                     period=m['periodo'], source=m['fuente'], unit=s['unidad'], proof=item['sha256'],
                     files=m['artefactos_sha256'], filters={f['id']: f['predeterminado'] for f in m['filtros']},
                     headers=columnas, rows=filas)
        tabla['digest'] = huella(json.dumps(tabla, ensure_ascii=False, sort_keys=True).encode())
        nuevas[clave] = tabla
    validar(nuevas.keys() == TABLAS.keys(), 'Faltan muestras')
    return dict(index=INDICE, tables=nuevas), dict(informes=len(fichas), artefactos=n_archivos,
                secciones=n_secciones, muestras=len(nuevas), filas=sum(len(t['rows']) for t in nuevas.values()))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--root', type=Path, required=True)
    cli.add_argument('--paquete', type=Path, required=True)
    cli.add_argument('--out', type=Path, help='Nuevo archivo de revisión. Sin este parámetro solo valida.')
    args = cli.parse_args()
    tablas, cifras = recibir(args.root.resolve(), args.paquete.resolve(strict=True))
    if args.out:
        with args.out.open('x', encoding='utf-8') as f:
            json.dump(tablas, f, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
            f.write('\n')
    print(json.dumps(cifras, ensure_ascii=False))


if __name__ == '__main__':
    main()
