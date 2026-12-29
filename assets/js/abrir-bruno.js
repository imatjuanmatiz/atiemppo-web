---
layout: null
sitemap: false
---
/* No se descarga el motor ni el extracto antes de abrir. */
(() => {
  {% include bruno/descarga.js %}
  const b = document.querySelector('[data-preguntar-bruno]');
  if (!b) return;
  const label = b.querySelector('span');
  const idle = label.textContent;
  let loading = false, adelanto;
  b.hidden = false;
  function ready() {
    adelanto = null;
    b.removeEventListener('click', load);
    label.textContent = idle;
    b.removeAttribute('aria-busy');
  }
  function error() {
    adelanto?.cancelar();
    adelanto = null;
    loading = false;
    b.removeAttribute('aria-busy');
    label.textContent = 'Reintentar con Bruno';
  }
  function load() {
    if (loading) return;
    loading = true;
    label.textContent = 'Abriendo a Bruno…';
    b.setAttribute('aria-busy', 'true');
    const script = document.createElement('script');
    const revision = document.querySelector('[data-bruno-edicion]')?.dataset.brunoEdicion;
    const recursos = recursosBruno(revision);
    adelanto = recursos.descargar(recursos.lugares[0]);
    script.src = '/assets/js/bruno-reportes.js?v=10';
    script.onerror = error;
    script.onload = () => {
      if (typeof window.iniciarBrunoReportes !== 'function') return error();
      window.iniciarBrunoReportes(b, adelanto).then(ready, error);
    };
    document.head.append(script);
  }
  b.addEventListener('click', load);
  if (window.location.hash === '#bruno') load();
})();
