// Formulario de planta (alta y edición). Secuencia de control:
//   1. Guiar     → secciones, ayudas junto a cada campo, acción principal al final.
//   2. Validar   → al salir de cada campo y de nuevo antes de guardar.
//   3. Procesar  → estado visible «Guardando…», sin dobles envíos.
//   4. Responder → confirmación o error que dice qué falla y cómo corregirlo.

import { html, pintar } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { preferencias } from '../nucleo/preferencias.js';
import { metricas } from '../nucleo/registroMetricas.js';
import { CATEGORIAS, UBICACIONES, CUIDADOS, hoyISO, etiquetaLuz, crearId } from '../logica/datos.js';
import { validarCampo, validarPlanta, LIMITES, CAMPOS, soloDigitos } from '../logica/validacion.js';
import { EstadoFormulario, presentacion } from '../logica/estadoFormulario.js';
import { establecerFormularioActivo, eliminar, ejecutar } from '../interfaz/acciones.js';
import { confirmar, avisar, anunciar, alertar } from '../interfaz/dialogos.js';
import { estadoVacio } from './comunes.js';

const ETIQUETAS = {
  nombre: 'Nombre', especie: 'Especie', categoria: 'Categoría', ubicacion: 'Ubicación', frecuencia: 'Frecuencia de riego',
  adquisicion: 'Fecha en que la conseguiste', ultimoRiego: 'Último riego', notas: 'Notas',
};

const esperar = (ms) => new Promise((r) => { setTimeout(r, ms); });

let ctx = null;

function campoTexto({ id, etiqueta, obligatorio = false, ayuda = '', valor = '', atributos = '', clase = '', sufijo = '', extra = '' }) {
  return html`
    <div class="campo" data-campo="${id}">
      <label for="f-${id}" class="campo__etiqueta">${etiqueta}${obligatorio ? html` <span class="obligatorio" aria-hidden="true">*</span>` : ''}</label>
      ${ayuda ? html`<p class="campo__ayuda" id="f-${id}-ayuda">${ayuda}</p>` : ''}
      <div class="campo__fila">
        <input id="f-${id}" name="${id}" class="control ${clase}" value="${valor}" ${obligatorio ? html`required` : ''} ${atributos}
          aria-describedby="${ayuda ? `f-${id}-ayuda ` : ''}f-${id}-error">
        ${sufijo}${extra}
      </div>
      <p class="campo__error" id="f-${id}-error" hidden></p>
    </div>`;
}

