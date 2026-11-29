// Vista «Diario»: historial de cuidados en una tabla, con filtros y carga progresiva.

import { html, pintar, conservarFoco } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { TIPOS_REGISTRO, formatearFechaCorta } from '../logica/datos.js';
import { anunciar } from '../interfaz/dialogos.js';
import { cabeceraVista, estadoVacio } from './comunes.js';

const POR_PAGINA = 25;
let raiz = null;
let filtro = { planta: '', tipo: '' };
let limite = POR_PAGINA;

function filtrados() {
  return almacen.obtener().diario.filter((r) => (!filtro.planta || r.plantaId === filtro.planta) && (!filtro.tipo || r.tipo === filtro.tipo));
}

function tabla() {
  const lista = filtrados();
  if (!lista.length) return estadoVacio({ icono: 'libro', titulo: 'No hay registros', texto: 'Con estos filtros no aparece ninguna actividad. Prueba con «Todas».' });
  const visibles = lista.slice(0, limite);
  return html`
    <div class="tabla-desplazable" tabindex="0" role="region" aria-labelledby="titulo-tabla-diario">
      <table class="tabla">
        <caption id="titulo-tabla-diario">Actividad registrada · ${visibles.length} de ${lista.length}</caption>
        <thead><tr><th scope="col">Fecha</th><th scope="col">Planta</th><th scope="col">Actividad</th></tr></thead>
        <tbody>${visibles.map((r) => html`
          <tr>
            <td><time datetime="${r.fecha}">${formatearFechaCorta(r.fecha)}</time></td>
            <th scope="row">${r.nombre}</th>
            <td><span class="actividad actividad--${r.tipo}">${icono(TIPOS_REGISTRO[r.tipo].icono)} ${TIPOS_REGISTRO[r.tipo].etiqueta}</span></td>
          </tr>`)}</tbody>
      </table>
    </div>
    ${lista.length > limite ? html`<p class="centrado"><button type="button" class="boton boton--secundario" data-mas data-foco="mostrar-mas">Mostrar ${Math.min(POR_PAGINA, lista.length - limite)} más</button></p>` : ''}`;
}

function filtros() {
  const plantas = [...almacen.obtener().plantas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const tipos = [['', 'Todas'], ...Object.entries(TIPOS_REGISTRO).map(([k, v]) => [k, v.etiqueta === 'Alta en la colección' ? 'Altas' : `${v.etiqueta}s`])];
  return html`
    <form class="filtros" aria-label="Filtrar el diario" data-filtros-diario>
      <div class="campo">
        <label for="diario-planta" class="campo__etiqueta">Planta</label>
        <select id="diario-planta" class="control" name="planta">
          <option value="">Todas</option>
          ${plantas.map((p) => html`<option value="${p.id}" ${p.id === filtro.planta ? html`selected` : ''}>${p.nombre}</option>`)}
        </select>
      </div>
      <fieldset class="campo grupo-opciones grupo-opciones--en-linea">
        <legend class="campo__etiqueta">Actividad</legend>
        ${tipos.map(([v, t]) => html`<label class="casilla"><input type="radio" name="tipo" value="${v}" ${v === filtro.tipo ? html`checked` : ''}> ${t}</label>`)}
      </fieldset>
    </form>`;
}

export const vistaDiario = {
  titulo: () => 'Diario',
  montar(elemento) {
    raiz = elemento;
    limite = POR_PAGINA;
    pintar(raiz, html`${cabeceraVista({ titulo: 'Diario de cuidados', subtitulo: 'Todo lo que has hecho por tus plantas, del más reciente al más antiguo.' })}${filtros()}<div data-tabla></div>`);
    pintar(raiz.querySelector('[data-tabla]'), tabla());
    raiz.querySelector('[data-filtros-diario]').addEventListener('change', (e) => {
      filtro = { ...filtro, [e.target.name]: e.target.value };
      limite = POR_PAGINA;
      pintar(raiz.querySelector('[data-tabla]'), tabla());
      anunciar(`${filtrados().length} registros.`);
    });
    raiz.addEventListener('click', (e) => {
      if (!e.target.closest('[data-mas]')) return;
      limite += POR_PAGINA;
      conservarFoco(raiz, () => pintar(raiz.querySelector('[data-tabla]'), tabla()));
      anunciar(`Mostrando ${Math.min(limite, filtrados().length)} registros.`);
    });
  },
  actualizar() {
    conservarFoco(raiz, () => pintar(raiz.querySelector('[data-tabla]'), tabla()));
  },
};
