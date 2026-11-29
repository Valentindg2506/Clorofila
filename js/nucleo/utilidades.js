// Utilidades de presentación: plantillas HTML con escape automático, foco y almacenamiento seguro.

class HtmlSeguro {
  constructor(texto) { this.texto = texto; }
  toString() { return this.texto; }
}

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapar = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);
export const crudo = (texto) => new HtmlSeguro(String(texto));

function convertir(valor) {
  if (valor instanceof HtmlSeguro) return valor.texto;
  if (Array.isArray(valor)) return valor.map(convertir).join('');
  if (valor === null || valor === undefined || valor === false) return '';
  return escapar(valor);
}

// Plantilla etiquetada: todo lo interpolado se escapa salvo lo que ya es HtmlSeguro.
export function html(partes, ...valores) {
  let salida = partes[0];
  valores.forEach((valor, i) => { salida += convertir(valor) + partes[i + 1]; });
  return new HtmlSeguro(salida);
}

export function pintar(elemento, contenido) {
  elemento.innerHTML = convertir(contenido);
}

// Repinta sin perder el foco: lo devuelve al elemento con el mismo data-foco
// o, si ha desaparecido (p. ej. una planta ya regada), al que ocupaba su lugar.
export function conservarFoco(contenedor, repintar) {
  const activo = document.activeElement;
  const dentro = activo && contenedor.contains(activo) && activo.dataset?.foco;
  const clave = dentro ? activo.dataset.foco : null;
  const indice = clave ? [...contenedor.querySelectorAll('[data-foco]')].indexOf(activo) : -1;
  const seleccion = clave && typeof activo.selectionStart === 'number' ? [activo.selectionStart, activo.selectionEnd] : null;
  repintar();
  if (!clave) return;
  const candidatos = [...contenedor.querySelectorAll('[data-foco]')];
  const destino = candidatos.find((el) => el.dataset.foco === clave)
    ?? candidatos[Math.min(indice, candidatos.length - 1)]
    ?? contenedor.querySelector('[data-titulo-vista]');
  destino?.focus({ preventScroll: true });
  if (seleccion && destino?.dataset.foco === clave && destino.setSelectionRange) {
    try { destino.setSelectionRange(...seleccion); } catch { /* campos sin selección (date, range) */ }
  }
}

export function leerAlmacen(clave, defecto = null) {
  try {
    const texto = localStorage.getItem(clave);
    return texto ? JSON.parse(texto) : defecto;
  } catch {
    return defecto;
  }
}

export function escribirAlmacen(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const enlace = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Texto del atajo tal y como lo espera aria-keyshortcuts.
export const atajoAria = (atajo) => atajo.replace('Ctrl', 'Control').replace('Supr', 'Delete');

export const esCampoDeTexto = (el) => Boolean(el?.closest?.('input, textarea, select, [contenteditable="true"]'))
  && !['checkbox', 'radio', 'button', 'submit', 'range'].includes(el.type);

export function retrasar(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
