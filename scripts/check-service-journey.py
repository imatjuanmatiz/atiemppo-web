"""Check commercial destinations in a rendered Jekyll site without sending data."""
from pathlib import Path
import json
import sys
from bs4 import BeautifulSoup

root = Path(sys.argv[1])
def page(path):
    return BeautifulSoup((root / path.strip('/') / 'index.html').read_text(), 'html.parser')

for prefix in ('', '/en'):
    home = page(prefix)
    routes = [prefix + '/' + key + '/' for key in (
        'sicetac', 'workshop' if prefix else 'formacion-ia', 'consultoria',
        'reportes', 'agentes', 'atica')]
    for selector in ['#explorar nav a', '#herramientas .paso .acciones a']:
        assert [a['href'] for a in home.select(selector)] == routes, selector
    assert home.select_one('[data-track-cta="contacto_servicios"][href="#contacto"]')
    if not prefix:
        assert [a.get_text(strip=True) for a in home.select('#explorar nav a')][-2:] == ['Agentes y capacidades', 'ÁTICA · Red agéntica']
    for path in routes:
        detail = page(path)
        assert detail.select_one(f'.global-context-nav a[href="{prefix}/#explorar"]'), path
        for script in detail.select('script[type="application/ld+json"]'):
            json.loads(script.string)
    agents = page(prefix+'/agentes/')
    for anchor in ['vial-core','catalogo','especialistas','seo-transporte','radar-portuario','bruno-reportes']:
        assert agents.find(id=anchor), anchor
    assert agents.select_one('#bruno-reportes a[href="/reportes/#bruno"]')
    assert agents.select_one('#bruno-reportes a[href^="https://wa.me/573188022396?"]')
    assert agents.select_one('.ag5 nav a[href="#banco-conocimiento"]')
    assert agents.select_one('#banco-conocimiento a[href="/banco-de-conocimiento/"]')
    assert page('/banco-de-conocimiento/').select_one('.memoria.wide')
    assert page('/reportes/').select_one('#bruno [data-preguntar-bruno]')
    assert agents.select_one(f'#vial-core a[href="{prefix}/estado-vial/"]')
    assert agents.select_one('#vial-core a[href^="https://chat.whatsapp.com/"]')
    assert agents.select_one('#vial-core a[href^="https://wa.me/573134503694"]')
    assert page(prefix+'/atica/').select_one('#atica-sice')
    assert page(prefix+'/estado-vial/').select_one(f'.global-context-nav a[href="{prefix}/agentes/"]')
    assert page(prefix+'/consultoria/').select_one('a[href="#contacto"][data-select-service="consultoria"]')
    for key in ('advice','talks','agents','courses','consulting','sicetac'):
        number = '573134503694' if key == 'sicetac' else '573188022396'
        assert home.select_one(f'[data-chat-service="{key}"][href^="https://wa.me/{number}?text="]'), key
    for key in ['https://sicealinstante.vercel.app/', 'https://sicetac-lab.vercel.app/', 'https://wa.me/573134503694?']:
        assert page(routes[0]).select_one(f'.sc-options a[href^="{key}"]'), key

for path, value in [('workshop','workshop'),('sesion-personalizada','directivos'),('formacion-ia','')]:
    detail = page(path)
    assert detail.select_one('a[href="#pedir-ficha"]')
    assert detail.select_one('#pedir-ficha #pf-ruta option[selected]')['value'] == value
    assert detail.select_one('#pf-form input[type=email][required]')
for name in ['llms.txt','llms-full.txt','en/llms.txt']:
    text = (root / name).read_text()
    assert 'https://wa.me/573188022396' in text and 'Juan Pablo Matiz' in text
    assert 'Demanda Visible' in text and 'Radar Portuario Anticipado' in text
print('OK: service journeys, contact channels, PDF requests and agent references')
