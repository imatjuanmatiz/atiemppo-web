// node tests/sicetac/filtros.cjs [SHA de referencia para comparar resultados y tiempos]
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const base = process.argv[2];
if (base) assert.match(base, /^[a-f0-9]{7,40}$/);
const reportes = ['indice-sicetac-vehiculo-km', 'newsletter/indice-sicetac-vehiculo-km-completo'];

function informe(html) {
  // Leer el JSON como datos, sin compilar los miles de filas como instrucciones.
  const inicio = html.indexOf('const DATA = ') + 'const DATA = '.length;
  const fin = html.indexOf(';\n', inicio);
  const datos = JSON.parse(html.slice(inicio, fin));
  const codigo = html.slice(fin + 1, html.indexOf('</script>', fin));
  const valores = { comparison:datos.comparisons[0].key, hours:'2', config:'3S3', metric:'pct', search:'' };
  const salidas = {}, eventos = {}, cambios = [];
  const document = {
    getElementById(id) {
      return {
        get value() { return valores[id]; },
        set innerHTML(s) { salidas[id] = s; cambios.push(id); },
        set textContent(s) { salidas[id] = s; cambios.push(id); },
        addEventListener(tipo, fn) { eventos[id + ':' + tipo] = fn; }
      };
    }
  };
  runInNewContext(codigo, { DATA:datos, document });
  function cambiar(id, valor) {
    cambios.length = 0;
    valores[id] = String(valor);
    const t = performance.now();
    eventos[id + (id === 'search' ? ':input' : ':change')]();
    return performance.now() - t;
  }
  return { datos, salidas, cambios, cambiar };
}

function mediana(ms) {
  return ms.sort((a, b) => a - b)[Math.floor(ms.length / 2)].toFixed(3);
}

for (const nombre of reportes) {
  const ruta = 'reportes/' + nombre + '/index.html';
  const actual = informe(readFileSync(ruta, 'utf8'));
  const anterior = base && informe(execFileSync('git', ['show', base + ':' + ruta],
    { encoding:'utf8', maxBuffer:128 * 1024 * 1024 }));
  const { datos, salidas, cambios } = actual;
  assert.match(salidas.hourMatrixTable, /<tbody>/);
  if (anterior) {
    assert.deepEqual(datos, anterior.datos);
    assert.deepEqual(salidas, anterior.salidas);
  }
  let total = 0;
  function probar(id, valores) {
    const antes = [], despues = [];
    for (const valor of valores) {
      if (anterior) antes.push(anterior.cambiar(id, valor));
      despues.push(actual.cambiar(id, valor));
      assert(!cambios.includes('hourMatrixTable'));
      if (id === 'search') assert.deepEqual(cambios.sort(), ['routesTable', 'scatter']);
      if (anterior) assert.deepEqual(salidas, anterior.salidas, id + '=' + valor);
      total++;
    }
    if (anterior && valores.length >= 9) console.log(nombre, id, valores.length, 'eventos, mediana (ms)', mediana(antes), '→', mediana(despues));
  }
  probar('search', ['s', 'sa', 'san', 'sant', 'santa', 'Santa M', 'santa ma', 'sa', ' ', '', 'sin-coincidencias']);
  assert.match(salidas.scatter, /No hay orígenes/);
  assert.match(salidas.routesTable, /No hay rutas/);
  probar('search', ['']);
  probar('config', ['all', ...datos.configOrder, 'all']);
  probar('metric', ['cop', 'pct']);
  probar('hours', [...new Set(datos.matrix.map(fila => fila.horas_logisticas))]);
  probar('comparison', datos.comparisons.map(c => c.key));
  // Buscar un ID real y volver a la vista anterior tras cambiar la selección.
  const fila = datos.routes[0];
  probar('comparison', [fila.comparison_key]);
  probar('hours', [fila.horas_logisticas]);
  probar('config', [fila.configuracion]);
  const tabla = salidas.routesTable;
  probar('search', [' ' + fila.rutasid + ' ']);
  assert(salidas.routesTable.includes('<b>' + fila.rutasid + '</b>'));
  probar('hours', [datos.matrix.find(d => d.horas_logisticas !== fila.horas_logisticas).horas_logisticas, fila.horas_logisticas]);
  probar('search', ['']);
  assert.equal(salidas.routesTable, tabla);
  console.log(nombre, total, 'cambios verificados');
}
