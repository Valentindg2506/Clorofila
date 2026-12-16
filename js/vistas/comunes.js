// Piezas de interfaz reutilizadas por varias vistas.

import { html } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import { estadoRiego, etiquetaLuz, UBICACIONES, CUIDADOS } from '../logica/datos.js';

// El estado del riego nunca depende solo del color: icono + texto.
const ICONO_RIEGO = { atrasada: 'alerta', hoy: 'gota', pronto: 'reloj', aldia: 'check' };

export function insigniaRiego(planta, hoy) {
  const e = estadoRiego(planta, hoy);
  return html`<span class="insignia insignia--${e.tipo}">${icono(ICONO_RIEGO[e.tipo])}<span>${e.texto}</span></span>`;
}

export const ubicacion = (valor) => UBICACIONES.find((u) => u.valor === valor) ?? { etiqueta: valor, icono: 'hoja' };

export function cabeceraVista({ titulo, subtitulo = '', acciones = '' }) {
  return html`
    <header class="cabecera-vista">
      <div>
        <h1 class="cabecera-vista__titulo" data-titulo-vista tabindex="-1">${titulo}</h1>
        ${subtitulo ? html`<p class="cabecera-vista__subtitulo">${subtitulo}</p>` : ''}
      </div>
      ${acciones ? html`<div class="cabecera-vista__acciones">${acciones}</div>` : ''}
    </header>`;
}

export function estadoVacio({ icono: nombre = 'hoja', titulo, texto, accion = '' }) {
  return html`
    <div class="estado-vacio">
      ${icono(nombre, 'estado-vacio__icono')}
      <h2 class="estado-vacio__titulo">${titulo}</h2>
      <p>${texto}</p>
      ${accion}
    </div>`;
}

export function medidorLuz(valor) {
  return html`<span class="luz"><span class="luz__barra" aria-hidden="true"><span style="width:${Number(valor)}%"></span></span>${etiquetaLuz(valor)}</span>`;
}

export function tarjetaPlanta(p, { hoy, seleccionada }) {
  const u = ubicacion(p.ubicacion);
  const cuidados = CUIDADOS.filter((c) => p.cuidados?.includes(c.valor));
  const familiaVisual = p.categoria === 'Cactus' ? 'cactus'
    : ['Suculenta', 'Bonsái'].includes(p.categoria) ? 'suculenta'
      : p.categoria === 'Orquídea' ? 'orquidea'
        : p.categoria === 'Aromática' ? 'aromatica' : 'hoja';
  return html`
    <li class="rejilla__celda">
      <article class="tarjeta-planta${seleccionada ? ' tarjeta-planta--seleccionada' : ''}" data-planta="${p.id}" aria-labelledby="nombre-${p.id}">
        <div class="tarjeta-planta__arte tarjeta-planta__arte--${familiaVisual}" aria-hidden="true">
          <span class="tarjeta-planta__arte-etiqueta">HERBARIO DOMÉSTICO</span>
          <svg viewBox="0 0 180 140" focusable="false"><path class="arte__tallo" d="M91 111c0-25-3-50-1-82m0 53c-23-8-35-20-37-38 23 2 36 13 37 38Zm-1-17c15-4 25-16 26-34-18 5-27 17-26 34Zm2 37c22-11 38-12 52-4-12 16-30 20-52 4Zm-1-14c-19-3-31-13-34-29 19 1 31 10 34 29Z"/><path class="arte__maceta" d="M65 107h52l-7 26H73z"/><path class="arte__base" d="M59 134h64"/></svg>
          <span class="tarjeta-planta__arte-inicial">${p.categoria === 'Orquídea' ? 'Ph.' : p.categoria === 'Cactus' ? 'Ca.' : p.categoria === 'Aromática' ? 'Ar.' : 'Pl.'}</span>
        </div>
        <header class="tarjeta-planta__cabecera">
          <h2 class="tarjeta-planta__titulo">
            <button type="button" class="tarjeta-planta__nombre" id="nombre-${p.id}" aria-pressed="${String(seleccionada)}" data-seleccionar="${p.id}" data-foco="sel-${p.id}">
              <span class="tarjeta-planta__check" aria-hidden="true">${icono('check')}</span>${p.nombre}
            </button>
          </h2>
          ${seleccionada ? html`<span class="chip chip--seleccion" aria-hidden="true">Seleccionada</span>` : ''}
          <button type="button" class="boton boton--icono boton--fantasma" data-menu-planta="${p.id}" data-foco="mas-${p.id}"
            aria-haspopup="menu" aria-expanded="false" aria-label="Más acciones para «${p.nombre}»">${icono('puntos')}</button>
        </header>
        ${p.especie ? html`<p class="tarjeta-planta__especie">${p.especie}</p>` : ''}
        <p class="tarjeta-planta__riego">${insigniaRiego(p, hoy)}</p>
        <dl class="tarjeta-planta__datos">
          <div><dt>Categoría</dt><dd>${p.categoria}</dd></div>
          <div><dt>Ubicación</dt><dd>${icono(u.icono)} ${u.etiqueta}</dd></div>
          <div><dt>Riego</dt><dd>Cada ${p.frecuencia} ${p.frecuencia === 1 ? 'día' : 'días'}</dd></div>
          <div><dt>Luz</dt><dd>${medidorLuz(p.luz)}</dd></div>
        </dl>
        ${cuidados.length ? html`<ul class="etiquetas" aria-label="Otros cuidados">${cuidados.map((c) => html`<li class="chip">${icono(c.icono)} ${c.corta}</li>`)}</ul>` : ''}
        <footer class="tarjeta-planta__acciones">
          <a class="boton boton--secundario boton--pequeno" href="#/plantas/${p.id}" data-foco="ficha-${p.id}">
            ${icono('buscar')}<span>Ficha<span class="solo-lector"> de «${p.nombre}»</span></span>
          </a>
          <button type="button" class="boton boton--primario boton--pequeno" data-regar="${p.id}" data-foco="regar-${p.id}"
            ${p.ultimoRiego === hoy ? html`aria-disabled="true" aria-describedby="regada-${p.id}"` : ''}>
            ${icono('gota')}<span>Regar<span class="solo-lector"> «${p.nombre}»</span></span>
          </button>
          ${p.ultimoRiego === hoy ? html`<span class="texto-suave texto-pequeno" id="regada-${p.id}">${icono('check')} Regada hoy</span>` : ''}
          <a class="boton boton--secundario boton--pequeno" href="#/plantas/${p.id}/editar" data-foco="editar-${p.id}">
            ${icono('editar')}<span>Editar<span class="solo-lector"> «${p.nombre}»</span></span>
          </a>
        </footer>
      </article>
    </li>`;
}
