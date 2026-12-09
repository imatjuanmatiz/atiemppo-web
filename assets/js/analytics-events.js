(function () {
  "use strict";

  var courseRoots = ["/cursos", "/en/cursos", "/workshop", "/en/workshop"];
  var consultingRoots = ["/consultoria", "/en/consultoria"];
  var agentsRoots = ["/agentes", "/en/agentes"];

  function under(pathname, root) {
    return pathname === root || pathname.indexOf(root + "/") === 0;
  }

  function destination(url) {
    if (url.origin === window.location.origin) return url.pathname;
    return url.origin + url.pathname;
  }

  function send(name, extra) {
    if (typeof window.gtag !== "function") return;
    var params = { page_path: window.location.pathname };
    if (typeof extra === "string") {
      params.link_url = extra;
    } else if (extra && typeof extra === "object") {
      Object.keys(extra).forEach(function (k) { params[k] = extra[k]; });
    }
    window.gtag("event", name, params);
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") return;

    var cta = target.closest("[data-track-cta]");
    if (cta) {
      send("cta_click", {
        cta_name: cta.getAttribute("data-track-cta"),
        service: cta.getAttribute("data-select-service") || ""
      });
    }

    var sim = target.closest("[data-bruno-prompt]");
    if (sim) {
      send("bruno_demo_prompt", { prompt_id: sim.getAttribute("data-bruno-prompt") });
    }

    var link = target.closest("a[href]");
    if (!link) return;
    var url;
    try {
      url = new URL(link.href, window.location.href);
    } catch (error) {
      return;
    }
    var host = url.hostname;
    if (host === "wa.me" || host === "api.whatsapp.com") {
      send("whatsapp_click", destination(url));
      return;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return;
    var samePageHash = url.pathname === window.location.pathname && url.search === window.location.search && url.hash;
    if (samePageHash) return;
    if (courseRoots.some(function (r) { return under(url.pathname, r); })) {
      send("cursos_click", destination(url));
      return;
    }
    if (consultingRoots.some(function (r) { return under(url.pathname, r); })) {
      send("consultoria_click", destination(url));
      return;
    }
    if (agentsRoots.some(function (r) { return under(url.pathname, r); })) {
      send("agentes_click", destination(url));
    }
  });

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || form.id !== "contactForm") return;
    var svc = form.querySelector('[name="servicio"]');
    send("contact_submit", { service: svc ? svc.value : "" });
  });
})();
