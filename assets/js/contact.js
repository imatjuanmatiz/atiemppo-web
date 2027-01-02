(function () {
  "use strict";
  var form = document.getElementById("contactForm");
  if (!form) return;
  var en = document.documentElement.lang === "en";
  var service = form.querySelector('[name="servicio"]');
  var fixed = form.querySelector("[data-consulting-lead]");
  if (fixed) service = null;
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
    "profe-bruno": "sesion-individual",
    "sesion-gerentes": "capacitacion-directivos",
    "conferencia-datos": "conferencias",
    "descubre-ia": "taller-equipo",
    "curso-personal": "acompanamiento-ia",
    "estrategia-ia": "consultoria",
    "reportes-vivos": "consultoria"
  };

  var inline = typeof form.dataset.contactInline !== "undefined";

  form.addEventListener("formdata", function (event) {
    if (typeof window.atiemppoContactOrigin === "function") event.formData.set("origen", window.atiemppoContactOrigin());
    if (fixed) {
      var note = (event.formData.get("mensaje") || "").trim();
      event.formData.set("mensaje", fixed.dataset.consultingLead + (note ? "\n\n" + note : ""));
      return;
    }
    if (!service || !service.value) return;
    var label = service.options[service.selectedIndex].text;
    event.formData.set("mensaje", (en ? "Service: " : "Servicio: ") + label + "\n\n" + (event.formData.get("mensaje") || ""));
  });

  if (service) {
    var requested = new URLSearchParams(window.location.search).get("servicio");
    if (requested) {
      var mapped = legacyMap[requested] || requested;
      if (Array.prototype.some.call(service.options, function (o) { return o.value === mapped; })) {
        service.value = mapped;
      } else {
        service.value = "";
      }
    }

    var active = service.value;
    var drafts = new Map();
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
      if (message && active !== service.value) {
        drafts.set(active, message.value);
        active = service.value;
        message.value = drafts.get(active) || "";
      }
      var option = service.options[service.selectedIndex];
      var data = option ? option.dataset : {};
      if (help) help.textContent = data.hint || defaultHelp;
      if (submitButton) submitButton.textContent = data.label || defaultSubmitLabel;
      if (data.whatsapp) document.querySelectorAll("[data-chat-current]").forEach(function (link) {
        var routeLink = document.querySelector('[data-chat-service="sicetac"]');
        if (!link.dataset.commercial) link.dataset.commercial = link.href;
        if (!link.dataset.label) link.dataset.label = link.textContent;
        link.textContent = link.dataset.label;
        if (service.value === "sicetac" && routeLink) {
          link.textContent = en ? "Check SICETAC on WhatsApp ↗" : "Consultar SICETAC por WhatsApp ↗";
          link.href = routeLink.href;
          return;
        }
        var url = new URL(link.dataset.commercial);
        url.searchParams.set("text", data.whatsapp);
        link.href = url.href;
      });
      updateLanguageLink();
    }

    function focusService() {
      service.focus({ preventScroll: true });
      service.scrollIntoView({ block: "center" });
    }

    // Allow CTA buttons with data-select-service to pre-select the right offer when jumping to #contacto.
    document.addEventListener("click", function (event) {
      var trigger = event.target && event.target.closest ? event.target.closest("[data-select-service]") : null;
      if (!trigger || event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var targetService = trigger.getAttribute("data-select-service");
      if (targetService && Array.prototype.some.call(service.options, function (o) { return o.value === targetService; })) {
        service.value = targetService;
        updateHint();
        if (trigger.getAttribute("href") === "#contacto") {
          event.preventDefault();
          var dest = new URL(window.location.href);
          dest.searchParams.set("servicio", service.value);
          dest.hash = "contacto";
          window.history.replaceState(window.history.state, "", dest);
          focusService();
        }
      }
    });

    window.addEventListener("pageshow", function (event) {
      if (event.persisted && submitButton) {
        submitButton.disabled = false;
        updateHint();
      }
    });
    updateHint();
    service.addEventListener("change", function () {
      updateHint();
      var url = new URL(window.location.href);
      if (service.value) url.searchParams.set("servicio", service.value);
      else url.searchParams.delete("servicio");
      window.history.replaceState(window.history.state, "", url);
    });
    if (requested || window.location.hash === "#contacto") window.addEventListener("load", focusService, {once:true});
    window.addEventListener("hashchange", updateLanguageLink);
    if (languageLink) languageLink.addEventListener("click", updateLanguageLink);
  }

  var endpoint = form.dataset.googleScriptUrl;
  if (endpoint) form.action = endpoint;
  var userAgent = form.querySelector('input[name="user_agent"]');
  if (userAgent) userAgent.value = navigator.userAgent || "";
  form.addEventListener("submit", function (event) {
    if (event.defaultPrevented) return;
    if (submitButton && submitButton.disabled) { event.preventDefault(); return; }
    var button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = en ? "Sending…" : "Enviando…"; }
  });
})();