function plantilla(p, nueva) {
  const hoy = hoyISO();
  const luz = p.luz ?? 50;
  return html`
    <nav aria-label="Ruta de navegación" class="migas">
      <ol><li><a href="#/plantas">Mis plantas</a></li><li aria-current="page">${nueva ? 'Nueva planta' : p.nombre}</li></ol>
    </nav>
    <header class="cabecera-vista">
      <div>
        <h1 class="cabecera-vista__titulo" data-titulo-vista tabindex="-1">${nueva ? 'Nueva planta' : `Editar «${p.nombre}»`}</h1>
        <p class="cabecera-vista__subtitulo">Los campos marcados con <span class="obligatorio">*</span> son obligatorios.</p>
      </div>
    </header>

    <div class="resumen-errores" data-resumen tabindex="-1" hidden></div>

    <form class="formulario" novalidate data-formulario aria-labelledby="titulo-form">
      <h2 class="solo-lector" id="titulo-form">${nueva ? 'Datos de la nueva planta' : 'Datos de la planta'}</h2>

      <fieldset class="seccion-form">
        <legend class="seccion-form__titulo">1. Qué planta es</legend>
        ${campoTexto({ id: 'nombre', etiqueta: 'Nombre', obligatorio: true, valor: p.nombre ?? '', ayuda: 'Cómo la llamas tú, para reconocerla. Ej.: «Monstera del salón».', atributos: html`type="text" autocomplete="off" maxlength="${LIMITES.nombreMax + 10}"` })}
        ${campoTexto({ id: 'especie', etiqueta: 'Especie (opcional)', valor: p.especie ?? '', ayuda: 'El nombre científico, si lo sabes.', atributos: html`type="text" autocomplete="off" list="lista-especies"` })}
        <datalist id="lista-especies">${['Monstera deliciosa', 'Epipremnum aureum', 'Ficus lyrata', 'Calathea orbifolia', 'Aloe vera', 'Phalaenopsis', 'Nephrolepis exaltata', 'Ocimum basilicum'].map((e) => html`<option value="${e}"></option>`)}</datalist>
        <div class="campo" data-campo="categoria">
          <label for="f-categoria" class="campo__etiqueta">Categoría <span class="obligatorio" aria-hidden="true">*</span></label>
          <p class="campo__ayuda" id="f-categoria-ayuda">Hay ${CATEGORIAS.length} opciones: por eso es una lista desplegable.</p>
          <select id="f-categoria" name="categoria" class="control" required aria-describedby="f-categoria-ayuda f-categoria-error">
            <option value="">Elige una categoría</option>
            ${CATEGORIAS.map((c) => html`<option ${c === p.categoria ? html`selected` : ''}>${c}</option>`)}
          </select>
          <p class="campo__error" id="f-categoria-error" hidden></p>
        </div>
      </fieldset>

      <fieldset class="seccion-form">
        <legend class="seccion-form__titulo">2. Dónde vive</legend>
        <fieldset class="campo grupo-opciones" data-campo="ubicacion" aria-describedby="f-ubicacion-error">
          <legend class="campo__etiqueta">Ubicación <span class="obligatorio" aria-hidden="true">*</span></legend>
          <div class="tarjetas-opcion">
            ${UBICACIONES.map((u, i) => html`
              <label class="tarjeta-opcion">
                <input type="radio" name="ubicacion" value="${u.valor}" ${u.valor === p.ubicacion ? html`checked` : ''} ${i === 0 ? html`id="f-ubicacion" required` : ''}>
                <span class="tarjeta-opcion__cuerpo">${icono(u.icono)}<span class="tarjeta-opcion__titulo">${u.etiqueta}</span><span class="tarjeta-opcion__ayuda">${u.ayuda}</span></span>
              </label>`)}
          </div>
          <p class="campo__error" id="f-ubicacion-error" hidden></p>
        </fieldset>
        <div class="campo">
          <label for="f-luz" class="campo__etiqueta">Luz que necesita</label>
          <p class="campo__ayuda" id="f-luz-ayuda">Aproximado: importa más la posición que el número exacto.</p>
          <div class="deslizador">
            <span class="deslizador__extremo" aria-hidden="true">${icono('casa')} Sombra</span>
            <input id="f-luz" name="luz" type="range" min="0" max="100" step="5" value="${luz}" aria-describedby="f-luz-ayuda" aria-valuetext="${etiquetaLuz(luz)} (${luz} %)">
            <span class="deslizador__extremo" aria-hidden="true">${icono('sol')} Sol directo</span>
          </div>
          <output for="f-luz" class="deslizador__valor" data-valor-luz>${etiquetaLuz(luz)}</output>
        </div>
      </fieldset>

      <fieldset class="seccion-form">
        <legend class="seccion-form__titulo">3. Riego</legend>
        ${campoTexto({
          id: 'frecuencia', etiqueta: 'Regar cada', obligatorio: true, valor: p.frecuencia ?? '',
          ayuda: `Número de días entre riegos, de ${LIMITES.frecuenciaMin} a ${LIMITES.frecuenciaMax}. Solo admite números.`,
          atributos: html`type="text" inputmode="numeric" autocomplete="off"`, clase: 'control--corto',
          sufijo: html`<span class="campo__sufijo" aria-hidden="true">días</span>`,
        })}
        <div class="campos-en-linea">
          ${campoTexto({ id: 'adquisicion', etiqueta: 'La conseguiste el (opcional)', valor: p.adquisicion ?? '', ayuda: 'Sirve para comprobar las demás fechas.', atributos: html`type="date" max="${hoy}"` })}
          ${campoTexto({
            id: 'ultimoRiego', etiqueta: 'Último riego', obligatorio: true, valor: p.ultimoRiego ?? hoy,
            ayuda: 'No puede ser una fecha futura.', atributos: html`type="date" max="${hoy}" ${p.adquisicion ? html`min="${p.adquisicion}"` : ''}`,
            extra: html`<button type="button" class="boton boton--secundario boton--pequeno" data-hoy>Hoy</button>`,
          })}
        </div>
      </fieldset>

      <fieldset class="seccion-form">
        <legend class="seccion-form__titulo">4. Otros cuidados</legend>
        <fieldset class="campo grupo-opciones">
          <legend class="campo__etiqueta">Necesita también</legend>
          <p class="campo__ayuda">Marca todas las que correspondan.</p>
          ${CUIDADOS.map((c) => html`<label class="casilla"><input type="checkbox" name="cuidados" value="${c.valor}" ${p.cuidados?.includes(c.valor) ? html`checked` : ''}> ${icono(c.icono)} ${c.etiqueta}</label>`)}
        </fieldset>
        <div class="campo" data-campo="notas">
          <label for="f-notas" class="campo__etiqueta">Notas (opcional)</label>
          <textarea id="f-notas" name="notas" class="control" rows="3" aria-describedby="f-notas-contador f-notas-error">${p.notas ?? ''}</textarea>
          <p class="campo__ayuda campo__contador" id="f-notas-contador" data-contador></p>
          <p class="campo__error" id="f-notas-error" hidden></p>
        </div>
      </fieldset>

      <div class="barra-acciones" data-barra-acciones>
        ${nueva ? '' : html`<button type="button" class="boton boton--peligro-suave barra-acciones__destructiva" data-eliminar>${icono('papelera')}<span>Eliminar planta…</span></button>`}
        <div class="barra-acciones__estado">
          <span class="indicador-carga" data-carga hidden aria-hidden="true"></span>
          <p class="mensaje-estado" data-mensaje role="status"></p>
        </div>
        <a class="boton boton--secundario" href="#/plantas">Cancelar</a>
        <span class="con-tooltip">
          <button type="submit" class="boton boton--primario" data-guardar aria-keyshortcuts="Control+S" aria-describedby="tip-guardar">
            ${icono('check')}<span data-texto-guardar>${nueva ? 'Añadir planta' : 'Guardar cambios'}</span><kbd aria-hidden="true">Ctrl+S</kbd>
          </button>
          <span class="tooltip" role="tooltip" id="tip-guardar"></span>
        </span>
      </div>
    </form>`;
}

