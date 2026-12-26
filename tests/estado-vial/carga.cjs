// Sin red. Reproduce la carga inicial, el temporizador y los cambios de pestaña.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { setImmediate: flush } = require('node:timers/promises');
const source = readFileSync('estado-vial/app.js', 'utf8');

function page({ map = true, hidden = false } = {}) {
  const timers = new Map(), requests = [], nodes = {};
  let refresh, visibility, layers = 0;
  const document = {
    hidden, readyState: 'complete',
    getElementById: id => nodes[id] ??= { addEventListener() {} },
    querySelectorAll: () => [],
    addEventListener(name, fn) {
      assert.equal(name, 'visibilitychange');
      visibility = fn;
    }
  };
  const L = map && {
    map: () => ({ setView: () => ({}) }),
    tileLayer: () => ({ addTo() {} }),
    geoJSON: () => ({ addTo() { layers++; return { remove() { layers--; } }; } })
  };
  runInNewContext(source, {
    document, window: { L }, L, AbortController,
    setInterval(fn, ms) { assert.equal(ms, 300000); refresh = fn; },
    setTimeout(fn, ms) { assert(ms > 0 && ms < 300000); timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    fetch(url, { body, signal }) {
      return new Promise((resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('timeout')));
        requests.push({
          body: JSON.parse(body), signal,
          reply: json => resolve({ok: true, json: async () => json}),
          fail: () => reject(new Error('offline'))
        });
      });
    }
  });
  return {
    requests, nodes, timers, refresh, get layers() { return layers; },
    show(visible) { document.hidden = !visible; visibility(); }
  };
}

(async () => {
  const data = { contract: 'vial_estado_general.v1', resumen: { obras: 3 } };
  const app = page();
  app.show(false);
  app.refresh();
  app.show(true);
  app.refresh();
  assert.deepEqual(app.requests.map(r => r.body), [{}, {p_formato: 'geojson'}]);
  app.requests[0].reply(data);
  await flush();
  app.refresh();
  assert.equal(app.requests.length, 2);
  app.requests[1].reply({features: []});
  await flush();
  assert.equal(app.nodes['ev-n-obra'].textContent, 3);
  assert.equal(app.layers, 1);
  assert.equal(app.timers.size, 0);
  app.show(false);
  app.refresh();
  assert.equal(app.requests.length, 2);
  app.show(true);
  assert.equal(app.requests.length, 4);
  app.requests[2].fail();
  await flush();
  assert(app.requests[3].signal.aborted);
  assert.equal(app.timers.size, 0);
  app.refresh();
  assert.equal(app.requests.length, 6);
  assert.equal(app.timers.size, 1);
  [...app.timers.keys()][0]();
  await flush();
  assert(app.requests[4].signal.aborted);
  app.refresh();
  assert.equal(app.requests.length, 8);
  app.requests[6].reply({...data, resumen: { obras: 5 }});
  app.requests[7].fail();
  await flush();
  assert.equal(app.nodes['ev-n-obra'].textContent, 5);
  assert.equal(app.layers, 0);
  const list = page({ map: false, hidden: true });
  assert.equal(list.requests.length, 0);
  list.show(true);
  assert.deepEqual(list.requests.map(r => r.body), [{}]);
  list.requests[0].reply(data);
  await flush();
  assert.equal(list.nodes['ev-n-obra'].textContent, 3);
  console.log('Carga, concurrencia, pestañas, mapa opcional y recuperación verificados.');
})();
