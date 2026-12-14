/* Eventos de la analítica ya instalada. Nunca enviar texto libre, URLs de consulta,
   identificadores de conversación, valores, formulario o datos de contacto. */
function experienciaBruno() {
  const eventos=new Set(['abrir','cifra','guia','precisar','sin_dato','limite','abrir_fuente','util','no_util','formulario','intento_envio']);
  const vias=new Set(['local','cache','decisions','luna']);
  function medir(accion,via='local'){
    if(!eventos.has(accion)||!vias.has(via)||typeof window==='undefined'||
       !['atiemppo.com','www.atiemppo.com'].includes(window.location.hostname)||typeof window.gtag!=='function')return;
    try {window.gtag('event','bruno_'+accion,{page_path:'/reportes/',via_bruno:via})} catch { /* Analítica opcional */ }
  }
  const evento=r=>({observado:'cifra',calculado:'cifra',simulacion:'cifra',estimado:'cifra',indice:'cifra',
    orientacion:'guia',aclarar:'precisar',sin_dato:'sin_dato',limite:'limite'})[r.kind];
  function ofrecer(r){
    // En respuestas útiles y aclaraciones basta el enlace discreto del pie.
    return r.kind==='sin_dato' && (r.soloSolicitud===true || !r.sources.some(s=>s.key)&&
      !/meses cerrados|períodos?|necesito|me falta|evidencia adicional|revisión/i.test(r.body));
  }
  return {medir,evento,ofrecer};
}
if(typeof module!=='undefined'&&module.exports)module.exports=experienciaBruno;
