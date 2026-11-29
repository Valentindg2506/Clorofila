// Atajos de teclado: visibles (junto a cada comando), sin conflictos con los del
// sistema (Ctrl+C, Ctrl+V… no cambian de sentido) y ejecutando la misma acción
// que el botón, con las mismas validaciones.

import { html, esCampoDeTexto } from '../nucleo/utilidades.js';
import { ACCIONES, ejecutar } from './acciones.js';
import { abrirDialogo } from './dialogos.js';
import { enfocarBarraMenus } from './barraMenus.js';
import { hayMenuAbierto } from './menu.js';

const enPlantas = () => location.hash.startsWith('#/plantas');

// enCampos: si el atajo funciona con el foco en un campo de texto.
// Ctrl+Z y Supr no: dentro de un campo conservan su significado habitual.
export const ATAJOS = [
  { teclas: 'Alt+N', accion: 'nuevaPlanta', enCampos: true },
  { teclas: 'Alt+B', accion: 'buscar', enCampos: true },
  { teclas: 'Alt+R', accion: 'regarSeleccionada', enCampos: false },
  { teclas: 'Alt+H', accion: 'hablar', enCampos: true },
  { teclas: 'Ctrl+S', accion: 'guardar', enCampos: true },
  { teclas: 'Ctrl+Z', accion: 'deshacer', enCampos: false },
  { teclas: 'Supr', accion: 'eliminarSeleccionada', enCampos: false, cuando: enPlantas },
  { teclas: 'Ctrl+/', accion: 'atajos', enCampos: true },
  { teclas: 'F10', descripcion: 'Ir a la barra de menús', ejecutar: () => enfocarBarraMenus(), enCampos: true },
];

const NAVEGACION = [
  ['Tab / Mayús+Tab', 'Pasar al siguiente o al anterior elemento'],
  ['Flechas', 'Moverse dentro de los menús, la barra de herramientas y los grupos de opciones'],
  ['Intro / Espacio', 'Activar el botón o la opción con el foco'],
  ['Letra subrayada', 'Con un menú abierto, elegir esa opción (mnemónica)'],
  ['Mayús+F10 o tecla Menú', 'Abrir el menú contextual de la planta con el foco'],
  ['Esc', 'Cerrar el menú, el diálogo o el panel de ayuda'],
];

const SIMBOLOS = { Delete: 'Supr', ' ': 'Espacio' };

export function teclasDeEvento(e) {
  const partes = [];
  if (e.ctrlKey || e.metaKey) partes.push('Ctrl');
  if (e.altKey) partes.push('Alt');
  let tecla;
  if (/^Key[A-Z]$/.test(e.code)) tecla = e.code.slice(3);          // independiente de la distribución (Alt+N en macOS da «˜»)
  else if (/^F\d+$/.test(e.key)) tecla = e.key;
  else tecla = SIMBOLOS[e.key] ?? (e.key.length === 1 ? e.key : e.key);
  // En teclados españoles «/» exige Mayús: para símbolos se ignora Mayús.
  if (e.shiftKey && /^[A-Z]$|^F\d+$/.test(tecla)) partes.push('Mayús');
  partes.push(tecla);
  return partes.join('+');
}

export function instalarAtajos() {
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || hayMenuAbierto() || document.querySelector('dialog[open]')) return;
    const teclas = teclasDeEvento(e);
    const atajo = ATAJOS.find((a) => a.teclas === teclas);
    if (!atajo) return;
    if (!atajo.enCampos && esCampoDeTexto(e.target)) return;
    if (atajo.cuando && !atajo.cuando()) return;
    e.preventDefault();
    if (atajo.ejecutar) atajo.ejecutar();
    else ejecutar(atajo.accion);
  });
}

export function mostrarAtajos() {
  const filas = ATAJOS.map((a) => [a.teclas, a.descripcion ?? ACCIONES[a.accion].etiqueta]);
  const tabla = (titulo, datos) => html`
    <table class="tabla tabla--atajos">
      <caption>${titulo}</caption>
      <thead><tr><th scope="col">Teclas</th><th scope="col">Qué hace</th></tr></thead>
      <tbody>${datos.map(([t, d]) => html`<tr><td><kbd>${t}</kbd></td><td>${d}</td></tr>`)}</tbody>
    </table>`;
  abrirDialogo({
    titulo: 'Atajos de teclado',
    clase: 'dialogo--ancho',
    contenido: html`
      <p>Todo Clorofila se puede usar sin ratón. En macOS, <kbd>Ctrl</kbd> equivale a <kbd>Cmd</kbd>.</p>
      ${tabla('Comandos', filas)}
      ${tabla('Moverse por la interfaz', NAVEGACION)}`,
  });
}
