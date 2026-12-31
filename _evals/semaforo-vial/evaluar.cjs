'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { raiz, app, version, leer, sha, visor, medir, cargar, tasa } = require('./motor.cjs');
const { revisar, puntos } = require('./propuesta.cjs');

function comprobar(filas, campo, referencia) {
  const perdidos = filas.filter(f => f[referencia] === f.esperado && f[campo] !== f.esperado);
  return perdidos.map(f => [f.parte, campo, f.id, f.esperado ? 'FN' : 'FP'].join(' '));
}

function control(filas) {
  return [
    ...comprobar(filas, 'actual', 'base'),
    ...comprobar(filas, 'propuesta', 'base'),
    ...comprobar(filas, 'propuesta', 'congelada'),
  ];
}

function ejecutar(codigo) {
  const base = JSON.parse(leer('base.json'));
  const cierre = JSON.parse(leer('reserva.json'));
  assert.equal(base.version, version);
  assert.equal(base.casos, sha(leer('casos.tsv')), 'Cambió el conjunto. Versionar antes de comparar.');
  assert.equal(base.exploracion, sha(leer('exploracion.tsv')));
  const filas = cargar();
  const actual = visor(codigo);
  assert.equal(base.referencia, filas.map(f => f.base).join(''));
  assert.match(cierre.propuesta, /^[01]{100}$/);
  assert.match(cierre.revision, /^[01]{100}$/);
  const original = sha(leer('propuesta.cjs')) === cierre.sha256;
  for (const [i, f] of filas.entries()) {
    const salida = actual(f);
    f.actual = salida.rojo;
    f.revision = revisar(salida.evento, f.actual);
    f.propuesta = puntos(salida.evento, f.revision);
    f.congelada = Number(cierre.propuesta[i]);
    if (original && f.base === f.actual) {
      assert.equal(f.revision, Number(cierre.revision[i]), f.id);
      assert.equal(f.propuesta, f.congelada, f.id);
    }
  }
  const resumen = {};
  const ajuste = new Set(filas.filter(f => f.parte === 'ajuste').map(f => f.corte));
  const compartidos = filas.filter(f => f.parte === 'reserva' && ajuste.has(f.corte));
  const diseno = {
    cortes: new Set(filas.map(f => f.corte)).size,
    cortesCompartidos: new Set(compartidos.map(f => f.corte)).size,
    casosReservaConCorteCompartido: compartidos.length
  };
  for (const parte of ['ajuste', 'reserva', 'total']) {
    const s = filas.filter(f => parte === 'total' || f.parte === parte);
    const comparar = g => Object.fromEntries(['base', 'actual', 'revision', 'propuesta'].map(k => [k, medir(g, k)]));
    const puntajes = comparar(s);
    assert.deepEqual(puntajes.base, base[parte], 'La referencia no se reproduce en ' + parte);
    const sinDudas = s.filter(f => f.duda_a === '0' && f.duda_b === '0');
    resumen[parte] = {
      casos: s.length, familias: new Set(s.map(f => f.familia)).size,
      acuerdo: tasa(s.filter(f => f.a === f.b).length, s.length),
      prioritarios: s.filter(f => f.duda).map(f => f.id),
      puntajes, sinDudas: comparar(sinDudas),
      corrige: s.filter(f => f.base !== f.esperado && f.propuesta === f.esperado).map(f => f.id),
      empeora: s.filter(f => f.base === f.esperado && f.propuesta !== f.esperado).map(f => f.id),
      fallosBase: s.filter(f => f.base !== f.esperado).map(f => f.id),
      fallosPropuesta: s.filter(f => f.propuesta !== f.esperado).map(f => f.id)
    };
  }
  const casos = filas.map(({id, parte, esperado, base, actual, revision, propuesta, duda}) =>
    ({id, parte, esperado, base, actual, revision, propuesta, duda}));
  return { version, diseno, propuestaOriginal: original, resumen, regresiones: control(filas), casos };
}

function formato(t) {
  if (!t.n) return 'sin denominador';
  const pct = x => (100 * x).toFixed(1).replace('.', ',');
  return t.k + '/' + t.n + ' · ' + pct(t.p) + '% [' + t.ic95.map(pct).join('–') + ']';
}

function informe(resultado) {
  console.log('Semáforo vial EN · evidencia histórica · IC 95 % de Wilson');
  for (const [parte, r] of Object.entries(resultado.resumen)) {
    console.log('\n' + parte + ' · ' + r.casos + ' casos, ' + r.familias + ' familias');
    for (const [campo, s] of Object.entries(r.puntajes)) {
      console.log(campo.padEnd(10), 'Aciertos', formato(s.aciertos), '| FN', formato(s.perdidos), '| FP', formato(s.colados));
    }
    console.log('Sin dudas de ningún revisor · base', formato(r.sinDudas.base.aciertos), '· propuesta', formato(r.sinDudas.propuesta.aciertos));
    console.log('Corrige', r.corrige.length, '· empeora', r.empeora.length, '· errores restantes', r.fallosPropuesta.join(', ') || 'ninguno');
  }
  const { cortes, cortesCompartidos, casosReservaConCorteCompartido } = resultado.diseno;
  console.log('\nReserva por familia ·', cortes, 'cortes únicos ·', cortesCompartidos, 'compartidos con ajuste en', casosReservaConCorteCompartido, 'casos reservados.');
  const total = resultado.resumen.total;
  console.log('\nAcuerdo entre anotadores IA', formato(total.acuerdo), '· revisión prioritaria', total.prioritarios.join(', '));
  console.log('La prueba mide el color del texto archivado. No autoriza conclusiones sobre el estado de una vía.');
  console.log(resultado.regresiones.length ? 'Regresiones\n' + resultado.regresiones.join('\n') : 'Sin regresiones frente a las referencias guardadas.');
}

if (require.main === module) {
  try {
    const opciones = process.argv.slice(2);
    assert.ok(opciones.every(x => ['--json', '--autoprueba'].includes(x)), 'Usar --json o --autoprueba');
    const codigo = fs.readFileSync(path.join(raiz, app), 'utf8');
    const resultado = ejecutar(codigo);
    if (opciones.includes('--autoprueba')) require('./pruebas.cjs')(resultado, { comprobar, control });
    if (opciones.includes('--json')) console.log(JSON.stringify(resultado, null, 2));
    else informe(resultado);
    if (resultado.regresiones.length) process.exitCode = 1;
  } catch (e) {
    console.error('No se pudo validar el eval. Se requiere el historial Git completo y Node 20 o posterior.');
    console.error(e.message);
    process.exitCode = 2;
  }
}
module.exports = { ejecutar, comprobar, control };
