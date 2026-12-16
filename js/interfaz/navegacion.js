// Navegación principal por tareas (no por tablas): lateral en escritorio y
// barra inferior de 4 destinos en móvil. La sección actual se marca con aria-current.

import { html, pintar, conservarFoco } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { necesitaRiego } from '../logica/datos.js';
import { rutaActual } from '../nucleo/enrutador.js';

const SECCIONES = [
  { id: 'hoy', href: '#/hoy', etiqueta: 'Hoy', icono: 'calendario', rutas: ['hoy'] },
  { id: 'plantas', href: '#/plantas', etiqueta: 'Mis plantas', icono: 'hoja', rutas: ['plantas', 'formulario', 'ficha'] },
  { id: 'mapa', href: '#/mapa', etiqueta: 'Mapa', icono: 'casa', rutas: ['mapa'] },
  { id: 'diario', href: '#/diario', etiqueta: 'Diario', icono: 'libro', rutas: ['diario'] },
  { id: 'informe', href: '#/informe', etiqueta: 'Informe', icono: 'grafico', rutas: ['informe', 'estilos'] },
];

let contenedores = [];

export function montarNavegacion(...elementos) {
  contenedores = elementos;
  refrescarNavegacion();
}

export function refrescarNavegacion() {
  const { plantas } = almacen.obtener();
  const pendientes = plantas.filter((p) => necesitaRiego(p)).length;
  const ruta = rutaActual()?.id;
  const contador = {
    hoy: pendientes ? html`<span class="contador" aria-hidden="true">${pendientes}</span><span class="solo-lector">, ${pendientes} por regar</span>` : '',
    plantas: html`<span class="contador contador--neutro" aria-hidden="true">${plantas.length}</span><span class="solo-lector">, ${plantas.length} en total</span>`,
  };
  for (const nav of contenedores) {
    conservarFoco(nav, () => pintar(nav, html`<ul class="navegacion__lista">${SECCIONES.map((s) => html`
      <li><a class="navegacion__enlace" href="${s.href}" data-foco="nav-${s.id}" ${s.rutas.includes(ruta) ? html`aria-current="page"` : ''}>
        ${icono(s.icono)}<span class="navegacion__texto">${s.etiqueta}</span>${contador[s.id] ?? ''}
      </a></li>`)}</ul>`));
  }
}
