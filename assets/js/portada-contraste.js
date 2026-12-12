// ATIEMPPO · La portada usa los textos y eventos de la página que la contiene.
(() => {
  'use strict';
  const home = document.querySelector('.at-contrast .home-2027');
  if (!home) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Conservar el botón y su menú nativos. Sacarlos de encima del contenido.
  const dock = document.querySelector('.bruno-menu--floating');
  const header = document.querySelector('.global-header-inner');
  if (dock && header) {
    dock.classList.replace('bruno-menu--floating', 'at-chat');
    const button = dock.querySelector('button');
    button.title = button.getAttribute('aria-label');
    header.append(dock);
  }

  const stage = home.querySelector('.bruno-stage');
  const open = stage?.querySelector('.bruno-launch');
  const demo = stage?.querySelector('[data-bruno-demo]');
  const close = demo?.querySelector('.bruno-close');
  const tabs = Array.from(demo?.querySelectorAll('[role=tab]') || []);
  const active = () => tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
  function syncTabs() {
    tabs.forEach(tab => tab.tabIndex = tab === active() ? 0 : -1);
  }
  function toggleDemo(expanded) {
    open.setAttribute('aria-expanded', String(expanded));
    open.hidden = expanded;
    demo.hidden = !expanded;
    const target = expanded ? active() : open;
    target.focus({ preventScroll: true });
    const rect = stage.getBoundingClientRect();
    if (rect.top < (header?.offsetHeight || 74) || rect.bottom > window.innerHeight) {
      stage.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  }
  if (open && close && tabs.length) {
    demo.hidden = true;
    open.hidden = close.hidden = false;
    open.addEventListener('click', () => toggleDemo(true));
    close.addEventListener('click', () => toggleDemo(false));
    demo.addEventListener('keydown', event => {
      if (event.key === 'Escape') toggleDemo(false);
    });
    // Reutilizar el cambio de panel y los eventos de home-2027.js.
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', syncTabs);
      tab.addEventListener('keydown', event => {
        const indices = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
        if (!(event.key in indices)) return;
        event.preventDefault();
        const next = tabs[(indices[event.key] + tabs.length) % tabs.length];
        next.focus({ preventScroll: true });
        next.click();
      });
    });
    syncTabs();
  }

  // Mantener los pasos legibles sin JS y desplegables de forma independiente con JS.
  home.querySelectorAll('.h27-step-card').forEach((card, i) => {
    const title = card.querySelector('h3');
    const copy = card.querySelector('p:last-child');
    const num = card.querySelector('.h27-step-num');
    if (!title || !copy || !num) return;
    const trigger = document.createElement('button');
    trigger.type = 'button';
    copy.id = 'at-step-' + i;
    trigger.setAttribute('aria-controls', copy.id);
    trigger.append(num, ...title.childNodes);
    title.append(trigger);
    const show = expanded => {
      copy.hidden = !expanded;
      trigger.setAttribute('aria-expanded', String(expanded));
    };
    show(i === 0);
    trigger.addEventListener('click', () => show(copy.hidden));
  });

  const table = home.querySelector('.h27-compare-wrap');
  if (table) {
    table.tabIndex = 0;
    table.setAttribute('role', 'region');
    table.setAttribute('aria-label', table.querySelector('caption').textContent);
  }

  // Los bloques son visibles desde el primer render. Solo animar los que van entrando.
  if ('IntersectionObserver' in window && !reduced.matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('at-arrive');
        reveal.unobserve(entry.target);
      }
    });
    home.querySelectorAll('.h27-section-head, .h27-path-card, .h27-workshop-media, .h27-kg-visual, .h27-eco-feature, .h27-member-photo, .h27-post-card').forEach(el => reveal.observe(el));
  }
})();
