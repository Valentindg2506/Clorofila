// Temas visuales como conjuntos de tokens de color, y el validador que los acepta o los rechaza.
// Ningún tema llega a la pantalla sin pasar por validarTema().

import { ratioContraste, formatearRatio, mezclar, mejorTextoSobre, UMBRAL } from './contraste.js';

export const TEMAS = Object.freeze({
  claro: {
    nombre: 'Claro',
    colores: {
      fondo: '#F2EADC', superficie: '#FFFDF5', superficieAlt: '#E7DFC9',
      texto: '#2C2B22', textoSuave: '#514F41', borde: '#786E54',
      primario: '#3B5D3B', primarioHover: '#2D4B30', sobrePrimario: '#FFFFFF', primarioSuave: '#E1E9D4',
      exito: '#2F663D', exitoFondo: '#E5EFDC',
      aviso: '#704C08', avisoFondo: '#FFF1C2',
      error: '#A22B21', errorFondo: '#FCE8E2',
      info: '#275579', infoFondo: '#E3EFF5',
      focoInterior: '#FFFDF5', focoExterior: '#29261B',
      deshabilitadoFondo: '#EAE5DA', deshabilitadoTexto: '#5B574A', deshabilitadoBorde: '#928872',
    },
  },
  oscuro: {
    nombre: 'Oscuro',
    colores: {
      fondo: '#17170F', superficie: '#242319', superficieAlt: '#353327',
      texto: '#F1E8D0', textoSuave: '#D4C9A8', borde: '#A99A75',
      primario: '#C8D879', primarioHover: '#D8E695', sobrePrimario: '#20250F', primarioSuave: '#35412A',
      exito: '#B6DB98', exitoFondo: '#1E3120',
      aviso: '#E9C45E', avisoFondo: '#3A2E11',
      error: '#FF9B80', errorFondo: '#421F18',
      info: '#9BC9DB', infoFondo: '#172E36',
      focoInterior: '#17170F', focoExterior: '#F4E9CA',
      deshabilitadoFondo: '#302F25', deshabilitadoTexto: '#C2BDA8', deshabilitadoBorde: '#625D48',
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