function leer(form) {
  const d = new FormData(form);
  return {
    nombre: d.get('nombre') ?? '', especie: d.get('especie') ?? '', categoria: d.get('categoria') ?? '',
    ubicacion: d.get('ubicacion') ?? '', luz: Number(d.get('luz')), frecuencia: d.get('frecuencia') ?? '',
    adquisicion: d.get('adquisicion') ?? '', ultimoRiego: d.get('ultimoRiego') ?? '', cuidados: d.getAll('cuidados'), notas: d.get('notas') ?? '',
  };
}

const huella = (form) => JSON.stringify(leer(form));
const contextoValidacion = () => ({
  hoy: hoyISO(),
  categorias: CATEGORIAS,
  otrosNombres: almacen.obtener().plantas.filter((p) => p.id !== ctx.id).map((p) => p.nombre),
});

function mostrarError(campo, mensaje) {
  const caja = ctx.raiz.querySelector(`[data-campo="${campo}"]`);
  if (!caja) return;
  const error = caja.querySelector('.campo__error');
  const controles = caja.querySelectorAll('input, select, textarea');
  caja.classList.toggle('campo--error', Boolean(mensaje));
  controles.forEach((c) => c.setAttribute('aria-invalid', String(Boolean(mensaje))));
  error.hidden = !mensaje;
  pintar(error, mensaje ? html`${icono('alerta')}<span>${mensaje}</span>` : '');
}

function validarUno(campo) {
  const mensaje = validarCampo(campo, leer(ctx.form), contextoValidacion());
  mostrarError(campo, mensaje);
  if (mensaje) ctx.errores.add(campo); else ctx.errores.delete(campo);
}

