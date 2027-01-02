(function () {
  "use strict";

  // SICE-TAC, 1 Oct / 1 Dec 2026. Fixed, simulated trip volumes on 243 combinations.
  function initSimulator(figure) {
    var october = 58964669227;
    var december = 57758534477;
    var hourCost = 1097313795;
    var en = figure.lang === "en";
    var number = new Intl.NumberFormat(en ? "en-US" : "es-CO", { maximumFractionDigits: 0 });
    var currency = en ? "COP " : "$";
    var slider = figure.querySelector("#time");
    var minutes = figure.querySelector("#minutes");
    var money = figure.querySelector("#money");
    var exact = figure.querySelector("#exact");

    function render() {
      var m = Number(slider.value);
      // Round the simulated total once so displayed differences reconcile to the peso.
      var total = december + Math.round(hourCost * m / 60);
      var difference = Math.abs(total - october);
      var below = total < october;
      var shortAmount = difference >= 10000000
        ? number.format(difference / 1000000) + (en ? " million" : " millones")
        : number.format(difference);
      var duration = m + (en
        ? (m === 1 ? " extra minute" : " extra minutes")
        : (m === 1 ? " minuto adicional" : " minutos adicionales"));

      minutes.textContent = m + " min";
      slider.setAttribute("aria-valuetext", duration + (en ? " per trip" : " por viaje"));
      money.textContent = currency + shortAmount + (en
        ? (below ? " lower" : " higher")
        : (below ? " por debajo" : " por encima"));
      exact.textContent = en
        ? "With " + duration + ", December totals COP " + number.format(total)
          + ", which is COP " + number.format(difference) + (below ? " less" : " more") + " than October."
        : "Con " + duration + ", diciembre suma $" + number.format(total)
          + ". La diferencia frente a octubre es de $" + number.format(difference) + (below ? " menos." : " más.");
    }

    slider.addEventListener("input", render);
    function setMinutes(value) {
      slider.value = value;
      render();
    }
    figure.querySelector("#break").addEventListener("click", function () { setMinutes(66); });
    figure.querySelector("#reset").addEventListener("click", function () { setMinutes(0); });
    render();
    figure.querySelector("[data-sim-static]").hidden = true;
    var lead = figure.querySelector("[data-sim-lead]");
    if (lead) lead.textContent = "La";
    figure.querySelectorAll(".inputs, .foot, [data-sim-active]").forEach(function (item) {
      item.hidden = false;
    });
  }

  // contact.js runs first and restores the draft for the selected service.
  // Only an untouched suggestion may be replaced by another case.
  function initCases(form) {
    var service = form.querySelector('[name="servicio"]');
    var message = form.querySelector('[name="mensaje"]');
    if (!service || !message) return;
    var suggestion = null;
    message.addEventListener("input", function () {
      if (service.value === "consultoria") suggestion = null;
    });
    document.addEventListener("click", function (event) {
      if (event.button > 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      var link = event.target.closest('a[data-consult-case][data-select-service="consultoria"]');
      if (!link || service.value !== "consultoria" || (message.value && message.value !== suggestion)) return;
      var details = link.closest("details");
      var question = details && details.querySelector("summary b");
      if (!question || !question.textContent.trim()) return;
      suggestion = question.textContent.trim();
      message.value = suggestion;
    });
  }

  var form = document.getElementById("contactForm");
  if (form) initCases(form);
  var simulator = document.querySelector(".consult-sim");
  if (simulator) initSimulator(simulator);
})();
