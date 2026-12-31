'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');

const raiz = path.resolve(__dirname, '../..');
const version = '41507385098475a8acbc2e0693e67c7e0426c079';
const app = 'en/novedades-en-vias/app.js';
const fuente = 'novedades-en-vias/estado_vial.json';
const sha = texto => createHash('sha256').update(texto).digest('hex');
const leer = nombre => fs.readFileSync(path.join(__dirname, nombre), 'utf8');
function git(commit, archivo) {
  assert.match(commit, /^[a-f0-9]{40}$/);
  return execFileSync('git', ['show', commit + ':' + archivo], {
    cwd: raiz, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, GIT_NO_LAZY_FETCH: '1' }
  });
}

function tabla(archivo) {
  const [campos, ...filas] = leer(archivo).trimEnd().split(/\r?\n/);
  const nombres = campos.split('\t');
  return filas.map(linea => {
    const columnas = linea.split('\t');
    assert.equal(columnas.length, nombres.length, archivo);
    return Object.fromEntries(nombres.map((nombre, i) => [nombre, columnas[i]]));
  });
}

// Ejecutar render() con los cortes completos. No se llama loadState() ni se permite fetch.
function visor(codigo) {
  const nodos = new Map();
  function elemento(id) {
    if (!nodos.has(id)) nodos.set(id, {});
    return nodos.get(id);
  }
  assert.match(codigo, /loadState\(\);\s*$/);
  const contexto = vm.createContext({ document: { getElementById: elemento } });
  vm.runInContext(codigo.replace(/loadState\(\);\s*$/, ''), contexto, { timeout: 2000 });
  const cache = new Map();
  return ({ commit, evento }) => {
    if (!cache.has(commit)) {
      const corte = JSON.parse(git(commit, fuente));
      assert.ok(!corte.listado?.length, 'El listado editorial suplanta el semáforo');
      const eventos = [...corte.eventos_confirmados || [], ...corte.eventos_vigilancia || []];
      const ids = eventos.map(e => e.id);
      assert.equal(new Set(ids).size, ids.length, 'ID repetido en el corte ' + commit);
      nodos.clear();
      contexto.entrada = structuredClone(corte);
      const listado = vm.runInContext('state=entrada; render(); fallbackListado()', contexto, { timeout: 2000 });
      const html = elemento('listado-table').innerHTML;
      const iconos = Array.from(html.matchAll(/<td class="icon-cell">([^<]*)<\/td>/g), m => m[1]);
      assert.equal(iconos.length, eventos.length, corte.cut_id);
      const salidas = new Map();
      eventos.forEach((e, i) => {
        assert.equal(listado[i].estado, e.resumen);
        assert.equal(iconos[i], listado[i].icono);
        assert.ok(['🔴', '🟠'].includes(iconos[i]), 'Color desconocido');
        salidas.set(e.id, { evento: e, corte: corte.cut_id, hora: corte.hora, rojo: Number(iconos[i] === '🔴') });
      });
      cache.set(commit, salidas);
    }
    const salida = cache.get(commit).get(evento);
    assert.ok(salida, 'No existe el evento en el corte ' + commit);
    return salida;
  };
}

function tasa(k, n) {
  if (!n) return { k, n, p: null, ic95: null };
  const z = 1.959963984540054;
  const p = k / n, den = 1 + z * z / n;
  const c = (p + z * z / (2 * n)) / den;
  const d = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den;
  return { k, n, p, ic95: [Math.max(0, c - d), Math.min(1, c + d)] };
}

function medir(filas, campo) {
  const matriz = { VP: 0, VN: 0, FN: 0, FP: 0 };
  for (const f of filas) {
    const real = f.esperado, pred = f[campo];
    assert.ok([0, 1].includes(real) && [0, 1].includes(pred), 'Etiqueta inválida en ' + f.id);
    matriz[(real === pred ? 'V' : 'F') + (pred ? 'P' : 'N')]++;
  }
  const { VP, VN, FN, FP } = matriz;
  return { ...matriz, aciertos: tasa(VP + VN, filas.length), perdidos: tasa(FN, VP + FN), colados: tasa(FP, VN + FP) };
}

function cargar() {
  const casos = tabla('casos.tsv');
  const vistos = new Set(), grupos = new Map(), textos = new Set();
  const base = visor(git(version, app));
  const piloto = tabla('exploracion.tsv');
  assert.equal(piloto.length, 40);
  for (const p of piloto) assert.equal(base(p).rojo, Number(p.visto), p.n);
  const iniciales = new Set(piloto.map(p => p.evento));
  assert.equal(iniciales.size, 40);
  const filas = casos.map((f, i) => {
    assert.equal(f.id, 'V' + String(i + 1).padStart(3, '0'));
    assert.ok(f.familia && f.motivo && ['ajuste', 'reserva'].includes(f.parte));
    assert.ok(!vistos.has(f.evento), f.id);
    vistos.add(f.evento);
    if (f.parte === 'reserva') assert.ok(!iniciales.has(f.evento));
    assert.equal(grupos.get(f.familia) || f.parte, f.parte, 'Familia compartida ' + f.familia);
    grupos.set(f.familia, f.parte);
    for (const k of ['esperado', 'duda', 'a', 'b']) {
      assert.match(f[k], /^[01]$/);
      f[k] = Number(f[k]);
    }
    assert.ok(f.duda || f.a === f.b && f.b === f.esperado);
    const entrada = base(f);
    assert.equal(entrada.corte, f.corte);
    const s = entrada.evento.resumen.toLowerCase().replace(/[^\p{L}0-9]/gu, '');
    assert.ok(s && !textos.has(s), f.id + ' duplicado');
    textos.add(s);
    return { ...f, entrada, base: entrada.rojo };
  });
  assert.equal(filas.length, 100);
  assert.equal(filas.filter(f => f.parte === 'reserva').length, 25);
  return filas;
}

module.exports = { raiz, version, app, leer, sha, visor, tasa, medir, cargar };
