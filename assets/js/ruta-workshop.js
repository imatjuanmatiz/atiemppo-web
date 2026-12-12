(function () {
  "use strict";
  // contact.js restores the draft for the chosen service before this listener runs.
  var form = document.getElementById("contactForm");
  if (!form) return;
  var service = form.querySelector('[name="servicio"]');
  var message = form.querySelector('[name="mensaje"]');
  if (!service || !message) return;
  var suggestion = null;
  message.addEventListener("input", function () {
    if (service.value === "taller-equipo") suggestion = null;
  });
  document.addEventListener("click", function (event) {
    if (event.button > 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    var link = event.target.closest("a[data-ws-mensaje]");
    if (!link || service.value !== "taller-equipo" || (message.value && message.value !== suggestion)) return;
    suggestion = link.getAttribute("data-ws-mensaje");
    message.value = suggestion;
  });
})();