function mostrarResumen(errores) {
  const caja = ctx.raiz.querySelector('[data-resumen]');
  const lista = Object.entries(errores);
  caja.hidden = !lista.length;
  if (!lista.length) return;
  pintar(caja, html`
    <h2 class="resumen-errores__titulo">${icono('alerta')} ${lista.length === 1 ? 'Hay un dato que corregir' : `Hay ${lista.length} datos que corregir`}</h2>
    <ul>${lista.map(([campo, msg]) => html`<li><a href="#f-${campo}" data-ir-campo="${campo}">${ETIQUETAS[campo]}: ${msg}</a></li>`)}</ul>`);
  caja.focus();
}

// Un único método decide cómo se ve el formulario en cada estado.
function cambiarEstado(estado, opciones = {}) {
  ctx.estado = estado;
  const p = presentacion(estado, { nueva: ctx.nueva, ...opciones });
  const boton = ctx.raiz.querySelector('[data-guardar]');
  const sinCambios = !ctx.nueva && !sucio() && estado === EstadoFormulario.EDITANDO;
  boton.setAttribute('aria-disabled', String(p.bloqueado || sinCambios));
  boton.classList.toggle('boton--cargando', p.ocupado);
  boton.classList.toggle('boton--exito', estado === EstadoFormulario.GUARDADO);
  boton.classList.toggle('boton--reintentar', estado === EstadoFormulario.ERROR && opciones.motivo === 'guardado');
  ctx.raiz.querySelector('[data-texto-guardar]').textContent = p.textoBoton;
  ctx.raiz.querySelector('[data-carga]').hidden = !p.ocupado;
  ctx.form.setAttribute('aria-busy', String(p.ocupado));
  const mensaje = ctx.raiz.querySelector('[data-mensaje]');
  mensaje.className = `mensaje-estado mensaje-estado--${p.tono}`;
  mensaje.textContent = sinCambios ? 'Aún no has cambiado nada.' : p.mensaje;
  const tip = ctx.raiz.querySelector('#tip-guardar');
  tip.textContent = sinCambios ? 'No has cambiado nada todavía.' : '';
  tip.closest('.con-tooltip').classList.toggle('con-tooltip--vacio', !sinCambios);
}

const sucio = () => ctx && !ctx.guardada && huella(ctx.form) !== ctx.inicial;

