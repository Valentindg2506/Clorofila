// Temas visuales como conjuntos de tokens de color, y el validador que los acepta o los rechaza.
// Ningún tema llega a la pantalla sin pasar por validarTema().

import { ratioContraste, formatearRatio, mezclar, mejorTextoSobre, UMBRAL } from './contraste.js';

export const TEMAS = Object.freeze({
  claro: {
    nombre: 'Claro',
    colores: {
      fondo: '#F4F7F3', superficie: '#FFFFFF', superficieAlt: '#E9EFE8',
      texto: '#17211B', textoSuave: '#47544B', borde: '#6E7C72',
      primario: '#1B6B3A', primarioHover: '#145530', sobrePrimario: '#FFFFFF', primarioSuave: '#DCEFE2',
      exito: '#1A6B34', exitoFondo: '#E3F4E8',
      aviso: '#7A4F00', avisoFondo: '#FFF1CC',
      error: '#B0221A', errorFondo: '#FCE9E7',
      info: '#0B57A4', infoFondo: '#E5F0FB',
      focoInterior: '#FFFFFF', focoExterior: '#111111',
      deshabilitadoFondo: '#E3E6EA', deshabilitadoTexto: '#5A5F66', deshabilitadoBorde: '#C9CED8',
    },
  },
  oscuro: {
    nombre: 'Oscuro',
    colores: {
      fondo: '#0F1411', superficie: '#18201B', superficieAlt: '#232D26',
      texto: '#E6EDE8', textoSuave: '#B3C0B7', borde: '#7F9086',
      primario: '#6FCF8E', primarioHover: '#8EDCA7', sobrePrimario: '#0A2414', primarioSuave: '#1E3A28',
      exito: '#7ED69A', exitoFondo: '#15301F',
      aviso: '#F2C14E', avisoFondo: '#33280C',
      error: '#FF8F86', errorFondo: '#3A1715',
      info: '#8CC4FF', infoFondo: '#10263D',
      focoInterior: '#0F1411', focoExterior: '#F5F5F5',
      deshabilitadoFondo: '#2A312D', deshabilitadoTexto: '#A3ACA6', deshabilitadoBorde: '#4A544D',
    },
  },
  altoContraste: {
    nombre: 'Alto contraste',
    colores: {
      fondo: '#000000', superficie: '#000000', superficieAlt: '#141414',
      texto: '#FFFFFF', textoSuave: '#FFFFFF', borde: '#FFFFFF',
      primario: '#FFE600', primarioHover: '#FFF27A', sobrePrimario: '#000000', primarioSuave: '#2E2A00',
      exito: '#7CFF8A', exitoFondo: '#000000',
      aviso: '#FFE600', avisoFondo: '#000000',
      error: '#FF9A9A', errorFondo: '#000000',
      info: '#8AD0FF', infoFondo: '#000000',
      focoInterior: '#000000', focoExterior: '#00FFFF',
      deshabilitadoFondo: '#1A1A1A', deshabilitadoTexto: '#C8C8C8', deshabilitadoBorde: '#8A8A8A',
    },
  },
});

// Un tema bonito en el mockup que no supera la auditoría: sirve para ver el rechazo.
export const TEMA_PASTEL = Object.freeze({
  nombre: 'Pastel',
  base: 'claro',
  primario: '#8FD3A8',
  fondo: '#FBFDFB',
  texto: '#6F7F75',
});

