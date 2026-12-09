(function () {
  "use strict";
  var demo = document.querySelector("[data-bruno-demo]");
  if (!demo) return;

  var tabs = demo.querySelectorAll("[data-bruno-prompt]");
  var panels = demo.querySelectorAll("[data-bruno-panel]");
  if (!tabs.length || !panels.length) return;

  function activate(id) {
    tabs.forEach(function (tab) {
      var active = tab.getAttribute("data-bruno-prompt") === id;
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    panels.forEach(function (panel) {
      var active = panel.getAttribute("data-bruno-panel") === id;
      panel.hidden = !active;
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activate(tab.getAttribute("data-bruno-prompt"));
    });
  });
})();