async function guardar() {
  const { EDITANDO, VALIDANDO, GUARDANDO, GUARDADO, ERROR } = EstadoFormulario;
  if (ctx.estado === VALIDANDO || ctx.estado === GUARDANDO || ctx.estado === GUARDADO) return; // sin dobles envíos
  if (!ctx.nueva && !sucio()) { anunciar('No hay cambios que guardar.'); return; }

  cambiarEstado(VALIDANDO);
  const datos = leer(ctx.form);
  const { valido, errores } = validarPlanta(datos, contextoValidacion());
  CAMPOS.forEach((c) => { ctx.tocados.add(c); mostrarError(c, errores[c]); });
  ctx.errores = new Set(Object.keys(errores));
  if (!valido) {
    const n = Object.keys(errores).length;
    metricas.error(ctx.tarea, n);
    cambiarEstado(ERROR, { motivo: 'validacion', numErrores: n });
    mostrarResumen(errores);
    return;
  }
  mostrarResumen({});

  cambiarEstado(GUARDANDO);
  try {
    await esperar(700); // el guardado real es inmediato; la espera hace visible el estado «Guardando…»
    if (preferencias().simularFallo) throw new Error('El almacenamiento no ha respondido.');
    const planta = {
      id: ctx.id ?? crearId(),
      nombre: datos.nombre.trim(), especie: datos.especie.trim(), categoria: datos.categoria, ubicacion: datos.ubicacion,
      luz: datos.luz, frecuencia: Number(datos.frecuencia), ultimoRiego: datos.ultimoRiego, adquisicion: datos.adquisicion,
      cuidados: datos.cuidados, notas: datos.notas.trim(),
      creada: ctx.planta?.creada ?? hoyISO(),
    };
    almacen.cambiar(ctx.nueva ? `Añadir «${planta.nombre}»` : `Editar «${planta.nombre}»`, (e) => {
      if (ctx.nueva) {
        e.plantas.push(planta);
        e.diario.unshift({ id: crearId(), fecha: hoyISO(), plantaId: planta.id, nombre: planta.nombre, tipo: 'alta' });
      } else {
        e.plantas[e.plantas.findIndex((x) => x.id === planta.id)] = planta;
        e.diario.forEach((r) => { if (r.plantaId === planta.id) r.nombre = planta.nombre; });
      }
      e.seleccionId = planta.id;
    }, { reversible: true });
    if (almacen.hayFalloDeGuardado()) throw new Error('El navegador no permite guardar datos (¿modo privado o almacenamiento lleno?).');
    ctx.guardada = true;
    metricas.completar(ctx.tarea);
    ctx.tareaCerrada = true;
    cambiarEstado(GUARDADO);
    await esperar(600);
    avisar({
      tipo: 'exito',
      mensaje: ctx.nueva ? `«${planta.nombre}» se ha añadido a tu colección.` : `Cambios de «${planta.nombre}» guardados.`,
      accion: { etiqueta: 'Deshacer', alPulsar: () => ejecutar('deshacer'), pista: 'Puedes deshacerlo con Control+Z.' },
    });
    location.hash = '#/plantas';
  } catch (error) {
    metricas.error(ctx.tarea);
    cambiarEstado(ERROR, { motivo: 'guardado', detalle: error.message });
    alertar(`No se ha podido guardar. ${error.message} Pulsa Reintentar.`);
  }
}

function enlazar() {
  const { form, raiz } = ctx;

  // Prevención: el campo numérico no admite caracteres que no sean dígitos.
  const frecuencia = form.elements.frecuencia;
  frecuencia.addEventListener('beforeinput', (e) => {
    if (e.data && /\D/.test(e.data)) {
      // Si trae algún dígito (texto pegado), el evento input se queda solo con ellos.
      if (!/\d/.test(e.data)) e.preventDefault();
      anunciar('Este campo solo admite números.');
      raiz.querySelector('[data-campo="frecuencia"]').classList.add('campo--rechazo');
      setTimeout(() => raiz.querySelector('[data-campo="frecuencia"]')?.classList.remove('campo--rechazo'), 400);
    }
  });
  frecuencia.addEventListener('input', () => {
    const limpio = soloDigitos(frecuencia.value).slice(0, 2);
    if (limpio !== frecuencia.value) frecuencia.value = limpio; // texto pegado
  });

  form.addEventListener('focusout', (e) => {
    const campo = e.target.closest('[data-campo]')?.dataset.campo;
    if (!campo || e.target.type === 'radio') return;
    if (e.target.value === '' && !ctx.tocados.has(campo) && !ctx.intentoGuardar) return; // no regañar por pasar de largo
    ctx.tocados.add(campo);
    validarUno(campo);
  });

  form.addEventListener('input', (e) => {
    const campo = e.target.closest('[data-campo]')?.dataset.campo;
    if (campo && (ctx.errores.has(campo) || (e.target.type === 'radio'))) validarUno(campo);
    if (e.target.name === 'adquisicion') {
      form.elements.ultimoRiego.min = e.target.value;
      if (ctx.tocados.has('ultimoRiego')) validarUno('ultimoRiego');
    }
    if (e.target.name === 'luz') {
      const t = etiquetaLuz(e.target.value);
      e.target.setAttribute('aria-valuetext', `${t} (${e.target.value} %)`);
      raiz.querySelector('[data-valor-luz]').textContent = t;
    }
    if (e.target.name === 'notas') actualizarContador();
    if (ctx.estado !== EstadoFormulario.GUARDANDO) cambiarEstado(EstadoFormulario.EDITANDO);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ctx.intentoGuardar = true;
    guardar();
  });

  raiz.addEventListener('click', async (e) => {
    if (e.target.closest('[data-hoy]')) {
      form.elements.ultimoRiego.value = hoyISO();
      form.elements.ultimoRiego.dispatchEvent(new Event('input', { bubbles: true }));
      validarUno('ultimoRiego');
      anunciar('Último riego: hoy.');
    }
    const ir = e.target.closest('[data-ir-campo]');
    if (ir) {
      e.preventDefault();
      const campo = form.querySelector(`#f-${ir.dataset.irCampo}`) ?? form.querySelector(`[name="${ir.dataset.irCampo}"]`);
      campo?.focus();
    }
    if (e.target.closest('[data-eliminar]')) {
      if (await eliminar(ctx.id)) {
        ctx.guardada = true;
        ctx.tareaCerrada = true;
        metricas.abandonar(ctx.tarea);
        location.hash = '#/plantas';
      }
    }
  });
}

