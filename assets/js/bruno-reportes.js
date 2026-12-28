---
layout: null
sitemap: false
---
/* Jekyll compone una sola descarga de código y plantillas de confianza. */
(function(){
  'use strict';
  const seccionesPublicas={% include bruno/secciones.json %};
  {% include bruno/vocabulario.js %}
  {% include bruno/comprobar.js %}
  {% include bruno/valor.js %}
  {% include bruno/participacion.js %}
  {% include bruno/consultas.js %}
  {% include bruno/vistas.js %}
  {% include bruno/muestras.js %}
  {% include bruno/diccionario.js %}
  {% include bruno/motor.js %}
  {% include bruno/temas.js %}
  {% include bruno/descarga.js %}
  {% include bruno/fuentes.js %}
  {% include bruno/orientacion.js %}
  {% include bruno/experiencia.js %}
  {% include bruno/solicitud.js %}
  {% include bruno/visor.js %}
  {% include bruno/panel.js %}
  {% capture panelBruno %}{% include bruno/panel.html %}{% endcapture %}
  {% capture encargoBruno %}{% include bruno/solicitud.html %}{% endcapture %}
  {% capture estilosBruno %}{% include bruno/panel.css %}{% endcapture %}
  const plantilla={{ panelBruno | replace: '__SOLICITUD__', encargoBruno | jsonify }};
  const estilos={{ estilosBruno | jsonify }};
  {% include bruno/integracion.js %}
})();
