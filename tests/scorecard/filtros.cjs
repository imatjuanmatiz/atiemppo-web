/* node tests/scorecard/filtros.cjs [revisión Git de confianza para comparar]
 * Usa el mismo JSON en ambos casos. Mide los manejadores JS sin red ni pintura.
 */
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {performance} = require('node:perf_hooks');

const root = path.resolve(__dirname, '../..');
const dir = 'reportes/scorecard-datos-transporte';
const data = JSON.parse(fs.readFileSync(path.join(root,dir,'scorecard_data.json'),'utf8'));
const html = fs.readFileSync(path.join(root,dir,'index.html'),'utf8');

function dashboard(source) {
  const nodes = {}, writes = new Set();
  const document = {
    createElement() { return {}; },
    getElementById(id) {
      return nodes[id] ??= new Proxy({
        children: [],
        appendChild(option) { this.children.push(option); }
      }, {
        set(node,key,value) {
          if (key==='innerHTML' || key==='textContent') writes.add(id);
          node[key]=value;
          return true;
        }
      });
    }
  };
  const start = source.indexOf('const DATA_URL='), end = source.indexOf('fetch(DATA_URL)');
  assert(start >= 0 && end > start);
  new Function('document','d',source.slice(start,end)+';DATA=d;setup()')(document,data);
  return {
    nodes, writes,
    snapshot() { return JSON.parse(JSON.stringify(nodes)); },
    change(id,value) {
      writes.clear();
      const input = nodes[id];
      const start = performance.now();
      if (id==='reset') input.onclick();
      else {
        input.value = String(value);
        input.onchange({target:input});
      }
      return performance.now()-start;
    }
  };
}

const app = dashboard(html);
const original = app.snapshot();
const months = data.monthly.map(r=>r.mes);
const first = months[0], last = months.at(-1);
assert.notEqual(first,last);
app.change('month',first);
assert.notEqual(app.nodes.kpis.innerHTML,original.kpis.innerHTML);
assert.notEqual(app.nodes.trendTonnes.innerHTML,original.trendTonnes.innerHTML);
assert.deepEqual(app.writes,new Set(['periodText','kpis','trendTonnes','trendCopTon']));
app.change('urban','INCLUDE');
assert.notEqual(app.nodes.origins.innerHTML,original.origins.innerHTML);
assert.notEqual(app.nodes.destinations.innerHTML,original.destinations.innerHTML);
app.change('config','SIN_COINCIDENCIAS');
assert.match(app.nodes.origins.innerHTML,/Sin datos/);
assert.doesNotMatch(app.nodes.routes.innerHTML,/<td>/);
app.change('month',last);
assert.doesNotMatch(app.nodes.routes.innerHTML,/<td>/);
app.change('reset');
assert.deepEqual(app.snapshot(),original);
console.log('Cambio de mes, departamentos, filtros vacíos y reinicio verificados.');

if (process.argv[2]) {
  const ref = process.argv[2];
  const previous = execFileSync('git',['show','--end-of-options',ref+':'+dir+'/index.html'],{cwd:root,encoding:'utf8'});
  const base = dashboard(previous);
  assert.deepEqual(original,base.snapshot());
  const actions = [
    ...months.map(m=>['month',m]),
    ...Array.from({length:9},(_,i)=>['urban',['ALL','INCLUDE','EXCLUDE'][i%3]]),
    ...Array.from({length:9},(_,i)=>['config',i%2?'ALL':'3S3']),
    ['nature','Carga Normal'],['container','Contenedor cargado'],['month',first],
    ['urban','INCLUDE'],['month',last],['nature','Carga Extrapesada'],
    ['config','SIN_COINCIDENCIAS'],['month',first],['reset']
  ];
  const times = {};
  for (const [id,value] of actions) {
    const t = times[id] ??= {base:[],propuesta:[]};
    t.base.push(base.change(id,value));
    t.propuesta.push(app.change(id,value));
    assert.deepEqual(app.snapshot(),base.snapshot(),id+' '+value);
  }
  console.log('Paridad completa en '+(actions.length+1)+' estados, incluido el inicial.');
  function median(ms) {
    ms.sort((a,b)=>a-b);
    const mid = Math.floor(ms.length/2);
    return (ms.length%2 ? ms[mid] : (ms[mid-1]+ms[mid])/2).toFixed(2);
  }
  for (const [id,t] of Object.entries(times)) {
    if (t.base.length>=9) console.log(id,t.base.length,'eventos, mediana en ms',median(t.base),'→',median(t.propuesta));
  }
}
