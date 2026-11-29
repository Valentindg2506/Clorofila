// Enrutador por hash. Cada vista puede impedir la salida (cambios sin guardar)
// y al cambiar de pantalla el foco va al título, que se anuncia al lector de pantalla.

let rutas = [];
let actual = null;
let ignorarSiguiente = false;
let contenedor = null;
const oyentes = new Set();

export const rutaActual = () => actual;
export const alCambiarRuta = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };

export function iniciarEnrutador(principal, definicion) {
  contenedor = principal;
  rutas = definicion;
  window.addEventListener('hashchange', alCambiarHash);
  alCambiarHash({ primeraVez: true });
}

export function refrescarVista() {
  actual?.vista.actualizar?.();
}

async function alCambiarHash({ primeraVez = false } = {}) {
  if (ignorarSiguiente) { ignorarSiguiente = false; return; }
  const hash = location.hash || '#/hoy';
  if (actual?.vista.puedeSalir && !(await actual.vista.puedeSalir())) {
    ignorarSiguiente = true;
    location.hash = actual.hash;
    return;
  }
  const encontrada = rutas.map((r) => ({ r, m: hash.match(r.patron) })).find((x) => x.m);
  if (!encontrada) { location.replace('#/hoy'); return; }

  actual?.vista.desmontar?.();
  const { r, m } = encontrada;
  const parametros = r.parametros ? r.parametros(m) : {};
  const raiz = document.createElement('div');
  raiz.className = `vista vista--${r.id}`;
  contenedor.replaceChildren(raiz);
  actual = { id: r.id, hash, vista: r.vista, parametros };
  r.vista.montar(raiz, parametros);

  document.title = `${r.vista.titulo(parametros)} · Clorofila`;
  if (!primeraVez) {
    window.scrollTo({ top: 0 });
    raiz.querySelector('[data-titulo-vista]')?.focus({ preventScroll: true });
  }
  oyentes.forEach((fn) => fn(actual));
}
