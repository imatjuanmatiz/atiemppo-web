(() => {
  'use strict';
  const form = document.getElementById('pf-form');
  if (!form || !window.fetch) return;
  const btn = form.querySelector('button[type="submit"]');
  const status = document.getElementById('pf-mensaje');
  const feedback = document.getElementById('pf-alternativa');
  const fields = form.elements;
  let start = Date.now();
  function label() {
    btn.textContent = fields.ruta.value === 'ambas' ? 'Recibir los dos PDF por correo' : 'Recibir el PDF por correo';
  }
  function notice(message, type) {
    status.dataset.kind = type;
    status.textContent = message;
    status.focus();
    feedback.hidden = type !== 'error';
  }
  form.hidden = false;
  feedback.hidden = true;
  fields.ruta.addEventListener('change', label);
  label();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (btn.disabled) return;
    if (!/^[\p{L}][\p{L}\p{M} .’'-]{1,79}$/u.test(fields.nombre.value.trim())) {
      notice('Escribe tu nombre usando letras y espacios.', 'error');
      fields.nombre.focus();
      return;
    }
    const data = new URLSearchParams(new FormData(form));
    const scope = data.get('ruta');
    const source = typeof window.atiemppoContactOrigin === 'function' ? window.atiemppoContactOrigin() : 'atiemppo.com' + location.pathname;
    data.set('origen',source);
    data.set('tiempo',String(Date.now()-start));
    status.textContent = '';
    feedback.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(form.action, {method:'POST',body:data,credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
      if (!res.ok) throw Error('Respuesta no disponible');
      const result = await res.json();
      if (result.status === 'enviado') {
        form.hidden = true;
        notice((scope === 'ambas' ? 'Te enviamos las dos propuestas' : 'Te enviamos la propuesta') + ' a ' + data.get('email').trim() + '. Si en unos minutos no ves el correo, revisa la carpeta de correo no deseado.', 'ok');
        form.reset();
        if (typeof window.gtag === 'function') window.gtag('event','ficha_enviada',{ruta:scope,page_path:location.pathname});
      } else if (result.status === 'reciente') {
        notice('Ya enviamos una propuesta a ese correo en los últimos 30 minutos. Revisa tu bandeja y el correo no deseado. Si necesitas ayuda, escríbenos.', 'error');
      } else if (result.status === 'datos') {
        start = Date.now();
        notice('Revisa tu nombre, el correo completo y la autorización de envío. Luego vuelve a intentarlo.', 'error');
      } else if (result.status === 'ocupado') {
        notice('En este momento el servicio está ocupado. Puedes escribirnos directamente o volver a intentarlo más tarde.', 'error');
      } else throw Error('Envío sin confirmar');
    } catch {
      notice('No pudimos confirmar el envío. Revisa tu correo antes de intentarlo de nuevo o escríbenos directamente.', 'error');
    } finally {
      clearTimeout(timeout);
      btn.disabled = false;
      label();
    }
  });
})();
