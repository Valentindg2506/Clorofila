// Tres formas de avisar, de menos a más intrusiva:
//  · anunciar(): solo para el lector de pantalla (región aria-live).
//  · avisar():   toast que desaparece solo, con acción opcional (Deshacer).
//  · confirmar(): diálogo modal, reservado para lo irreversible.

import { html, pintar } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';

let secuencia = 0;

function escribirEn(id, texto) {
  const region = document.getElementById(id);
  if (!region) return;
  region.textContent = '';
  // Vaciar y escribir en otro ciclo: así se anuncia aunque el texto se repita.
  setTimeout(() => { region.textContent = texto; }, 60);
}

export const anunciar = (texto) => escribirEn('anunciador', texto);
export const alertar = (texto) => escribirEn('alerta', texto);

const ICONO_TIPO = { exito: 'check', info: 'info', aviso: 'alerta', error: 'alerta' };
const MAX_TOASTS = 3;

export function avisar({ mensaje, tipo = 'info', accion = null, duracion = 7000 }) {
  const zona = document.getElementById('toasts');
  const toast = document.createElement('div');
  toast.className = `toast toast--${tipo}`;
  pintar(toast, html`
    ${icono(ICONO_TIPO[tipo], 'toast__icono')}
    <p class="toast__mensaje">${mensaje}</p>
    ${accion ? html`<button type="button" class="boton boton--pequeno boton--secundario" data-accion-toast>${accion.etiqueta}</button>` : ''}
    <button type="button" class="boton boton--icono boton--fantasma boton--pequeno" data-cerrar-toast aria-label="Cerrar aviso">${icono('cerrar')}</button>`);
  zona.append(toast);
  while (zona.children.length > MAX_TOASTS) zona.firstElementChild.remove();

  // WCAG 2.2.1: el tiempo se detiene mientras el usuario está encima o dentro del aviso.
  let restante = duracion;
  let inicio = 0;
  let temporizador = null;
  let pausas = 0;
  const quitar = () => {
    clearTimeout(temporizador);
    const teniaFoco = toast.contains(document.activeElement);
    toast.remove();
    if (teniaFoco) document.querySelector('[data-titulo-vista]')?.focus();
  };
  const reanudar = () => { inicio = Date.now(); temporizador = setTimeout(quitar, restante); };
  const pausar = () => { if (pausas++ === 0) { clearTimeout(temporizador); restante = Math.max(1500, restante - (Date.now() - inicio)); } };
  const seguir = () => { if (--pausas <= 0) { pausas = 0; reanudar(); } };
  toast.addEventListener('pointerenter', pausar);
  toast.addEventListener('pointerleave', seguir);
  toast.addEventListener('focusin', pausar);
  toast.addEventListener('focusout', seguir);
  toast.querySelector('[data-cerrar-toast]').addEventListener('click', quitar);
  toast.querySelector('[data-accion-toast]')?.addEventListener('click', () => { quitar(); accion.alPulsar(); });
  reanudar();

  anunciar(accion?.pista ? `${mensaje} ${accion.pista}` : mensaje);
}

function devolverFoco(previo) {
  if (previo?.isConnected) previo.focus();
  else document.querySelector('[data-titulo-vista]')?.focus();
}

// Modal con título claro, consecuencia concreta y Cancelar. En las destructivas
// el foco empieza en Cancelar: pulsar Intro sin leer no borra nada.
export function confirmar({ titulo, mensaje, detalle = '', aceptar = 'Aceptar', cancelar = 'Cancelar', peligro = false }) {
  return new Promise((resolver) => {
    const previo = document.activeElement;
    const id = `dialogo-${++secuencia}`;
    const dialogo = document.createElement('dialog');
    dialogo.className = `dialogo${peligro ? ' dialogo--peligro' : ''}`;
    dialogo.setAttribute('aria-labelledby', `${id}-titulo`);
    dialogo.setAttribute('aria-describedby', `${id}-mensaje`);
    pintar(dialogo, html`
      <form method="dialog" class="dialogo__marco">
        <header class="dialogo__cabecera">
          ${icono(peligro ? 'alerta' : 'info', 'dialogo__icono')}
          <h2 id="${id}-titulo" class="dialogo__titulo">${titulo}</h2>
        </header>
        <div class="dialogo__cuerpo">
          <p id="${id}-mensaje">${mensaje}</p>
          ${detalle ? html`<p class="texto-suave">${detalle}</p>` : ''}
        </div>
        <footer class="dialogo__pie">
          <button value="cancelar" class="boton boton--secundario" data-cancelar>${cancelar}</button>
          <button value="aceptar" class="boton ${peligro ? 'boton--peligro' : 'boton--primario'}" data-aceptar>${aceptar}</button>
        </footer>
      </form>`);
    document.body.append(dialogo);
    dialogo.addEventListener('close', () => {
      const ok = dialogo.returnValue === 'aceptar';
      dialogo.remove();
      devolverFoco(previo);
      resolver(ok);
    }, { once: true });
    dialogo.showModal();
    dialogo.querySelector(peligro ? '[data-cancelar]' : '[data-aceptar]').focus();
  });
}

// Diálogo genérico con contenido propio (atajos, preferencias).
export function abrirDialogo({ titulo, contenido, alMontar = null, clase = '' }) {
  const previo = document.activeElement;
  const id = `dialogo-${++secuencia}`;
  const dialogo = document.createElement('dialog');
  dialogo.className = `dialogo ${clase}`;
  dialogo.setAttribute('aria-labelledby', `${id}-titulo`);
  pintar(dialogo, html`
    <div class="dialogo__marco">
      <header class="dialogo__cabecera">
        <h2 id="${id}-titulo" class="dialogo__titulo">${titulo}</h2>
        <button type="button" class="boton boton--icono boton--fantasma dialogo__cerrar" data-cerrar aria-label="Cerrar">${icono('cerrar')}</button>
      </header>
      <div class="dialogo__cuerpo">${contenido}</div>
      <footer class="dialogo__pie"><button type="button" class="boton boton--primario" data-cerrar>Cerrar</button></footer>
    </div>`);
  document.body.append(dialogo);
  const cerrar = () => dialogo.close();
  dialogo.querySelectorAll('[data-cerrar]').forEach((b) => b.addEventListener('click', cerrar));
  dialogo.addEventListener('close', () => { dialogo.remove(); devolverFoco(previo); }, { once: true });
  dialogo.showModal();
  alMontar?.(dialogo, cerrar);
  return { dialogo, cerrar };
}
