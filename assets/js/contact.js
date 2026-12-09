(function () {
  "use strict";
  var form = document.getElementById("contactForm");
  if (!form) return;
  var en = document.documentElement.lang === "en";
  var service = form.querySelector('[name="servicio"]');
  var message = form.querySelector('[name="mensaje"]');
  var help = document.getElementById("contact-message-help");
  var submitButton = form.querySelector('button[type="submit"]');
  var defaultSubmitLabel = submitButton ? submitButton.textContent : "";
  var origin = form.querySelector('[name="origen"]');
  if (origin && typeof window.atiemppoContactOrigin === "function") origin.value = window.atiemppoContactOrigin();

  var legacyMap = {
    "consultoria-mercado": "consultoria",
    "consultoria-red": "consultoria",
    "consultoria-costos": "consultoria",
    "consultoria-operacion": "consultoria",
    "consultoria-politica": "consultoria",
    "cuenta-gratuita-atica": "sesion-red",
    "base-sicetac": "sesion-red",
    "indice-red": "sesion-red",
    "api-sicetac": "sesion-red",
    "cotizador": "agentes",
    "profe-bruno": "taller-equipo",
    "sesion-gerentes": "taller-equipo",
    "conferencia-datos": "conferencias",
    "descubre-ia": "taller-equipo",
    "curso-personal": "acompanamiento-ia",
    "estrategia-ia": "consultoria",
    "reportes-vivos": "consultoria"
  };

  var brunoLinks = [];
  var inline = typeof form.dataset.contactInline !== "undefined";
  var brunoAnchors = inline ? [] : document.querySelectorAll("[data-bruno-menu] a[href]");
  Array.prototype.forEach.call(brunoAnchors, function (link) {
    var href = link.href;
    if (!href) return;
    try {
      if (new URL(href).hostname !== "wa.me") return;
    } catch (error) {
      return;
    }
    brunoLinks.push({ link: link, href: href });
  });

  form.addEventListener("formdata", function (event) {
    if (typeof window.atiemppoContactOrigin === "function") event.formData.set("origen", window.atiemppoContactOrigin());
    if (!service || !service.value) return;
    var label = service.options[service.selectedIndex].text;
    event.formData.set("mensaje", (en ? "Service: " : "Servicio: ") + label + "\n\n" + (event.formData.get("mensaje") || ""));
  });

  var hints = en ? {
    "taller-equipo": "How many people are on the team and what daily tasks would you like to practise?",
    "consultoria": "What decision, cost, network or operational question do you want to accelerate?",
    "agentes": "Which recurring task and data sources should the agent handle?",
    "conferencias": "Who is the audience, and do you have a target date or city?",
    "sesion-red": "Which routes, SICETAC references or transport indicators do you need?",
    "acompanamiento-ia": "What does your team do today and what skills do you want to build?"
  } : {
    "taller-equipo": "¿Cuántas personas participarían y qué tareas del día a día quieren trabajar?",
    "consultoria": "¿Qué pregunta de costos, red, mercado u operación quieres acelerar con IA?",
    "agentes": "¿Qué proceso repetitivo y qué fuentes de datos quieres resolver con un agente propio?",
    "conferencias": "¿Para quién es el evento? Si ya tienes fecha, ciudad o modalidad, inclúyelas.",
    "sesion-red": "¿Qué rutas, referencias SICETAC o análisis de red necesitas revisar?",
    "acompanamiento-ia": "¿Qué hace tu equipo hoy y qué capacidades en IA y datos quieren fortalecer?"
  };

  var requestLabels = en ? {
    "taller-equipo": "Request Workshop + Bruno proposal",
    "consultoria": "Request AI-Accelerated Consulting call",
    "agentes": "Explore a custom AI agent",
    "conferencias": "Enquire about a keynote talk",
    "sesion-red": "Consult on SICETAC & transport data",
    "acompanamiento-ia": "Request team training proposal"
  } : {
    "taller-equipo": "Solicitar propuesta de Workshop + Bruno",
    "consultoria": "Solicitar Consultoría Acelerada con IA",
    "agentes": "Evaluar un agente de IA propio",
    "conferencias": "Consultar una conferencia",
    "sesion-red": "Consultar sobre SICETAC y datos",
    "acompanamiento-ia": "Solicitar propuesta de formación"
  };

  if (service) {
    var requested = new URLSearchParams(window.location.search).get("servicio");
    if (requested) {
      var mapped = legacyMap[requested] || requested;
      if (Array.prototype.some.call(service.options, function (o) { return o.value === mapped; })) {
        service.value = mapped;
      }
    }

    var defaultHelp = help ? help.textContent : "";
    var languageLink = document.querySelector(".global-language");
    var translationHref = languageLink ? languageLink.href : "";

    function updateLanguageLink() {
      if (!languageLink || !translationHref) return;
      var translation = new URL(translationHref);
      translation.search = "";
      if (service.value) translation.searchParams.set("servicio", service.value);
      var home = translation.pathname === "/" || translation.pathname === "/en/";
      var contact = /^\/(?:en\/)?contacto\/$/.test(translation.pathname);
      if (inline) contact = /^\/(?:en\/)?(?:cursos|consultoria)\/$/.test(translation.pathname);
      translation.hash = (home || contact) && (window.location.hash === "#contacto" || (home && service.value)) ? "contacto" : "";
      languageLink.href = translation.href;
    }

    function updateHint() {
      var hint = hints[service.value] || defaultHelp;
      if (help) help.textContent = hint;
      if (submitButton) submitButton.textContent = requestLabels[service.value] || defaultSubmitLabel;
      brunoLinks.forEach(function (entry) {
        if (!service.value) { entry.link.href = entry.href; return; }
        var label = service.options[service.selectedIndex].text;
        var url = new URL(entry.href);
        url.searchParams.set("text", en ? "Hi, I am interested in " + label + ". I would like to discuss scope and next steps." : "Hola, me interesa " + label + ". Quiero conocer el alcance y coordinar el siguiente paso.");
        entry.link.href = url.href;
      });
      updateLanguageLink();
    }

    // Allow CTA buttons with data-select-service to pre-select the right offer when jumping to #contacto.
    document.addEventListener("click", function (event) {
      var trigger = event.target && event.target.closest ? event.target.closest("[data-select-service]") : null;
      if (!trigger) return;
      var targetService = trigger.getAttribute("data-select-service");
      if (targetService && Array.prototype.some.call(service.options, function (o) { return o.value === targetService; })) {
        service.value = targetService;
        updateHint();
      }
    });

    updateHint();
    service.addEventListener("change", updateHint);
    window.addEventListener("hashchange", updateLanguageLink);
    if (languageLink) languageLink.addEventListener("click", updateLanguageLink);
  }

  var endpoint = form.dataset.googleScriptUrl;
  if (endpoint) form.action = endpoint;
  var userAgent = form.querySelector('input[name="user_agent"]');
  if (userAgent) userAgent.value = navigator.userAgent || "";
  form.addEventListener("submit", function () {
    var button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = en ? "Sending…" : "Enviando…"; }
  });
})();
