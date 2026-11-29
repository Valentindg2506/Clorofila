// Preferencias del usuario (personalización, ISO 9241-110) y aplicación del tema validado.

import { TEMAS, validarTema } from '../logica/temas.js';
import { luminancia } from '../logica/contraste.js';
import { leerAlmacen, escribirAlmacen } from './utilidades.js';

const CLAVE = 'clorofila.preferencias.v1';
const consulta = (q) => globalThis.matchMedia?.(q).matches ?? false;

const POR_DEFECTO = {
  tema: consulta('(prefers-color-scheme: dark)') ? 'oscuro' : 'claro',
  densidad: 'comoda',
  barraHerramientas: true,
  panelAyuda: false,
  avisos: true,
  reducirMovimiento: consulta('(prefers-reduced-motion: reduce)'),
  tamanoTexto: 100,
  simularFallo: false,
  vozAceptada: false,
  respuestasHabladas: true,
  temaPersonalizado: null,
};

let prefs = { ...POR_DEFECTO, ...leerAlmacen(CLAVE, {}) };
const oyentes = new Set();

export const preferencias = () => prefs;
export const suscribirPreferencias = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };

function guardarYAvisar(clave) {
  escribirAlmacen(CLAVE, prefs);
  aplicarPreferencias();
  oyentes.forEach((fn) => fn(prefs, clave));
}

export function cambiarPreferencia(clave, valor) {
  if (!(clave in POR_DEFECTO)) throw new Error(`Preferencia desconocida: ${clave}`);
  prefs = { ...prefs, [clave]: valor };
  guardarYAvisar(clave);
}

export function coloresTema(id) {
  if (id === 'personalizado') return prefs.temaPersonalizado;
  return TEMAS[id]?.colores ?? null;
}

export const nombreTema = (id) => (id === 'personalizado' ? 'Personalizado' : TEMAS[id]?.nombre ?? id);

function pintarTema(id, colores) {
  const raiz = document.documentElement;
  for (const [token, valor] of Object.entries(colores)) {
    raiz.style.setProperty(`--color-${token.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`, valor);
  }
  raiz.style.colorScheme = luminancia(colores.fondo) < 0.2 ? 'dark' : 'light';
  raiz.dataset.tema = id;
}

// Lanza ErrorContraste si el tema no cumple: nunca se aplica un tema inaccesible.
export function elegirTema(id) {
  const colores = coloresTema(id);
  if (!colores) throw new Error('Ese tema no existe todavía. Créalo en Informe › Editor de temas.');
  validarTema(colores);
  prefs = { ...prefs, tema: id };
  guardarYAvisar('tema');
}

export function guardarTemaPersonalizado(colores) {
  validarTema(colores);
  prefs = { ...prefs, temaPersonalizado: colores, tema: 'personalizado' };
  guardarYAvisar('tema');
}

export function aplicarPreferencias() {
  const raiz = document.documentElement;
  raiz.dataset.densidad = prefs.densidad;
  raiz.dataset.movimiento = prefs.reducirMovimiento ? 'reducido' : 'normal';
  raiz.style.fontSize = `${prefs.tamanoTexto}%`;
  const colores = coloresTema(prefs.tema);
  try {
    validarTema(colores);
    pintarTema(prefs.tema, colores);
  } catch {
    // Tema guardado corrupto o que ya no cumple: se vuelve al claro, que está verificado.
    prefs = { ...prefs, tema: 'claro' };
    pintarTema('claro', TEMAS.claro.colores);
  }
}
