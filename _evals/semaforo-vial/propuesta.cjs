'use strict';
// Ensayo sobre la fila del listado. No importa etiquetas, rutas, fechas ni IDs.
const normal = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ');

function revisar(evento, rojoOriginal) {
  const texto = normal(evento.resumen);
  const pendiente = /\b(por verificar|sin confirmar|no (?:se )?afirma que siga vigente|antiguedad impide|no (?:es )?un parte fresco|no hay parte \w+ nuevo|no confirmado en el corte|pendiente de (?:confirmacion|revalidacion)|ya no menciona|discrepancia queda abierta)\b/;
  const negado = /\bno (?:es|hay|equivale a|se trata de) (?:un )?cierre total\b/;
  const restablecido = /^(?:paso |transito |trafico )?(?:normalizad[oa]|restablecid[oa]|habilitad[oa])\b/;
  const reaperturaParcial = /\b(?:habilitacion progresiva|restablecimiento de la movilidad)\b/;
  if (pendiente.test(texto) || negado.test(texto) || restablecido.test(texto) || reaperturaParcial.test(texto)) return 0;
  return rojoOriginal;
}

function puntos(evento, anterior) {
  if (anterior || evento.estado !== 'active') return anterior;
  // Un punto cerrado y otro a un carril pueden coexistir en el mismo resumen.
  const frases = normal(evento.resumen).split(/[.;!?]/);
  const puntual = frases.some(s =>
    /\d\s+(?:sigue|siguen|permanece|permanecen)\s+cerrad[oa]s?\b/.test(s) &&
    !/\b(?:no|parcialmente|carril(?:es)?|calzada[s]?|caseta[s]?|por verificar)\b/.test(s));
  return Number(puntual);
}
module.exports = { revisar, puntos };
