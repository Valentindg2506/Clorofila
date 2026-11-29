// Almacén de la colección: un único estado, cambios por copia y pila de deshacer
// solo para las acciones reversibles (regar, abonar, editar).

import { crearDatosEjemplo } from '../logica/datos.js';
import { leerAlmacen, escribirAlmacen } from './utilidades.js';

const CLAVE = 'clorofila.datos.v1';
const MAX_DESHACER = 20;

const esValido = (e) => e && Array.isArray(e.plantas) && Array.isArray(e.diario);

let estado = (() => {
  const guardado = leerAlmacen(CLAVE);
  return esValido(guardado) ? { seleccionId: null, ...guardado } : { ...crearDatosEjemplo(), seleccionId: null };
})();

let pila = [];
let fallosGuardado = false;
const oyentes = new Set();

function persistir() {
  fallosGuardado = !escribirAlmacen(CLAVE, estado);
}

function emitir(motivo) {
  oyentes.forEach((fn) => fn(estado, motivo));
}

export const obtener = () => estado;
export const plantaPorId = (id) => estado.plantas.find((p) => p.id === id) ?? null;
export const plantaSeleccionada = () => plantaPorId(estado.seleccionId);
export const hayFalloDeGuardado = () => fallosGuardado;
export const accionDeshacible = () => pila.at(-1)?.descripcion ?? null;

export function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

/**
 * Aplica un cambio sobre una copia del estado.
 * Las acciones irreversibles (eliminar, importar) vacían la pila: deshacer después
 * restauraría datos que el usuario ya ha confirmado borrar.
 */
export function cambiar(descripcion, mutar, { reversible = false, tarea = null } = {}) {
  const copia = structuredClone(estado);
  mutar(copia);
  if (reversible) {
    pila.push({ descripcion, tarea, anterior: estado });
    if (pila.length > MAX_DESHACER) pila.shift();
  } else {
    pila = [];
  }
  estado = copia;
  persistir();
  emitir('datos');
}

export function deshacer() {
  const ultimo = pila.pop();
  if (!ultimo) return null;
  const seleccionId = ultimo.anterior.plantas.some((p) => p.id === estado.seleccionId) ? estado.seleccionId : null;
  estado = { ...ultimo.anterior, seleccionId };
  persistir();
  emitir('datos');
  return { descripcion: ultimo.descripcion, tarea: ultimo.tarea };
}

export function seleccionar(id) {
  if (estado.seleccionId === id) return;
  estado = { ...estado, seleccionId: id };
  persistir();
  emitir('seleccion');
}

export function sustituir({ plantas, diario }) {
  estado = { plantas, diario, seleccionId: null };
  pila = [];
  persistir();
  emitir('datos');
}
