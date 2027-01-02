// Un único formulario. El enlace de cada servicio mantiene su propio mensaje de WhatsApp.
(() => {
  'use strict';
  const form = document.querySelector('#contactForm');
  if (!form) return;
  const en = document.documentElement.lang === 'en';
  const selector = form.querySelector('#contact-service');
  const field = form.querySelector('#contact-message');
  const question = form.querySelector('label[for="contact-message"]');
  const submit = form.querySelector('button[type=submit]');
  const status = form.querySelector('.form-note');
  const originalNote = status.textContent;
  const title = document.querySelector('#at-interest');
  const generalTitle = title.textContent;
  const shell = document.querySelector('.at-form-shell');
  const slot = document.querySelector('.at-form-slot');
  const box = document.querySelector('.at-contact-box');
  const close = shell.querySelector('.at-dismiss');
  const lang = document.querySelector('.global-language');
  const langBase = lang?.href;
  const chat = document.querySelectorAll('[data-chat-current]');
  const general = chat[0]?.href;
  const sicetac = document.querySelector('[data-chat-service="sicetac"]')?.href;
  const choices = Array.from(selector.options);
  const standalone = location.protocol === 'file:';
  const embedded = location.protocol === 'about:';
  const draft = new Map();
  let active = '', caller, ownsEntry = false;
  const aliases = new Map([
    ...['sesion-individual','capacitacion-directivos','acompanamiento-ia','conferencias'].map(k=>[k,'taller-equipo']),
    ['sesion-red','sicetac'],['estado-vial','vial-core'],['atica','agentes'],
    ['profe-bruno','sesion-individual'],['sesion-gerentes','capacitacion-directivos'],
    ['curso-personal','acompanamiento-ia'],['conferencia-datos','conferencias'],
    ['cotizador','agentes'],['descubre-ia','taller-equipo'],
    ...['cuenta-gratuita-atica','base-sicetac','indice-red','api-sicetac'].map(k => [k,'sesion-red']),
    ...['consultoria-mercado','consultoria-red','consultoria-costos','consultoria-operacion',
        'consultoria-politica','estrategia-ia'].map(k => [k,'consultoria'])
  ]);
  function sync(value) {
    const first = aliases.get(value) || value; const id = aliases.get(first) || first;
    const option = choices.find(o => o.value === id) || choices[0];
    if (option.value !== active) {
      draft.set(active, field.value);
      field.value = draft.get(option.value) || '';
    }
    active = selector.value = option.value;
    title.textContent = active ? option.textContent : generalTitle;
    question.textContent = option.dataset.question;
    submit.textContent = option.dataset.send;
    status.textContent = originalNote;
    chat.forEach(a => {
      if (!a.dataset.label) a.dataset.label = a.textContent;
      a.textContent = a.dataset.label;
      if (active === 'sicetac' && sicetac) {
        a.href = sicetac;
        a.textContent = en ? 'Check SICETAC on WhatsApp ↗' : 'Consultar SICETAC por WhatsApp ↗';
        return;
      }
      const url = new URL(general);
      url.searchParams.set('text', option.dataset.whatsapp);
      a.href = url.href;
    });
    if (langBase && !embedded) {
      const translation = new URL(langBase);
      if (active) translation.searchParams.set('servicio', active);
      translation.hash = active || box.open || location.hash.startsWith('#contacto') ? 'contacto' : '';
      lang.href = translation.href;
    }
  }
  function updateURL(mode, inContact) {
    if (embedded) return;
    const url = new URL(location.href);
    if (!standalone) {
      if (active) url.searchParams.set('servicio', active);
      else url.searchParams.delete('servicio');
    }
    url.hash = inContact ? 'contacto' + (standalone && active ? '?servicio=' + active : '') : '';
    try {
      history[mode + 'State']({ ...history.state, atForm: inContact && ownsEntry }, '', url);
    } catch (_) { /* La selección también funciona en lectores de archivos sin historial. */ }
  }
  function show(trigger) {
    if (trigger) caller = trigger;
    if (typeof box.showModal === 'function') {
      if (!box.open) {
        box.append(shell);
        close.hidden = false;
        box.showModal();
      }
      box.scrollTop = 0;
    } else {
      shell.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    selector.focus({ preventScroll: true });
  }
  function hide() {
    if (!box.open) return;
    box.close();
    close.hidden = true;
    slot.append(shell);
    caller?.focus({ preventScroll: true });
    caller = null;
  }
  function dismiss() {
    hide();
    if (ownsEntry && !embedded && history.state?.atForm) {
      history.back();
    } else if (!embedded) {
      sync('');
      updateURL('replace', false);
      sync('');
    }
    ownsEntry = false;
  }
  function restore() {
    const query = new URLSearchParams(location.search);
    const hash = location.hash.split('?');
    const local = new URLSearchParams(hash[1]);
    ownsEntry = Boolean(history.state?.atForm);
    const open = hash[0] === '#contacto' || (query.has('servicio') && !location.hash);
    if (!open) hide();
    sync(local.get('servicio') ?? query.get('servicio') ?? '');
    if (open) show();
  }
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href="#contacto"]');
    if (!a || event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    sync(a.dataset.selectService || '');
    ownsEntry = true;
    updateURL('push', true);
    show(a);
  });
  close.addEventListener('click', dismiss);
  box.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  box.addEventListener('click', e => { if (e.target === box) dismiss(); });
  selector.addEventListener('change', () => {
    sync(selector.value);
    updateURL('replace', true);
  });
  window.addEventListener('popstate',restore);
  // Solo se añade el servicio al mensaje que recibe el formulario, nunca al texto del usuario.
  form.addEventListener('formdata', event => {
    if (typeof window.atiemppoContactOrigin === 'function') event.formData.set('origen',window.atiemppoContactOrigin());
    if (active) event.formData.set('mensaje', (en ? 'Service: ' : 'Servicio: ') + title.textContent + '\n\n' + (event.formData.get('mensaje') || ''));
  });
  if (form.dataset.googleScriptUrl) form.action = form.dataset.googleScriptUrl;
  form.querySelector('[name="user_agent"]').value = navigator.userAgent || '';
  form.addEventListener('submit', event => {
    if (event.defaultPrevented) return;
    if (submit.disabled) { event.preventDefault(); return; }
    submit.disabled = true;
    submit.textContent = en ? 'Sending…' : 'Enviando…';
  });
  window.addEventListener('pageshow', e => {
    if (e.persisted) { submit.disabled = false; sync(selector.value); }
  });
  restore();
})();