function actualizarContador() {
  const n = ctx.form.elements.notas.value.length;
  const nodo = ctx.raiz.querySelector('[data-contador]');
  nodo.textContent = `${n} de ${LIMITES.notasMax} caracteres`;
  nodo.classList.toggle('campo__contador--limite', n > LIMITES.notasMax);
  if (ctx.tocados.has('notas') || n > LIMITES.notasMax) validarUno('notas');
}

function alSalirDelNavegador(e) {
  if (sucio()) { e.preventDefault(); e.returnValue = ''; }
}

export const vistaFormulario = {
  titulo: ({ id }) => (id ? `Editar ${almacen.plantaPorId(id)?.nombre ?? 'planta'}` : 'Nueva planta'),

  montar(raiz, { id = null }) {
    const planta = id ? almacen.plantaPorId(id) : null;
    if (id && !planta) {
      ctx = null;
      pintar(raiz, html`<h1 class="solo-lector" data-titulo-vista tabindex="-1">Planta no encontrada</h1>${estadoVacio({
        icono: 'alerta', titulo: 'Esa planta no existe', texto: 'Puede que se haya eliminado o que el enlace esté mal.',
        accion: html`<a class="boton boton--primario" href="#/plantas">Volver a Mis plantas</a>`,
      })}`);
      return;
    }
    const nueva = !planta;
    pintar(raiz, plantilla(planta ?? {}, nueva));
    const form = raiz.querySelector('[data-formulario]');
    ctx = {
      raiz, form, id, planta, nueva,
      tarea: nueva ? 'alta' : 'edicion',
      estado: EstadoFormulario.EDITANDO,
      tocados: new Set(), errores: new Set(),
      inicial: huella(form), guardada: false, tareaCerrada: false, intentoGuardar: false,
    };
    metricas.iniciar(ctx.tarea);
    enlazar();
    actualizarContador();
    cambiarEstado(EstadoFormulario.EDITANDO);
    establecerFormularioActivo({
      guardar: () => form.requestSubmit(),
      puedeGuardar: () => ctx.nueva || sucio(),
      motivoNoGuardar: () => 'No has cambiado nada todavía.',
    });
    window.addEventListener('beforeunload', alSalirDelNavegador);
  },

  // Guardián de navegación: si hay cambios sin guardar, se pregunta antes de perderlos.
  async puedeSalir() {
    if (!ctx) return true;
    if (ctx.estado === EstadoFormulario.GUARDANDO) { anunciar('Espera a que termine de guardarse.'); return false; }
    if (!sucio()) return true;
    return confirmar({
      titulo: '¿Descartar los cambios?',
      mensaje: ctx.nueva ? 'Has empezado a añadir una planta y no la has guardado. Si sales ahora, perderás lo que has escrito.' : `Has modificado «${ctx.planta.nombre}» y no has guardado. Si sales ahora, perderás esos cambios.`,
      aceptar: 'Descartar cambios',
      cancelar: 'Seguir editando',
      peligro: true,
    });
  },

  desmontar() {
    establecerFormularioActivo(null);
    window.removeEventListener('beforeunload', alSalirDelNavegador);
    if (ctx && !ctx.tareaCerrada) metricas.abandonar(ctx.tarea);
    ctx = null;
  },
};
