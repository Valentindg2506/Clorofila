// Barra de menús (patrón ARIA «menubar») y menú de desbordamiento para móvil.
// Orden convencional: Archivo · Edición · Ver · menú del dominio (Plantas) · Ayuda.
// Máximo dos niveles y menos de diez entradas por menú; los separadores agrupan sin añadir nivel.

import { html, pintar } from '../nucleo/utilidades.js';
import { Menu, etiquetaConMnemonica } from './menu.js';
import { elementoMenu as e, SEPARADOR, submenu } from './acciones.js';

const subTema = () => submenu('Tema', 'T', () => [e('temaClaro'), e('temaOscuro'), e('temaAltoContraste'), SEPARADOR, e('temaPersonalizado')]);

export const MENUS = [
  {
    id: 'archivo', etiqueta: 'Archivo', mnemonica: 'A',
    elementos: () => [
      e('nuevaPlanta'), SEPARADOR,
      e('importar'), submenu('Exportar', 'E', () => [e('exportarJSON'), e('exportarCSV')]), SEPARADOR,
      e('restablecer'),
    ],
  },
  {
    id: 'edicion', etiqueta: 'Edición', mnemonica: 'E',
    elementos: () => [
      e('deshacer'), SEPARADOR,
      e('editarSeleccionada'), e('regarSeleccionada'), e('eliminarSeleccionada'), SEPARADOR,
      e('preferencias'),
    ],
  },
  {
    id: 'ver', etiqueta: 'Ver', mnemonica: 'V',
    elementos: () => [e('verBarra'), e('verAyuda'), SEPARADOR, e('densidadComoda'), e('densidadCompacta'), SEPARADOR, subTema()],
  },
  {
    id: 'plantas', etiqueta: 'Plantas', mnemonica: 'P',
    elementos: () => [e('irHoy'), e('irPlantas'), e('irDiario'), SEPARADOR, e('buscar'), e('regarPendientes'), SEPARADOR, e('hablar')],
  },
  {
    id: 'ayuda', etiqueta: 'Ayuda', mnemonica: 'u',
    elementos: () => [e('atajos'), e('ordenesVoz'), e('verAyuda'), SEPARADOR, e('guiaEstilos'), e('panelUsabilidad')],
  },
];

let enfocarPrimero = () => {};
export const enfocarBarraMenus = () => enfocarPrimero();

export function montarBarraMenus(lista) {
  pintar(lista, MENUS.map((m, i) => html`
    <li role="none">
      <button type="button" role="menuitem" id="barra-${m.id}" class="barra-menus__boton" aria-haspopup="menu" aria-expanded="false" tabindex="${i === 0 ? 0 : -1}" data-menu="${i}">${etiquetaConMnemonica(m.etiqueta, m.mnemonica)}</button>
    </li>`));
  const botones = [...lista.querySelectorAll('[data-menu]')];
  const total = botones.length;
  let abierto = -1;

  const menus = MENUS.map((m, i) => new Menu(m.elementos, {
    etiqueta: m.etiqueta,
    alNavegar: (direccion) => abrir((i + direccion + total) % total, 'primero'),
    alCerrar: () => { if (abierto === i) abierto = -1; },
  }));

  function enfocar(i) {
    botones.forEach((b, j) => { b.tabIndex = j === i ? 0 : -1; });
    botones[i].focus();
  }

  function abrir(i, foco) {
    enfocar(i);
    abierto = i;
    menus[i].abrir({ ancla: botones[i], foco });
  }

  enfocarPrimero = () => enfocar(0);

  lista.addEventListener('click', (ev) => {
    const boton = ev.target.closest('[data-menu]');
    if (!boton) return;
    const i = Number(boton.dataset.menu);
    if (menus[i].abierto) menus[i].cerrar({ devolverFoco: true });
    else abrir(i, 'primero');
  });

  // Con un menú abierto, pasar el ratón por otro título lo abre (comportamiento de escritorio).
  lista.addEventListener('pointerover', (ev) => {
    const boton = ev.target.closest('[data-menu]');
    if (!boton || abierto < 0) return;
    const i = Number(boton.dataset.menu);
    if (i !== abierto) abrir(i, null);
  });

  lista.addEventListener('keydown', (ev) => {
    const i = botones.indexOf(document.activeElement);
    if (i < 0) return;
    const acciones = {
      ArrowRight: () => enfocar((i + 1) % total),
      ArrowLeft: () => enfocar((i - 1 + total) % total),
      Home: () => enfocar(0),
      End: () => enfocar(total - 1),
      ArrowDown: () => abrir(i, 'primero'),
      ArrowUp: () => abrir(i, 'ultimo'),
      Escape: () => document.querySelector('[data-titulo-vista]')?.focus(),
    };
    let manejar = acciones[ev.key];
    if (!manejar && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      const j = MENUS.findIndex((m) => m.mnemonica.toLowerCase() === ev.key.toLowerCase());
      if (j >= 0) manejar = () => abrir(j, 'primero');
    }
    if (manejar) { ev.preventDefault(); ev.stopPropagation(); manejar(); }
  });
}

// En pantallas estrechas no hay barra de menús: botón «Más opciones» con desbordamiento.
export function montarMenuMovil(boton) {
  const menu = new Menu(() => [
    e('nuevaPlanta'), e('buscar'), e('hablar'), e('deshacer'), SEPARADOR,
    submenu('Ver', 'V', () => [e('verAyuda'), SEPARADOR, e('densidadComoda'), e('densidadCompacta'), SEPARADOR, e('temaClaro'), e('temaOscuro'), e('temaAltoContraste')]),
    e('preferencias'), SEPARADOR,
    e('panelUsabilidad'), e('guiaEstilos'), e('atajos'),
  ], { etiqueta: 'Más opciones' });
  boton.addEventListener('click', () => {
    if (menu.abierto) menu.cerrar({ devolverFoco: true });
    else menu.abrir({ ancla: boton, foco: 'primero' });
  });
}
