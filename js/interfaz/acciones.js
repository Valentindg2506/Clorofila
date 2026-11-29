// Registro único de acciones. Menús, barra de herramientas, atajos y menú contextual
// usan las mismas entradas: mismo nombre, mismo atajo, mismas reglas de habilitación.
// «Una función con dos nombres distintos parece dos acciones diferentes» (Nielsen).

import * as almacen from '../nucleo/estado.js';
import { preferencias, cambiarPreferencia, elegirTema, nombreTema } from '../nucleo/preferencias.js';
import { metricas } from '../nucleo/registroMetricas.js';
import { descargar } from '../nucleo/utilidades.js';
import { hoyISO, crearId, necesitaRiego, aCSV, validarCopia, crearDatosEjemplo } from '../logica/datos.js';
import { confirmar, avisar, anunciar } from './dialogos.js';
import { mostrarAtajos } from './atajos.js';
import { abrirPreferencias } from './preferenciasDialogo.js';
import { iniciarVoz, mostrarOrdenes } from './voz.js';

let formularioActivo = null;
let peticionBusqueda = false;

export const establecerFormularioActivo = (f) => { formularioActivo = f; };
export const consumirPeticionBusqueda = () => { const p = peticionBusqueda; peticionBusqueda = false; return p; };

const ir = (ruta) => { location.hash = ruta; };
const seleccionada = () => almacen.plantaSeleccionada();
const pendientes = () => almacen.obtener().plantas.filter((p) => necesitaRiego(p));
const SIN_SELECCION = 'Primero selecciona una planta en «Mis plantas» pulsando su nombre.';
const PISTA_DESHACER = 'Puedes deshacerlo con Control+Z.';

const accionDeshacer = { etiqueta: 'Deshacer', alPulsar: () => ejecutar('deshacer'), pista: PISTA_DESHACER };

// ---------- Operaciones del dominio ----------

export function regar(id) {
  const planta = almacen.plantaPorId(id);
  if (!planta) return;
  const hoy = hoyISO();
  // Prevención: no se registra dos veces el mismo riego.
  if (planta.ultimoRiego === hoy) {
    avisar({ tipo: 'info', mensaje: `«${planta.nombre}» ya tiene registrado el riego de hoy.` });
    return;
  }
  metricas.iniciar('riego');
  almacen.cambiar(`Regar «${planta.nombre}»`, (e) => {
    e.plantas.find((p) => p.id === id).ultimoRiego = hoy;
    e.diario.unshift({ id: crearId(), fecha: hoy, plantaId: id, nombre: planta.nombre, tipo: 'riego' });
  }, { reversible: true, tarea: 'riego' });
  metricas.completar('riego');
  avisar({ tipo: 'exito', mensaje: `Riego de «${planta.nombre}» registrado.`, accion: accionDeshacer });
}

export function regarPendientes() {
  const lista = pendientes();
  if (!lista.length) return;
  const hoy = hoyISO();
  almacen.cambiar(`Regar ${lista.length} plantas`, (e) => {
    for (const p of lista) {
      e.plantas.find((x) => x.id === p.id).ultimoRiego = hoy;
      e.diario.unshift({ id: crearId(), fecha: hoy, plantaId: p.id, nombre: p.nombre, tipo: 'riego' });
    }
  }, { reversible: true, tarea: 'riego' });
  lista.forEach(() => { metricas.iniciar('riego'); metricas.completar('riego'); });
  avisar({ tipo: 'exito', mensaje: `${lista.length} ${lista.length === 1 ? 'riego registrado' : 'riegos registrados'}.`, accion: accionDeshacer });
}

export function abonar(id) {
  const planta = almacen.plantaPorId(id);
  if (!planta) return;
  almacen.cambiar(`Abonar «${planta.nombre}»`, (e) => {
    e.diario.unshift({ id: crearId(), fecha: hoyISO(), plantaId: id, nombre: planta.nombre, tipo: 'abono' });
  }, { reversible: true });
  avisar({ tipo: 'exito', mensaje: `Abonado de «${planta.nombre}» anotado en el diario.`, accion: accionDeshacer });
}

