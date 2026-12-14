/* No se descarga el motor ni el extracto antes de abrir. */
(() => {
  const b = document.querySelector('[data-preguntar-bruno]');
  if (!b) return;
  const label = b.querySelector('span');
  const idle = label.textContent;
  let loading = false;
  b.hidden = false;
  function ready() {
    b.removeEventListener('click', load);
    label.textContent = idle;
    b.removeAttribute('aria-busy');
  }
  function error() {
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
    script.src = '/assets/js/bruno-reportes.js?v=3';
    script.onerror = error;
    script.onload = () => {
      if (typeof window.iniciarBrunoReportes !== 'function') return error();
      window.iniciarBrunoReportes(b).then(ready, error);
    };
    document.head.append(script);
  }
  b.addEventListener('click', load);
  if (window.location.hash === '#bruno') load();
})();
