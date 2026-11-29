// Menú emergente accesible (patrón ARIA «menu»): lo usan los menús de la barra,
// los submenús, el menú contextual y el menú de desbordamiento en móvil.
//
// Elemento resuelto: { tipo: 'accion'|'check'|'radio'|'submenu'|'separador',
//   etiqueta, mnemonica, atajo, habilitado, motivo, marcado, elementos, activar }

import { html, crudo, pintar, escapar, atajoAria } from '../nucleo/utilidades.js';
import { anunciar } from './dialogos.js';

let secuencia = 0;
const abiertos = [];

export function etiquetaConMnemonica(texto, letra) {
  const i = letra ? texto.toLowerCase().indexOf(letra.toLowerCase()) : -1;
  if (i < 0) return html`${texto}`;
  return html`${texto.slice(0, i)}<span class="mnemonica">${texto[i]}</span>${texto.slice(i + 1)}`;
}

export function cerrarTodos({ devolverFoco = false } = {}) {
  abiertos[0]?.cerrar({ devolverFoco });
}

export const hayMenuAbierto = () => abiertos.length > 0;

document.addEventListener('pointerdown', (e) => {
  if (!abiertos.length) return;
  const dentro = abiertos.some((m) => m.raiz?.contains(e.target) || m.ancla?.contains(e.target));
  if (!dentro) cerrarTodos();
});
window.addEventListener('resize', () => cerrarTodos());

export class Menu {
  constructor(elementos, { etiqueta = '', padre = null, alNavegar = null, alCerrar = null } = {}) {
    this.elementos = elementos;
    this.etiqueta = etiqueta;
    this.padre = padre;
    this.alNavegar = alNavegar;
    this.alCerrar = alCerrar;
    this.raiz = null;
    this.ancla = null;
    this.hijo = null;
    this.temporizador = null;
  }

  get abierto() { return Boolean(this.raiz); }

  abrir({ ancla = null, x = 0, y = 0, foco = 'primero' } = {}) {
    if (!this.padre) cerrarTodos();
    this.ancla = ancla;
    this.origen = document.activeElement;
    this.items = typeof this.elementos === 'function' ? this.elementos() : this.elementos;
    const id = `menu-${++secuencia}`;
    const lista = document.createElement('ul');
    lista.id = id;
    lista.className = 'menu';
    lista.setAttribute('role', 'menu');
    if (ancla?.id) lista.setAttribute('aria-labelledby', ancla.id);
    else lista.setAttribute('aria-label', this.etiqueta);
    pintar(lista, this.items.map((it, i) => plantilla(it, i, id)));
    document.body.append(lista);
    this.raiz = lista;
    abiertos.push(this);
    if (ancla) {
      ancla.setAttribute('aria-expanded', 'true');
      ancla.setAttribute('aria-controls', id);
    }
    this.posicionar(x, y);
    lista.addEventListener('keydown', (e) => this.alPulsarTecla(e));
    lista.addEventListener('click', (e) => {
      const li = e.target.closest('[data-indice]');
      if (li) this.activar(li);
    });
    lista.addEventListener('pointermove', (e) => {
      const li = e.target.closest('[data-indice]');
      if (li && document.activeElement !== li) { li.focus(); this.programarSubmenu(li); }
    });
    lista.addEventListener('contextmenu', (e) => e.preventDefault());
    this.enfocar(foco);
  }

  enfocar(foco) {
    const items = this.enfocables();
    if (foco === 'primero') items[0]?.focus();
    if (foco === 'ultimo') items.at(-1)?.focus();
  }

  enfocables() {
    return [...this.raiz.querySelectorAll('[data-indice]')];
  }

  posicionar(x, y) {
    const menu = this.raiz;
    const caja = menu.getBoundingClientRect();
    const margen = 8;
    let izquierda = x;
    let arriba = y;
    if (this.ancla) {
      const a = this.ancla.getBoundingClientRect();
      if (this.padre) {
        izquierda = a.right - 4;
        arriba = a.top - 6;
        if (izquierda + caja.width > innerWidth - margen) izquierda = a.left - caja.width + 4;
      } else {
        izquierda = a.left;
        arriba = a.bottom + 4;
        if (arriba + caja.height > innerHeight - margen) arriba = a.top - caja.height - 4;
      }
    }
    menu.style.left = `${Math.max(margen, Math.min(izquierda, innerWidth - caja.width - margen))}px`;
    menu.style.top = `${Math.max(margen, Math.min(arriba, innerHeight - caja.height - margen))}px`;
  }

  raizDeMenus() {
    let m = this;
    while (m.padre) m = m.padre;
    return m;
  }