// Irreversible: modal con el objeto afectado y la consecuencia concreta.
export async function eliminar(id) {
  const planta = almacen.plantaPorId(id);
  if (!planta) return false;
  const registros = almacen.obtener().diario.filter((r) => r.plantaId === id).length;
  metricas.iniciar('eliminacion');
  const ok = await confirmar({
    titulo: `¿Eliminar «${planta.nombre}»?`,
    mensaje: `Se borrará la planta y ${registros === 1 ? 'su registro' : `sus ${registros} registros`} del diario. Esta acción no se puede deshacer.`,
    detalle: 'Si solo quieres dejar de verla un tiempo, puedes exportar antes una copia desde Archivo › Exportar.',
    aceptar: 'Eliminar planta',
    peligro: true,
  });
  if (!ok) {
    metricas.abandonar('eliminacion');
    anunciar('Eliminación cancelada. No se ha borrado nada.');
    return false;
  }
  almacen.cambiar(`Eliminar «${planta.nombre}»`, (e) => {
    e.plantas = e.plantas.filter((p) => p.id !== id);
    e.diario = e.diario.filter((r) => r.plantaId !== id);
    if (e.seleccionId === id) e.seleccionId = null;
  });
  metricas.completar('eliminacion');
  avisar({ tipo: 'exito', mensaje: `«${planta.nombre}» se ha eliminado de tu colección.` });
  return true;
}

function deshacer() {
  const hecho = almacen.deshacer();
  if (!hecho) return;
  if (hecho.tarea) metricas.error(hecho.tarea);
  avisar({ tipo: 'info', mensaje: `Deshecho: ${hecho.descripcion}.` });
}

function exportar(formato) {
  const { plantas, diario } = almacen.obtener();
  const nombre = `clorofila-${hoyISO()}.${formato}`;
  if (formato === 'json') {
    descargar(nombre, JSON.stringify({ aplicacion: 'Clorofila', version: 1, exportado: new Date().toISOString(), plantas, diario }, null, 2), 'application/json');
  } else {
    descargar(nombre, `﻿${aCSV(plantas)}`, 'text/csv;charset=utf-8');
  }
  avisar({ tipo: 'exito', mensaje: `Copia descargada: ${nombre}.` });
}

function importar() {
  const entrada = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  entrada.addEventListener('change', async () => {
    const archivo = entrada.files[0];
    if (!archivo) return;
    let copia;
    try {
      copia = validarCopia(JSON.parse(await archivo.text()));
    } catch (error) {
      const motivo = error instanceof SyntaxError ? 'no es un archivo JSON válido.' : error.message;
      avisar({ tipo: 'error', mensaje: `No se ha podido importar «${archivo.name}»: ${motivo}`, duracion: 10000 });
      return;
    }
    const actuales = almacen.obtener().plantas.length;
    const ok = await confirmar({
      titulo: '¿Sustituir tu colección?',
      mensaje: `Tus ${actuales} plantas actuales se sustituirán por las ${copia.plantas.length} del archivo «${archivo.name}».`,
      detalle: 'Si quieres conservar las actuales, cancela y exporta antes una copia.',
      aceptar: 'Sustituir colección',
      peligro: true,
    });
    if (!ok) return;
    almacen.sustituir(copia);
    avisar({ tipo: 'exito', mensaje: `Colección importada: ${copia.plantas.length} plantas.` });
  });
  entrada.click();
}

async function restablecer() {
  const ok = await confirmar({
    titulo: '¿Restablecer los datos de ejemplo?',
    mensaje: `Se borrarán tus ${almacen.obtener().plantas.length} plantas y su diario, y se cargarán las 9 plantas de ejemplo.`,
    aceptar: 'Restablecer datos',
    peligro: true,
  });
  if (!ok) return;
  almacen.sustituir(crearDatosEjemplo());
  avisar({ tipo: 'exito', mensaje: 'Datos de ejemplo cargados.' });
}

function buscar() {
  const campo = document.getElementById('filtro-texto');
  if (campo) { campo.focus(); campo.select(); return; }
  peticionBusqueda = true;
  ir('#/plantas');
}

