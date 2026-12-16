// Vista «Mis plantas»: filtros que cambian la vista (no la pantalla), selección
// de una planta para las acciones de la barra y menú contextual por elemento.

import { html, pintar, conservarFoco, retrasar } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { CATEGORIAS, UBICACIONES, FILTROS_VACIOS, filtrarPlantas, hayFiltros, hoyISO } from '../logica/datos.js';
import { regar, elementosContextoPlanta, consumirPeticionBusqueda } from '../interfaz/acciones.js';
import { anunciar } from '../interfaz/dialogos.js';
import { Menu } from '../interfaz/menu.js';
import { cabeceraVista, estadoVacio, tarjetaPlanta } from './comunes.js';

let filtros = { ...FILTROS_VACIOS };
let raiz = null;
let avisadoSeleccion = false;
const anunciarRecuento = retrasar((t) => anunciar(t), 600);

const opciones = (lista, actual) => lista.map(({ valor, etiqueta }) => html`<option value="${valor}" ${valor === actual ? html`selected` : ''}>${etiqueta}</option>`);

function barraFiltros() {
  return html`
    <form class="filtros" role="search" aria-label="Filtrar plantas" data-filtros>
      <div class="campo campo--busqueda">
        <label for="filtro-texto" class="campo__etiqueta">Buscar</label>
        <div class="campo__con-icono">${icono('buscar')}
          <input id="filtro-texto" class="control" type="search" name="texto" value="${filtros.texto}" placeholder="Nombre o especie" autocomplete="off" data-foco="filtro-texto">
        </div>
      </div>
      <div class="campo">
        <label for="filtro-categoria" class="campo__etiqueta">Categoría</label>
        <select id="filtro-categoria" class="control" name="categoria">${opciones([{ valor: '', etiqueta: 'Todas' }, ...CATEGORIAS.map((c) => ({ valor: c, etiqueta: c }))], filtros.categoria)}</select>
      </div>
      <div class="campo">
        <label for="filtro-ubicacion" class="campo__etiqueta">Ubicación</label>
        <select id="filtro-ubicacion" class="control" name="ubicacion">${opciones([{ valor: '', etiqueta: 'Todas' }, ...UBICACIONES], filtros.ubicacion)}</select>
      </div>
      <div class="campo">
        <label for="filtro-orden" class="campo__etiqueta">Ordenar por</label>
        <select id="filtro-orden" class="control" name="orden">${opciones([
          { valor: 'riego', etiqueta: 'Próximo riego' }, { valor: 'nombre', etiqueta: 'Nombre (A–Z)' }, { valor: 'reciente', etiqueta: 'Añadidas recientemente' }], filtros.orden)}</select>
      </div>
      <label class="casilla filtros__casilla"><input type="checkbox" name="soloPendientes" ${filtros.soloPendientes ? html`checked` : ''}> Solo las que toca regar</label>
      <span class="con-tooltip">
        <button type="button" class="boton boton--fantasma" data-limpiar aria-describedby="tip-limpiar">${icono('cerrar')}<span>Limpiar filtros</span></button>
        <span class="tooltip" role="tooltip" id="tip-limpiar">No hay ningún filtro aplicado.</span>
      </span>
    </form>`;
}

function listado() {
  const { plantas, seleccionId } = almacen.obtener();
  const hoy = hoyISO();
  const visibles = filtrarPlantas(plantas, filtros, hoy);
  const recuento = visibles.length === plantas.length
    ? `${plantas.length} ${plantas.length === 1 ? 'planta' : 'plantas'}`
    : `Mostrando ${visibles.length} de ${plantas.length} plantas`;
  let cuerpo;
  if (!plantas.length) {
    cuerpo = estadoVacio({ titulo: 'Tu colección está vacía', texto: 'Empieza por la planta que tengas más a mano.', accion: html`<a class="boton boton--primario" href="#/plantas/nueva">${icono('mas')}<span>Nueva planta</span></a>` });
  } else if (!visibles.length) {
    cuerpo = estadoVacio({
      icono: 'buscar',
      titulo: 'Ninguna planta coincide',
      texto: filtros.texto ? `No hay plantas que contengan «${filtros.texto}» con los filtros actuales. Prueba con otro nombre o con la especie.` : 'Ninguna planta cumple los filtros elegidos.',
      accion: html`<button type="button" class="boton boton--secundario" data-limpiar data-foco="limpiar-vacio">Limpiar filtros</button>`,
    });
  } else {
    cuerpo = html`<ul class="rejilla" aria-label="Plantas">${visibles.map((p) => tarjetaPlanta(p, { hoy, seleccionada: p.id === seleccionId }))}</ul>`;
  }
  return { recuento, cuerpo };
}