// Cada par indica qué color se pinta sobre cuál, con qué criterio WCAG y para qué se usa.
export const PARES = Object.freeze([
  { delante: 'texto', detras: 'fondo', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Texto principal sobre el fondo' },
  { delante: 'texto', detras: 'superficie', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Texto principal sobre tarjetas' },
  { delante: 'texto', detras: 'superficieAlt', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Texto sobre zonas resaltadas' },
  { delante: 'textoSuave', detras: 'superficie', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Ayudas y placeholder sobre tarjetas' },
  { delante: 'textoSuave', detras: 'fondo', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Ayudas sobre el fondo' },
  { delante: 'texto', detras: 'primarioSuave', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Texto de un elemento seleccionado' },
  { delante: 'sobrePrimario', detras: 'primario', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Botón principal' },
  { delante: 'sobrePrimario', detras: 'primarioHover', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Botón principal al pasar el ratón' },
  { delante: 'primario', detras: 'superficie', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Enlaces y texto destacado' },
  { delante: 'exito', detras: 'exitoFondo', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Mensajes de éxito' },
  { delante: 'exito', detras: 'superficie', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Botón en estado «Guardado»' },
  { delante: 'aviso', detras: 'avisoFondo', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Avisos de precaución' },
  { delante: 'error', detras: 'errorFondo', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Resumen de errores' },
  { delante: 'error', detras: 'superficie', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Error junto al campo y botón destructivo' },
  { delante: 'info', detras: 'infoFondo', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Mensajes informativos' },
  { delante: 'deshabilitadoTexto', detras: 'deshabilitadoFondo', criterio: '1.4.3', minimo: UMBRAL.TEXTO, uso: 'Controles deshabilitados (exentos, pero legibles)' },
  { delante: 'borde', detras: 'superficie', criterio: '1.4.11', minimo: UMBRAL.NO_TEXTO, uso: 'Borde de campos y casillas' },
  { delante: 'primario', detras: 'fondo', criterio: '1.4.11', minimo: UMBRAL.NO_TEXTO, uso: 'Silueta del botón principal' },
  { delante: 'focoExterior', detras: 'fondo', criterio: '1.4.11', minimo: UMBRAL.NO_TEXTO, uso: 'Anillo de foco sobre el fondo' },
  { delante: 'focoExterior', detras: 'superficie', criterio: '1.4.11', minimo: UMBRAL.NO_TEXTO, uso: 'Anillo de foco sobre tarjetas' },
]);

export function auditarTema(colores) {
  return PARES.map((par) => {
    const ratio = ratioContraste(colores[par.delante], colores[par.detras]);
    return { ...par, colorDelante: colores[par.delante], colorDetras: colores[par.detras], ratio, cumple: ratio >= par.minimo };
  });
}

export class ErrorContraste extends Error {
  constructor(fallos) {
    const n = fallos.length;
    const detalle = fallos
      .map((f) => `${f.uso}: ${formatearRatio(f.ratio)} (mínimo ${String(f.minimo).replace('.', ',')}:1, criterio ${f.criterio})`)
      .join('; ');
    super(`El tema no cumple WCAG 2.2 AA en ${n} ${n === 1 ? 'combinación' : 'combinaciones'}. ${detalle}.`);
    this.name = 'ErrorContraste';
    this.fallos = fallos;
  }
}

// Comprobación defensiva: por debajo del mínimo, el tema se rechaza.
export function validarTema(colores) {
  const fallos = auditarTema(colores).filter((r) => !r.cumple);
  if (fallos.length > 0) throw new ErrorContraste(fallos);
  return true;
}

// A partir de tres colores elegidos por el usuario se derivan el resto de tokens.
export function derivarTema({ base = 'claro', primario, fondo, texto }) {
  const oscuro = base === 'oscuro';
  const colores = { ...TEMAS[oscuro ? 'oscuro' : 'claro'].colores };
  colores.fondo = fondo;
  colores.superficie = oscuro ? mezclar(fondo, '#FFFFFF', 0.04) : mezclar(fondo, '#FFFFFF', 0.7);
  colores.superficieAlt = mezclar(fondo, oscuro ? '#FFFFFF' : '#000000', 0.07);
  colores.texto = texto;
  colores.textoSuave = mezclar(texto, colores.superficie, 0.28);
  colores.primario = primario;
  colores.primarioHover = mezclar(primario, oscuro ? '#FFFFFF' : '#000000', 0.18);
  colores.sobrePrimario = mejorTextoSobre(primario, '#FFFFFF', oscuro ? fondo : '#111111');
  colores.primarioSuave = mezclar(colores.superficie, primario, 0.16);
  colores.focoInterior = colores.superficie;
  colores.focoExterior = oscuro ? '#F5F5F5' : '#111111';
  return colores;
}