  alPulsarTecla(e) {
    const items = this.enfocables();
    const li = document.activeElement.closest?.('[data-indice]');
    const pos = items.indexOf(li);
    const mover = (i) => items[(i + items.length) % items.length]?.focus();
    const it = li ? this.items[Number(li.dataset.indice)] : null;
    let manejada = true;
    switch (e.key) {
      case 'ArrowDown': mover(pos + 1); break;
      case 'ArrowUp': mover(pos - 1); break;
      case 'Home': mover(0); break;
      case 'End': mover(items.length - 1); break;
      case 'Enter':
      case ' ': if (li) this.activar(li); break;
      case 'ArrowRight':
        if (it?.tipo === 'submenu' && it.habilitado) this.abrirSubmenu(li, 'primero');
        else this.raizDeMenus().alNavegar?.(1);
        break;
      case 'ArrowLeft':
        if (this.padre) this.cerrar({ devolverFoco: true });
        else this.alNavegar?.(-1);
        break;
      case 'Escape': this.cerrar({ devolverFoco: true }); break;
      case 'Tab': cerrarTodos({ devolverFoco: true }); break;
      default: {
        manejada = false;
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          // Mnemónica: la letra subrayada activa directamente su opción.
          const indice = this.items.findIndex((x) => x.mnemonica?.toLowerCase() === e.key.toLowerCase());
          if (indice >= 0) {
            manejada = true;
            const destino = this.raiz.querySelector(`[data-indice="${indice}"]`);
            destino.focus();
            this.activar(destino);
          }
        }
      }
    }
    if (manejada) { e.preventDefault(); e.stopPropagation(); }
  }

  programarSubmenu(li) {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => {
      if (!this.raiz) return;
      const it = this.items[Number(li.dataset.indice)];
      if (it.tipo === 'submenu' && it.habilitado) this.abrirSubmenu(li, null);
      else this.hijo?.cerrar();
    }, 150);
  }

  abrirSubmenu(li, foco) {
    const it = this.items[Number(li.dataset.indice)];
    if (this.hijo?.abierto && this.hijo.ancla === li) { this.hijo.enfocar(foco); return; }
    this.hijo?.cerrar();
    this.hijo = new Menu(it.elementos, { etiqueta: it.etiqueta, padre: this });
    this.hijo.abrir({ ancla: li, foco });
  }

  activar(li) {
    const it = this.items[Number(li.dataset.indice)];
    if (!it) return;
    if (!it.habilitado) {
      anunciar(`${it.etiqueta}: no disponible. ${it.motivo ?? ''}`);
      return;
    }
    if (it.tipo === 'submenu') { this.abrirSubmenu(li, 'primero'); return; }
    cerrarTodos({ devolverFoco: true });
    it.activar();
  }

  cerrar({ devolverFoco = false } = {}) {
    if (!this.raiz) return;
    clearTimeout(this.temporizador);
    this.hijo?.cerrar();
    this.hijo = null;
    this.raiz.remove();
    this.raiz = null;
    abiertos.splice(abiertos.indexOf(this), 1);
    if (this.ancla) this.ancla.setAttribute('aria-expanded', 'false');
    const destino = this.ancla ?? this.origen;
    if (devolverFoco && destino?.isConnected) destino.focus();
    this.alCerrar?.();
  }
}

function plantilla(it, i, idMenu) {
  if (it.tipo === 'separador') return html`<li role="separator" class="menu__separador"></li>`;
  const rol = { check: 'menuitemcheckbox', radio: 'menuitemradio' }[it.tipo] ?? 'menuitem';
  const idMotivo = `${idMenu}-motivo-${i}`;
  const atributos = [
    it.tipo === 'check' || it.tipo === 'radio' ? `aria-checked="${Boolean(it.marcado)}"` : '',
    it.habilitado ? '' : `aria-disabled="true"${it.motivo ? ` aria-describedby="${idMotivo}"` : ''}`,
    it.tipo === 'submenu' ? 'aria-haspopup="menu" aria-expanded="false"' : '',
    it.atajo ? `aria-keyshortcuts="${escapar(atajoAria(it.atajo))}"` : '',
  ].join(' ');
  const marca = (it.tipo === 'check' && it.marcado) ? '✓' : (it.tipo === 'radio' && it.marcado) ? '●' : '';
  return html`<li role="${rol}" tabindex="-1" class="menu__elemento" data-indice="${i}" ${crudo(atributos)}>
    <span class="menu__marca" aria-hidden="true">${marca}</span>
    <span class="menu__etiqueta">${etiquetaConMnemonica(it.etiqueta, it.mnemonica)}</span>
    ${it.atajo ? html`<kbd class="menu__atajo" aria-hidden="true">${it.atajo}</kbd>` : ''}
    ${it.tipo === 'submenu' ? html`<span class="menu__flecha" aria-hidden="true">▸</span>` : ''}
    ${!it.habilitado && it.motivo ? html`<span class="menu__motivo" id="${idMotivo}" aria-hidden="true">${it.motivo}</span>` : ''}
  </li>`;
}
