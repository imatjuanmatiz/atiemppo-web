"""Genera solo los agregados de la agenda recibida por INSIGNIA."""
import csv, json, datetime as dt, pathlib, collections, re
from zoneinfo import ZoneInfo
root = pathlib.Path(__file__).resolve().parents[1]
src = pathlib.Path.home() / 'codex/RADAR-PORTUARIO-ATIEMPPO/anticipado/bruno-alejos/vista'
out = root / '_includes/radar-diario.html'
tz = ZoneInfo('America/Bogota')
s = json.loads((src/'salida/resumen.json').read_text())
health = json.loads((src/'demanda-diaria/estado/salud.json').read_text())
cut = dt.datetime.fromisoformat(s['corte']).astimezone(tz)
now = dt.datetime.now(tz)
if cut.date()!=now.date() or cut>now or s['corte']!=health['corte'] or s['agenda_horas']!=240:
    raise ValueError('Corte pendiente o inconsistente')
with (src/'salida/agenda.csv').open(encoding='utf-8-sig') as f:
    rows=list(csv.DictReader(f))
counts=collections.Counter()
bulk=collections.Counter()
days=collections.Counter()
for r in rows:
    port=r['capitania']
    eta=dt.datetime.fromisoformat(r['eta']).replace(tzinfo=tz)
    if not re.fullmatch('[A-ZÁÉÍÓÚÑÜ ]{2,45}',port) or r['granelero'] not in ('True','False') or not cut<=eta<=cut+dt.timedelta(hours=240):
        raise ValueError('Revisar agenda')
    counts[port]+=1
    if r['granelero']=='True':
        bulk[port]+=1
        days[eta.date()]+=1
if not rows or len(rows)!=s['agenda'] or dict(counts)!=s['agenda_capitanias'] or sum(bulk.values())!=s['agenda_graneleros']:
    raise ValueError('Totales inconsistentes')
def bar(name,n,b):
    return f'<div class="portrow"><b>{name}</b><div><div style="width:{100*n/max(counts.values()):.2f}%"><div style="width:{100*b/n:.2f}%"></div></div></div><b>{n} / {b}</b></div>'
graph='\n'.join(bar(k.title(),v,bulk[k]) for k,v in counts.most_common())
dates=' · '.join(f'{d:%d/%m} ({days[d]})' for d in sorted(days)) or 'Sin avisos de graneleros en la agenda'
notice='La consulta de fuentes complementarias quedó parcial. La agenda muestra únicamente los avisos de DIMAR.' if health['estado']=='parcial' else 'La agenda muestra únicamente los avisos de DIMAR.'
html=f'''<section aria-label="Agenda de DIMAR">
<small>DIMAR · Corte del {cut:%d/%m/%Y a las %H:%M} (Bogotá)</small>
<p id="rp-age" data-date="{cut.date()}"></p>
<h2>{len(rows)} avisos de carga para los próximos 10 días desde el corte</h2>
<p>De esos avisos, <b>{sum(bulk.values())} corresponden a graneleros</b>. Otros {int(s['vencidas'])} avisos ya pasaron de la hora prevista y quedan por confirmar.</p>
<small>Por capitanía · Total de avisos / graneleros incluidos en el total</small>
{graph}
<p><b>Fechas previstas para los graneleros</b><br>{dates}</p>
<small>El número entre paréntesis indica los avisos de cada fecha. Los horarios pueden cambiar. {notice} Confirma el descargue con la terminal antes de programar vehículos.</small>
</section>'''
tmp=out.with_suffix('.tmp')
tmp.write_text(html)
tmp.replace(out)
print(cut,len(rows),sum(bulk.values()))
