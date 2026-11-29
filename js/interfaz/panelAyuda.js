// Panel de ayuda contextual NO modal: se puede seguir trabajando con él abierto.

import { html, pintar } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import { preferencias, cambiarPreferencia } from '../nucleo/preferencias.js';
import { rutaActual } from '../nucleo/enrutador.js';

const AYUDAS = {
  hoy: ['También puedes usar la voz: pulsa «Hablar» (Alt+H) y di, por ejemplo, «riega la albahaca» o «¿qué toca regar hoy?».',
    'Aquí ves solo lo que toca hoy: las plantas con riego pendiente aparecen primero, empezando por las que llevan más retraso.',
    'Al pulsar «Regar» se anota el riego con la fecha de hoy. Si te equivocas, pulsa «Deshacer» en el aviso o Control+Z.'],
  plantas: ['Pulsa el nombre de una planta para seleccionarla. Así se activan Editar, Regar y Eliminar en la barra de herramientas y en el menú Edición.',
    'Los filtros cambian lo que ves, pero no cambian de pantalla. «Limpiar filtros» vuelve a mostrarlas todas.',
    'Con el botón de tres puntos, el clic derecho o Mayús+F10 se abre el menú de esa planta.'],
  formulario: ['Los campos con asterisco (*) son obligatorios. Cada campo se comprueba al salir de él, y todos antes de guardar.',
    'La frecuencia de riego solo admite números. La fecha del último riego no puede ser futura ni anterior al día en que conseguiste la planta.',
    'Control+S guarda igual que el botón. Si sales con cambios sin guardar, se te pedirá confirmación.'],
  diario: ['El diario recoge cada riego, abonado y alta, del más reciente al más antiguo.',
    'Filtra por planta o por tipo de actividad para encontrar un registro concreto.'],
  informe: ['Las métricas se calculan con lo que haces en la aplicación: tasa de éxito, tiempo y errores de cada tarea.',
    'El editor de temas no deja aplicar combinaciones de color que no cumplan el contraste mínimo de WCAG 2.2 AA.'],
  estilos: ['La guía de estilos recoge los tokens de diseño y los estados de cada control. Es la referencia que siguen todas las pantallas.'],
};

let panel = null;

export function montarPanelAyuda(elemento) {
  panel = elemento;
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-cerrar-ayuda]')) cerrar();
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); cerrar(); }
  });
  refrescarPanelAyuda();
}

function cerrar() {
  cambiarPreferencia('panelAyuda', false);
  document.querySelector('[data-titulo-vista]')?.focus();
}

export function refrescarPanelAyuda() {
  if (!panel) return;
  const visible = preferencias().panelAyuda;
  panel.hidden = !visible;
  if (!visible) return;
  const consejos = AYUDAS[rutaActual()?.id] ?? AYUDAS.hoy;
  const teniaFoco = panel.contains(document.activeElement);
  pintar(panel, html`
    <div class="panel-ayuda__cabecera">
      <h2 id="titulo-ayuda" class="panel-ayuda__titulo">${icono('ayuda')} Ayuda</h2>
      <button type="button" class="boton boton--icono boton--fantasma" data-cerrar-ayuda aria-label="Cerrar el panel de ayuda">${icono('cerrar')}</button>
    </div>
    <ul class="panel-ayuda__lista">${consejos.map((c) => html`<li>${c}</li>`)}</ul>
    <p class="texto-suave">Consulta todos los atajos en Ayuda › Atajos de teclado (<kbd>Ctrl+/</kbd>).</p>`);
  if (teniaFoco) panel.querySelector('[data-cerrar-ayuda]').focus();
}
