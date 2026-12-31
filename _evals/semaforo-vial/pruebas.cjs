'use strict';
const assert = require('node:assert/strict');
const { medir, tasa } = require('./motor.cjs');

module.exports = (resultado, { comprobar, control }) => {
  const s = medir([[0,0],[1,1],[0,1],[1,0]].map(([esperado, pred]) => ({esperado,pred})), 'pred');
  assert.deepEqual([s.VP,s.VN,s.FP,s.FN], [1,1,1,1]);
  assert.deepEqual(tasa(0,0), { k: 0, n: 0, p: null, ic95: null });
  assert.ok(Math.abs(tasa(0,3).ic95[1] - 0.5614970317550454) < 1e-10);
  assert.throws(() => medir([{esperado: 0, pred: null}], 'pred'));
  // Alterar en memoria un acierto de cada color en cada parte.
  for (const parte of ['ajuste','reserva']) {
    for (const esperado of [0,1]) {
      const caso = resultado.casos.find(f => f.parte === parte && f.esperado === esperado && f.base === esperado);
      assert.ok(caso);
      const original = { ...caso, actual: esperado, propuesta: esperado, congelada: esperado };
      assert.deepEqual(control([original]), []);
      for (const campo of ['actual','propuesta']) {
        const cambio = { ...original, [campo]: 1 - esperado };
        assert.deepEqual(comprobar([cambio], campo, 'base'), [[parte, campo, caso.id, esperado ? 'FN' : 'FP'].join(' ')]);
        assert.ok(control([cambio]).length);
      }
    }
  }
  const reparado = resultado.casos.find(f => f.esperado !== f.base);
  assert.ok(control([{...reparado, congelada: reparado.esperado, propuesta: reparado.base}]).length);
  console.error('Autoprueba correcta · matriz, intervalos, datos inválidos y regresiones de ambos colores en las dos partes.');
};