function pintarListado() {
  const { recuento, cuerpo } = listado();
  raiz.querySelector('[data-recuento]').textContent = recuento;
  pintar(raiz.querySelector('[data-listado]'), cuerpo);
  const limpiar = raiz.querySelector('[data-filtros] [data-limpiar]');
  const activos = hayFiltros(filtros);
  limpiar.setAttribute('aria-disabled', String(!activos));
  limpiar.closest('.con-tooltip').classList.toggle('con-tooltip--vacio', activos);
  return recuento;
}

function abrirMenuPlanta(id, { ancla = null, x = 0, y = 0 }) {
  const planta = almacen.plantaPorId(id);
  if (!planta) return;
  new Menu(() => elementosContextoPlanta(id), { etiqueta: `Acciones para «${planta.nombre}»` }).abrir({ ancla, x, y });
}

function leerFiltros(form) {
  const d = new FormData(form);
  filtros = { texto: d.get('texto') ?? '', categoria: d.get('categoria') ?? '', ubicacion: d.get('ubicacion') ?? '', orden: d.get('orden') ?? 'riego', soloPendientes: d.has('soloPendientes') };
}

export const vistaPlantas = {
  titulo: () => 'Mis plantas',
  montar(elemento) {
    raiz = elemento;
    const peticion = consumirPeticionBusqueda();
    if (typeof peticion === 'string') filtros = { ...FILTROS_VACIOS, orden: filtros.orden, texto: peticion };
    pintar(raiz, html`
      ${cabeceraVista({ titulo: 'Mis plantas', acciones: html`<a class="boton boton--secundario" href="#/mapa">${icono('casa')}<span>Mapa del hogar</span></a><a class="boton boton--primario" href="#/plantas/nueva">${icono('mas')}<span>Nueva planta</span></a>` })}
      ${barraFiltros()}
      <p class="recuento" data-recuento></p>
      <div data-listado></div>`);
    pintarListado();
    const form = raiz.querySelector('[data-filtros]');

    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', () => { leerFiltros(form); anunciarRecuento(pintarListado()); });

    raiz.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-limpiar]')) {
        if (!hayFiltros(filtros)) { anunciar('No hay ningún filtro aplicado.'); return; }
        filtros = { ...FILTROS_VACIOS, orden: filtros.orden };
        form.reset();
        form.elements.orden.value = filtros.orden;
        anunciar(`Filtros quitados. ${pintarListado()}.`);
        form.elements.texto.focus();
        return;
      }
      const sel = t.closest('[data-seleccionar]');
      if (sel) {
        const id = sel.dataset.seleccionar;
        const nueva = almacen.obtener().seleccionId === id ? null : id;
        almacen.seleccionar(nueva);
        const nombre = almacen.plantaPorId(id).nombre;
        anunciar(nueva
          ? `«${nombre}» seleccionada.${avisadoSeleccion ? '' : ' Ya puedes regarla, editarla o eliminarla desde la barra de herramientas o el menú Edición.'}`
          : `«${nombre}» ya no está seleccionada.`);
        avisadoSeleccion = true;
        return;
      }
      const regarBoton = t.closest('[data-regar]');
      if (regarBoton) {
        if (regarBoton.getAttribute('aria-disabled') === 'true') anunciar('Esta planta ya tiene registrado el riego de hoy.');
        else regar(regarBoton.dataset.regar);
        return;
      }
      const mas = t.closest('[data-menu-planta]');
      if (mas) abrirMenuPlanta(mas.dataset.menuPlanta, { ancla: mas });
    });

    raiz.addEventListener('contextmenu', (e) => {
      const tarjeta = e.target.closest('[data-planta]');
      if (!tarjeta) return;
      e.preventDefault();
      tarjeta.querySelector('[data-seleccionar]').focus();
      abrirMenuPlanta(tarjeta.dataset.planta, { x: e.clientX, y: e.clientY });
    });

    raiz.addEventListener('keydown', (e) => {
      const tarjeta = e.target.closest('[data-planta]');
      if (!tarjeta || !((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu')) return;
      e.preventDefault();
      const caja = e.target.getBoundingClientRect();
      abrirMenuPlanta(tarjeta.dataset.planta, { x: caja.left, y: caja.bottom + 4 });
    });

    if (peticion) {
      const campo = raiz.querySelector('#filtro-texto');
      requestAnimationFrame(() => campo.focus());
    }
  },
  actualizar() {
    conservarFoco(raiz, pintarListado);
  },
};
