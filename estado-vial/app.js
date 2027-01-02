/* Estado vial · ATIEMPPO. Lee el grafo de Vial Core (Supabase, función pública de solo lectura). */
(function () {
  'use strict';
  var API = 'https://kpdlneddaqvkpwfbqejk.supabase.co/rest/v1/rpc/vial_estado_general_v1';
  // Llave publicable (pública por diseño): solo puede ejecutar la función de lectura del estado vial.
  var KEY = 'sb_publishable_JsIxJw4cAsSDVJA9XLF-hg_oAicXqYW';
  var REFRESH_MS = 5 * 60 * 1000;
  var TZ = 'America/Bogota';
  var CAT = {
    novedad: { label: 'Novedades', one: 'novedad', color: '#c62828' },
    obra: { label: 'Obras', one: 'obra', color: '#e08a00' },
    restriccion: { label: 'Restricciones', one: 'restricción', color: '#3949ab' }
  };
  var ORDER = ['novedad', 'obra', 'restriccion'];
  var state = { data: null, geo: null, cat: 'todas', q: '', map: null, layer: null, lastCut: null, bounded: false };
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function fmt(ts, withDate) {
    if (!ts) return '—';
    var d = new Date(ts);
    if (isNaN(d)) return '—';
    var o = { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true };
    if (withDate !== false) { o.day = 'numeric'; o.month = 'short'; }
    return d.toLocaleString('es-CO', o).replace(/\s+/g, ' ');
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function norm(s) { return (s || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  function call(body) {
    return fetch(API, {
      method: 'POST',
      headers: { 'apikey': KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body || {}), cache: 'no-store'
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function cutLabel(c) {
    if (!c || !c.cut_id) return '—';
    var m = /^(\d{4})-(\d{2})-(\d{2})-(am|md|pm)/.exec(c.cut_id);
    if (!m) return c.cut_id;
    var name = { am: 'mañana', md: 'mediodía (2:00 p. m.)', pm: 'tarde' }[m[4]];
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 17));
    return d.toLocaleDateString('es-CO', { timeZone: TZ, day: 'numeric', month: 'long' }) + ' · ' + name;
  }

  function allItems(d) {
    var out = [];
    (d.corredores || []).forEach(function (c) {
      (c.tramos || []).forEach(function (t) {
        (t.items || []).forEach(function (i) { out.push({ c: c, t: t, i: i }); });
      });
    });
    return out;
  }

  function summary(d) {
    var r = d.resumen || {};
    var n = r.novedades || 0, o = r.obras || 0, s = r.restricciones || 0;
    if (n + o + s === 0) return 'En el corte vigente no hay novedades, obras ni restricciones ubicadas en el grafo vial.';
    var when = d.corte && d.corte.evaluado_en ? ' (evaluado el ' + fmt(d.corte.evaluado_en) + ')' : '';
    var parts = ['El corte vigente de Vial Core' + when + ' registra ' + plural(n, 'novedad', 'novedades') + ', ' +
      plural(o, 'obra', 'obras') + ' y ' + plural(s, 'restricción', 'restricciones') + ' en ' +
      plural(r.corredores || 0, 'corredor', 'corredores') + ' del país.'];
    var tipos = {};
    allItems(d).forEach(function (x) { if (x.i.categoria === 'novedad') tipos[x.i.tipo_label] = (tipos[x.i.tipo_label] || 0) + 1; });
    var tl = Object.keys(tipos).sort(function (a, b) { return tipos[b] - tipos[a]; })
      .map(function (k) { return tipos[k] + ' ' + (tipos[k] === 1 ? k.toLowerCase() : pluralLabel(k)); });
    var topObra = (d.corredores || []).filter(function (c) { return c.obras > 0; })
      .sort(function (a, b) { return b.obras - a.obras; })[0];
    if (tl.length) parts.push('Entre las novedades hay ' + joinEs(tl) + '.');
    if (topObra) parts.push('El corredor con más obras activas es ' + topObra.corredor + ' (' + topObra.obras + ').');
    return parts.join(' ');
  }
  function pluralLabel(k) {
    var m = { 'Accidente': 'accidentes', 'Derrumbe': 'derrumbes', 'Cierre de vía': 'cierres de vía',
      'Paso restringido': 'pasos restringidos', 'Paro o manifestación': 'paros o manifestaciones' };
    return m[k] || k.toLowerCase();
  }
  function joinEs(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }

  function matches(x) {
    if (state.cat !== 'todas' && x.i.categoria !== state.cat) return false;
    if (!state.q) return true;
    var u = x.i.ubicacion || {};
    var hay = norm([x.c.corredor, x.t.tramo, u.municipio, u.departamento, u.codigo_tramo, x.i.descripcion, x.i.tipo_label].join(' '));
    return hay.indexOf(norm(state.q)) !== -1;
  }

  function locText(i) {
    var u = i.ubicacion || {}, p = [];
    if (u.codigo_tramo) p.push('Ruta ' + u.codigo_tramo);
    if (u.pr_inicio != null) p.push(u.pr_fin != null && u.pr_fin !== u.pr_inicio ? 'PR ' + u.pr_inicio + ' a ' + u.pr_fin : 'PR ' + u.pr_inicio);
    else if (u.punto && norm(u.punto) !== norm(u.municipio)) p.push(u.punto);
    if (u.municipio) p.push(cap(u.municipio) + (u.departamento ? ' (' + cap(u.departamento) + ')' : ''));
    return p.join(' · ') || 'Ubicado en el grafo vial';
  }
  function cap(s) { return (s || '').toLowerCase().replace(/(^|[\s(-])([a-záéíóúñ])/g, function (m, a, b) { return a + b.toUpperCase(); }); }

  function itemNode(i) {
    var li = el('li', 'ev-item ev-b-' + i.categoria);
    var head = el('div', 'ev-item-head');
    head.appendChild(el('span', 'ev-tag ev-c-' + i.categoria, i.tipo_label));
    if (i.estado_reportado && i.estado_reportado !== 'con novedad') head.appendChild(el('span', 'ev-state', i.estado_reportado));
    if (i.en_seguimiento) head.appendChild(el('span', 'ev-follow', 'En seguimiento'));
    li.appendChild(head);
    li.appendChild(el('p', 'ev-desc', i.descripcion));
    var dl = el('dl', 'ev-meta');
    [['Ubicación', locText(i)], ['Fuente', i.fuente], ['Último reporte', fmt(i.ultimo_reporte)],
     ['Vigente desde', fmt(i.vigente_desde)]].concat(i.vigente_hasta ? [['Hasta', fmt(i.vigente_hasta)]] : [])
      .forEach(function (kv) { var w = el('div'); w.appendChild(el('dt', null, kv[0])); w.appendChild(el('dd', null, kv[1])); dl.appendChild(w); });
    li.appendChild(dl);
    return li;
  }

  function renderList() {
    var d = state.data, list = $('ev-list');
    list.textContent = '';
    var shown = 0;
    var cs = (d.corredores || []).slice().sort(function (a, b) {
      return (/^Otras vías/.test(a.corredor) ? 1 : 0) - (/^Otras vías/.test(b.corredor) ? 1 : 0);
    });
    cs.forEach(function (c) {
      var tramos = [];
      (c.tramos || []).forEach(function (t) {
        var its = (t.items || []).filter(function (i) { return matches({ c: c, t: t, i: i }); });
        if (its.length) tramos.push({ t: t, its: its });
      });
      if (!tramos.length) return;
      var art = el('article', 'ev-corr');
      var h = el('h3', null, c.corredor);
      var counts = el('p', 'ev-corr-counts');
      ORDER.forEach(function (k) {
        var n = k === 'novedad' ? c.novedades : k === 'obra' ? c.obras : c.restricciones;
        if (n) counts.appendChild(el('span', 'ev-pill ev-c-' + k, plural(n, CAT[k].one, CAT[k].label.toLowerCase())));
      });
      art.appendChild(h); art.appendChild(counts);
      tramos.forEach(function (tt) {
        var sec = el('section', 'ev-tramo');
        sec.appendChild(el('h4', null, tt.t.tramo));
        ORDER.forEach(function (k) {
          var its = tt.its.filter(function (i) { return i.categoria === k; });
          if (!its.length) return;
          sec.appendChild(el('h5', 'ev-cat-h ev-t-' + k, CAT[k].label + ' (' + its.length + ')'));
          var ul = el('ul', 'ev-items');
          its.forEach(function (i) { ul.appendChild(itemNode(i)); shown++; });
          sec.appendChild(ul);
        });
        art.appendChild(sec);
      });
      list.appendChild(art);
    });
    $('ev-status').textContent = shown ? '' : 'No hay registros para el filtro seleccionado.';
  }

  function renderMap() {
    if (!window.L || !state.geo) return;
    if (!state.map) {
      state.map = L.map('ev-map', { scrollWheelZoom: false }).setView([4.6, -74.1], 6);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(state.map);
    }
    if (state.layer) state.layer.remove();
    var feats = (state.geo.features || []).filter(function (f) {
      var p = f.properties || {};
      return matches({ c: { corredor: p.corredor }, t: { tramo: p.tramo }, i: p });
    });
    state.layer = L.geoJSON({ type: 'FeatureCollection', features: feats }, {
      style: function (f) { return { color: (CAT[f.properties.categoria] || CAT.novedad).color, weight: 5, opacity: 0.85 }; },
      pointToLayer: function (f, ll) {
        return L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillOpacity: 0.95,
          fillColor: (CAT[f.properties.categoria] || CAT.novedad).color });
      },
      onEachFeature: function (f, layer) {
        var p = f.properties || {}, box = el('div', 'ev-pop');
        box.appendChild(el('strong', null, p.tipo_label + ' · ' + p.corredor));
        box.appendChild(el('div', null, p.tramo));
        box.appendChild(el('p', null, p.descripcion));
        box.appendChild(el('small', null, p.fuente + ' · último reporte ' + fmt(p.ultimo_reporte)));
        layer.bindPopup(box);
      }
    }).addTo(state.map);
    if (feats.length && (!state.bounded || state.q || state.cat !== 'todas')) {
      try { state.map.fitBounds(state.layer.getBounds(), { padding: [24, 24], maxZoom: 11 }); state.bounded = true; } catch (e) {}
    }
  }

  function renderCounts() {
    var r = state.data.resumen || {};
    $('ev-n-novedad').textContent = r.novedades || 0;
    $('ev-n-obra').textContent = r.obras || 0;
    $('ev-n-restriccion').textContent = r.restricciones || 0;
    $('ev-n-todas').textContent = (r.novedades || 0) + (r.obras || 0) + (r.restricciones || 0);
  }

  function render() {
    if (!state.data) return;
    $('ev-cut').textContent = cutLabel(state.data.corte);
    $('ev-cut-time').textContent = fmt(state.data.corte && state.data.corte.evaluado_en) + ' (hora de Bogotá)';
    $('ev-fetched').textContent = fmt(new Date().toISOString(), false);
    $('ev-summary').textContent = summary(state.data);
    renderCounts(); renderList(); renderMap();
  }

  function load() {
    return Promise.all([call({}), call({ p_formato: 'geojson' }).catch(function () { return null; })])
      .then(function (res) {
        if (!res[0] || res[0].contract !== 'vial_estado_general.v1') throw new Error('contrato');
        state.data = res[0]; state.geo = res[1];
        window.dispatchEvent(new CustomEvent('vial-corte',{detail:{data:state.data,shapes:state.geo}}));
        if (state.lastCut && state.data.corte && state.lastCut !== state.data.corte.cut_id) state.bounded = false;
        state.lastCut = state.data.corte && state.data.corte.cut_id;
        if (document.documentElement.lang === 'en') {
          var cut = state.data.corte || {};
          var parts = /^(\d{4}-\d{2}-\d{2})-(am|md|pm)/.exec(cut.cut_id || '');
          $('ev-cut').textContent = parts ? parts[1] + ' · ' + ({am:'Morning',md:'Midday',pm:'Evening'})[parts[2]] : '—';
          $('ev-cut-time').textContent = cut.evaluado_en ? new Date(cut.evaluado_en).toLocaleString('en-US',{timeZone:TZ}) + ' Bogotá' : '—';
          $('ev-fetched').textContent = new Date().toLocaleString('en-US');
          return;
        }
        render();
      })
      .catch(function () {
        if (!state.data) {
          if (!$('ev-summary')) { $('ev-cut').textContent='Unavailable'; $('v-tipo').textContent='Could not load road reports. Please try again later.'; return; }
          $('ev-summary').textContent = 'No fue posible cargar el estado vial en este momento. Intente de nuevo en unos minutos.';
          $('ev-status').textContent = 'Sin conexión con el grafo vial.';
        }
      });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.ev-chip'), function (b) {
      b.addEventListener('click', function () {
        state.cat = b.getAttribute('data-cat');
        Array.prototype.forEach.call(document.querySelectorAll('.ev-chip'), function (x) {
          x.classList.toggle('is-active', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        if (state.data) { renderList(); renderMap(); }
      });
    });
    var t;
    if ($('ev-q')) $('ev-q').addEventListener('input', function (e) {
      clearTimeout(t);
      t = setTimeout(function () { state.q = e.target.value.trim(); if (state.data) { renderList(); renderMap(); } }, 200);
    });
    load();
    setInterval(function () { if (!document.hidden) load(); }, REFRESH_MS);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
