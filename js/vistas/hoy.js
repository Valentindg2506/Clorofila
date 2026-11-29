// Vista «Hoy»: la tarea principal del usuario (regar lo que toca) a un solo clic.

import { html, pintar, conservarFoco } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { hoyISO, estadoRiego, formatearFechaLarga, formatearFechaCorta, proximoRiego } from '../logica/datos.js';
import { regar, ejecutar } from '../interfaz/acciones.js';
import { cabeceraVista, estadoVacio, insigniaRiego, ubicacion } from './comunes.js';

let raiz = null;

function filaPendiente({ p }, hoy) {
  const u = ubicacion(p.ubicacion);
  return html`
    <li class="fila-planta">
      <div class="fila-planta__info">
        <h3 class="fila-planta__nombre">${p.nombre}</h3>
        <p class="fila-planta__detalle">${icono(u.icono)} ${u.etiqueta} · cada ${p.frecuencia} días</p>
      </div>
      ${insigniaRiego(p, hoy)}
      <button type="button" class="boton boton--primario" data-regar="${p.id}" data-foco="regar-${p.id}">
        ${icono('gota')}<span>Regar<span class="solo-lector"> «${p.nombre}»</span></span>
      </button>
    </li>`;
}

function contenido() {
  const hoy = hoyISO();
  const { plantas } = almacen.obtener();
  const cabecera = cabeceraVista({ titulo: 'Hoy', subtitulo: formatearFechaLarga(hoy).replace(/^./, (c) => c.toUpperCase()) });
  if (!plantas.length) {
    return html`${cabecera}${estadoVacio({
      titulo: 'Aún no tienes plantas',
      texto: 'Añade la primera y Clorofila te dirá cuándo toca regarla.',
      accion: html`<a class="boton boton--primario" href="#/plantas/nueva">${icono('mas')}<span>Nueva planta</span></a>`,
    })}`;
  }
  const conEstado = plantas.map((p) => ({ p, e: estadoRiego(p, hoy) }));
  const pendientes = conEstado.filter((x) => x.e.dias <= 0).sort((a, b) => a.e.dias - b.e.dias || a.p.nombre.localeCompare(b.p.nombre, 'es'));
  const proximas = conEstado.filter((x) => x.e.dias > 0 && x.e.dias <= 7).sort((a, b) => a.e.dias - b.e.dias);
  const atrasadas = pendientes.filter((x) => x.e.dias < 0).length;

  return html`
    ${cabecera}
    <ul class="resumen" aria-label="Resumen del día">
      <li class="cifra cifra--${pendientes.length ? 'aviso' : 'exito'}"><span class="cifra__valor">${pendientes.length}</span><span class="cifra__etiqueta">por regar hoy</span></li>
      <li class="cifra cifra--${atrasadas ? 'error' : 'neutro'}"><span class="cifra__valor">${atrasadas}</span><span class="cifra__etiqueta">con retraso</span></li>
      <li class="cifra cifra--exito"><span class="cifra__valor">${plantas.length - pendientes.length}</span><span class="cifra__etiqueta">al día</span></li>
    </ul>

    <section class="seccion" aria-labelledby="titulo-pendientes">
      <div class="seccion__cabecera">
        <h2 id="titulo-pendientes" class="seccion__titulo">Toca regar</h2>
        ${pendientes.length > 1 ? html`<button type="button" class="boton boton--secundario" data-regar-todas data-foco="regar-todas">${icono('gota')}<span>Regar las ${pendientes.length}</span></button>` : ''}
      </div>
      ${pendientes.length
        ? html`<ul class="lista-filas">${pendientes.map((x) => filaPendiente(x, hoy))}</ul>`
        : estadoVacio({ icono: 'check', titulo: 'Todo al día', texto: 'Ninguna planta necesita agua hoy. Vuelve mañana o revisa los próximos riegos.' })}
    </section>

    <section class="seccion" aria-labelledby="titulo-proximos">
      <h2 id="titulo-proximos" class="seccion__titulo">Próximos 7 días</h2>
      ${proximas.length
        ? html`<ol class="lista-proximos">${proximas.map(({ p, e }) => html`
            <li><time datetime="${proximoRiego(p)}">${formatearFechaCorta(proximoRiego(p))}</time><span>${p.nombre}</span><span class="texto-suave">${e.dias === 1 ? 'mañana' : `dentro de ${e.dias} días`}</span></li>`)}</ol>`
        : html`<p class="texto-suave">No hay riegos previstos esta semana.</p>`}
    </section>`;
}

export const vistaHoy = {
  titulo: () => 'Hoy',
  montar(elemento) {
    raiz = elemento;
    raiz.addEventListener('click', (e) => {
      const boton = e.target.closest('[data-regar]');
      if (boton) regar(boton.dataset.regar);
      if (e.target.closest('[data-regar-todas]')) ejecutar('regarPendientes');
    });
    pintar(raiz, contenido());
  },
  actualizar() {
    conservarFoco(raiz, () => pintar(raiz, contenido()));
  },
};