// Búsqueda con un texto ya dado (p. ej. por voz): rellena el buscador de «Mis plantas».
export function buscarTexto(texto) {
  const campo = document.getElementById('filtro-texto');
  if (campo) {
    campo.value = texto;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  peticionBusqueda = texto;
  ir('#/plantas');
}

function cambiarTema(id) {
  try {
    elegirTema(id);
    anunciar(`Tema ${nombreTema(id)} aplicado.`);
  } catch (error) {
    avisar({ tipo: 'error', mensaje: error.message, duracion: 12000 });
  }
}

const preferenciaCheck = (clave) => ({
  tipo: 'check',
  marcado: () => preferencias()[clave],
  ejecutar: () => cambiarPreferencia(clave, !preferencias()[clave]),
});

const opcionRadio = (clave, valor, aplicar = () => cambiarPreferencia(clave, valor)) => ({
  tipo: 'radio',
  marcado: () => preferencias()[clave] === valor,
  ejecutar: aplicar,
});

// ---------- Registro ----------

export const ACCIONES = {
  nuevaPlanta: { etiqueta: 'Nueva planta', pideDatos: true, mnemonica: 'N', icono: 'mas', atajo: 'Alt+N', ejecutar: () => ir('#/plantas/nueva') },
  importar: { etiqueta: 'Importar copia', pideDatos: true, mnemonica: 'I', ejecutar: importar },
  exportarJSON: { etiqueta: 'Copia de seguridad (JSON)', mnemonica: 'J', ejecutar: () => exportar('json') },
  exportarCSV: { etiqueta: 'Hoja de cálculo (CSV)', mnemonica: 'H', ejecutar: () => exportar('csv') },
  restablecer: { etiqueta: 'Restablecer datos de ejemplo', pideDatos: true, mnemonica: 'R', ejecutar: restablecer },

  deshacer: {
    etiqueta: 'Deshacer', mnemonica: 'D', icono: 'deshacer', atajo: 'Ctrl+Z',
    habilitada: () => Boolean(almacen.accionDeshacible()),
    motivo: 'No hay ninguna acción reciente que se pueda deshacer.',
    descripcion: () => (almacen.accionDeshacible() ? `Deshacer: ${almacen.accionDeshacible()}` : ''),
    ejecutar: deshacer,
  },
  editarSeleccionada: {
    etiqueta: 'Editar planta seleccionada', etiquetaCorta: 'Editar', pideDatos: true, mnemonica: 'E', icono: 'editar',
    habilitada: () => Boolean(seleccionada()), motivo: SIN_SELECCION,
    ejecutar: () => ir(`#/plantas/${seleccionada().id}/editar`),
  },
  regarSeleccionada: {
    etiqueta: 'Regar planta seleccionada', etiquetaCorta: 'Regar', mnemonica: 'R', icono: 'gota', atajo: 'Alt+R',
    habilitada: () => Boolean(seleccionada()), motivo: SIN_SELECCION,
    ejecutar: () => regar(seleccionada().id),
  },
  eliminarSeleccionada: {
    etiqueta: 'Eliminar planta seleccionada', pideDatos: true, mnemonica: 'l', icono: 'papelera', atajo: 'Supr',
    habilitada: () => Boolean(seleccionada()), motivo: SIN_SELECCION,
    ejecutar: () => eliminar(seleccionada().id),
  },
  preferencias: { etiqueta: 'Preferencias', pideDatos: true, mnemonica: 'P', icono: 'ajustes', ejecutar: () => abrirPreferencias() },

  verBarra: { etiqueta: 'Barra de herramientas', mnemonica: 'h', ...preferenciaCheck('barraHerramientas') },
  verAyuda: { etiqueta: 'Panel de ayuda', mnemonica: 'A', ...preferenciaCheck('panelAyuda') },
  densidadComoda: { etiqueta: 'Vista cómoda', mnemonica: 'c', ...opcionRadio('densidad', 'comoda') },
  densidadCompacta: { etiqueta: 'Vista compacta', mnemonica: 'm', ...opcionRadio('densidad', 'compacta') },
  temaClaro: { etiqueta: 'Claro', mnemonica: 'C', ...opcionRadio('tema', 'claro', () => cambiarTema('claro')) },
  temaOscuro: { etiqueta: 'Oscuro', mnemonica: 'O', ...opcionRadio('tema', 'oscuro', () => cambiarTema('oscuro')) },
  temaAltoContraste: { etiqueta: 'Alto contraste', mnemonica: 'A', ...opcionRadio('tema', 'altoContraste', () => cambiarTema('altoContraste')) },
  temaPersonalizado: {
    etiqueta: 'Personalizado', mnemonica: 'P', ...opcionRadio('tema', 'personalizado', () => cambiarTema('personalizado')),
    habilitada: () => Boolean(preferencias().temaPersonalizado),
    motivo: 'Aún no has creado ninguno. Hazlo en Informe › Editor de temas.',
  },

  irHoy: { etiqueta: 'Hoy', mnemonica: 'H', icono: 'calendario', ejecutar: () => ir('#/hoy') },
  irPlantas: { etiqueta: 'Mis plantas', mnemonica: 'M', icono: 'hoja', ejecutar: () => ir('#/plantas') },
  irDiario: { etiqueta: 'Diario', mnemonica: 'D', icono: 'libro', ejecutar: () => ir('#/diario') },
  buscar: { etiqueta: 'Buscar planta', etiquetaCorta: 'Buscar', mnemonica: 'B', icono: 'buscar', atajo: 'Alt+B', ejecutar: buscar },
  regarPendientes: {
    etiqueta: 'Regar todas las pendientes', mnemonica: 'T', icono: 'gota',
    habilitada: () => pendientes().length > 0, motivo: 'Ninguna planta necesita agua hoy.',
    ejecutar: regarPendientes,
  },

  hablar: {
    etiqueta: 'Dar una orden por voz', etiquetaCorta: 'Hablar', mnemonica: 'v', icono: 'microfono', atajo: 'Alt+H',
    descripcion: () => 'Di una orden, por ejemplo «riega la albahaca». También puedes escribirla.',
    ejecutar: () => iniciarVoz(),
  },
  ordenesVoz: { etiqueta: 'Órdenes de voz', mnemonica: 'O', icono: 'microfono', ejecutar: () => mostrarOrdenes() },

  guardar: {
    etiqueta: 'Guardar', atajo: 'Ctrl+S',
    habilitada: () => Boolean(formularioActivo?.puedeGuardar()),
    motivo: () => formularioActivo?.motivoNoGuardar() ?? 'Solo está disponible mientras añades o editas una planta.',
    ejecutar: () => formularioActivo.guardar(),
  },

  atajos: { etiqueta: 'Atajos de teclado', mnemonica: 'A', icono: 'teclado', atajo: 'Ctrl+/', ejecutar: () => mostrarAtajos() },
  guiaEstilos: { etiqueta: 'Guía de estilos', mnemonica: 'G', icono: 'paleta', ejecutar: () => ir('#/estilos') },
  panelUsabilidad: { etiqueta: 'Panel de usabilidad', mnemonica: 'U', icono: 'grafico', ejecutar: () => ir('#/informe') },
};

export const estaHabilitada = (id) => ACCIONES[id].habilitada?.() ?? true;

export function motivo(id) {
  const m = ACCIONES[id].motivo;
  return typeof m === 'function' ? m() : m ?? '';
}

export function ejecutar(id) {
  const accion = ACCIONES[id];
  if (!accion) throw new Error(`Acción desconocida: ${id}`);
  if (!estaHabilitada(id)) {
    anunciar(`${accion.etiqueta}: no disponible. ${motivo(id)}`);
    return false;
  }
  accion.ejecutar();
  return true;
}

// Traduce una acción al formato que entiende el menú.
export function elementoMenu(id) {
  const a = ACCIONES[id];
  return {
    tipo: a.tipo ?? 'accion',
    etiqueta: a.etiqueta + (a.pideDatos ? '…' : ''),
    mnemonica: a.mnemonica,
    atajo: a.atajo,
    habilitado: estaHabilitada(id),
    motivo: motivo(id),
    marcado: a.marcado?.(),
    activar: () => ejecutar(id),
  };
}

export const SEPARADOR = Object.freeze({ tipo: 'separador' });

export function submenu(etiqueta, mnemonica, elementos) {
  return { tipo: 'submenu', etiqueta, mnemonica, habilitado: true, elementos };
}

// Menú contextual de una planta: solo acciones sobre ese elemento, y todas tienen otra vía.
export function elementosContextoPlanta(id) {
  const p = almacen.plantaPorId(id);
  const base = (etiqueta, mnemonica, activar, extra = {}) => ({ tipo: 'accion', etiqueta, mnemonica, habilitado: true, activar, ...extra });
  return [
    base('Regar', 'R', () => regar(id), p?.ultimoRiego === hoyISO() ? { habilitado: false, motivo: 'Ya tiene registrado el riego de hoy.' } : {}),
    base('Anotar abonado', 'A', () => abonar(id)),
    SEPARADOR,
    base('Editar…', 'E', () => ir(`#/plantas/${id}/editar`)),
    SEPARADOR,
    base('Eliminar…', 'l', () => eliminar(id)),
  ];
}
