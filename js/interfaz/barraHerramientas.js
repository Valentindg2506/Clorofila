// Barra de herramientas (role="toolbar"): comandos frecuentes siempre a la vista,
// con icono + etiqueta + atajo visible. Se recorre con las flechas (un solo Tab para entrar).
// Lo no disponible se desactiva (aria-disabled) y explica por qué; no se oculta.

import { html, pintar, atajoAria } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { preferencias } from '../nucleo/preferencias.js';
import { ACCIONES, ejecutar, estaHabilitada, motivo } from './acciones.js';

const BOTONES = ['nuevaPlanta', 'buscar', 'hablar', 'regarSeleccionada', 'editarSeleccionada', 'deshacer'];
let barra = null;

export function montarBarraHerramientas(elemento) {
  barra = elemento;
  pintar(barra, html`
    <div class="barra-herramientas__grupo">
      ${BOTONES.map((id, i) => {
        const a = ACCIONES[id];
        return html`
          <span class="con-tooltip">
            <button type="button" class="boton ${i === 0 ? 'boton--primario' : 'boton--secundario'}" data-accion="${id}" tabindex="${i === 0 ? 0 : -1}"
              ${a.atajo ? html`aria-keyshortcuts="${atajoAria(a.atajo)}"` : ''} aria-describedby="tip-${id}">
              ${icono(a.icono)}<span>${a.etiquetaCorta ?? a.etiqueta}</span>${a.atajo ? html`<kbd aria-hidden="true">${a.atajo}</kbd>` : ''}
            </button>
            <span class="tooltip" role="tooltip" id="tip-${id}"></span>
          </span>`;
      })}
    </div>
    <p class="seleccion-actual" data-seleccion></p>`);

  barra.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-accion]');
    if (boton) ejecutar(boton.dataset.accion);
    if (e.target.closest('[data-quitar-seleccion]')) {
      almacen.seleccionar(null);
      barra.querySelector('[data-accion]').focus();
    }
  });

  barra.addEventListener('keydown', (e) => {
    const botones = [...barra.querySelectorAll('button')];
    const i = botones.indexOf(document.activeElement);
    if (i < 0) return;
    const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: botones.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    const j = (destino + botones.length) % botones.length;
    botones.forEach((b, k) => { b.tabIndex = k === j ? 0 : -1; });
    botones[j].focus();
  });
  refrescarBarraHerramientas();
}

export function refrescarBarraHerramientas() {
  if (!barra) return;
  barra.hidden = !preferencias().barraHerramientas;
  for (const boton of barra.querySelectorAll('[data-accion]')) {
    const id = boton.dataset.accion;
    const habilitada = estaHabilitada(id);
    boton.setAttribute('aria-disabled', String(!habilitada));
    const descripcion = ACCIONES[id].descripcion?.() ?? '';
    barra.querySelector(`#tip-${id}`).textContent = habilitada ? descripcion : motivo(id);
    boton.closest('.con-tooltip').classList.toggle('con-tooltip--vacio', !(habilitada ? descripcion : motivo(id)));
  }
  const planta = almacen.plantaSeleccionada();
  const zona = barra.querySelector('[data-seleccion]');
  const conFoco = zona.contains(document.activeElement);
  pintar(zona, planta
    ? html`<span>Seleccionada: <strong>${planta.nombre}</strong></span>
      <button type="button" class="boton boton--fantasma boton--pequeno" data-quitar-seleccion tabindex="-1">${icono('cerrar')}<span>Quitar selección</span></button>`
    : html`<span class="texto-suave">Ninguna planta seleccionada</span>`);
  if (conFoco) barra.querySelector('[data-accion]').focus();
}
