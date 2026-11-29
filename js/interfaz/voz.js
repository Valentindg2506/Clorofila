// Control por voz (interfaz natural). Pulsar para hablar:
//   micrófono → texto (Web Speech API) → intención (interpreteVoz.js) → acción.
// Estados visibles en todo momento, confirmación si la confianza es baja,
// confirmación en pantalla para lo irreversible y una alternativa escrita.

import { html, pintar } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { preferencias, cambiarPreferencia } from '../nucleo/preferencias.js';
import { metricas } from '../nucleo/registroMetricas.js';
import { necesitaRiego } from '../logica/datos.js';
import { interpretar, describir, INTENCIONES as I, REQUIEREN_PLANTA, UMBRAL_CONFIANZA, EJEMPLOS } from '../logica/interpreteVoz.js';
import { regar, abonar, eliminar, ejecutar, buscarTexto } from './acciones.js';
import { anunciar, confirmar, abrirDialogo } from './dialogos.js';

export const EstadoVoz = Object.freeze({
  INACTIVO: 'inactivo',
  ESCUCHANDO: 'escuchando',
  PROCESANDO: 'procesando',
  CONFIRMACION: 'confirmacion',
  EJECUTADO: 'ejecutado',
  ERROR: 'error',
});

const E = EstadoVoz;
const PRESENTACION = {
  inactivo: { texto: 'En reposo', icono: 'microfono' },
  escuchando: { texto: 'Escuchando…', icono: 'microfono' },
  procesando: { texto: 'Interpretando…', icono: 'reloj' },
  confirmacion: { texto: 'Esperando confirmación', icono: 'ayuda' },
  ejecutado: { texto: 'Hecho', icono: 'check' },
  error: { texto: 'No se ha podido', icono: 'alerta' },
};

const Reconocimiento = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
export const vozDisponible = () => Boolean(Reconocimiento);

let panel = null;
let estado = E.INACTIVO;
let reconocedor = null;
let pendiente = null;          // intención a la espera de «sí» o «no»
let temporizadorReposo = null;
let ultimo = { texto: '', confianza: null, mensaje: '' };
const oyentes = new Set();

export const estadoVoz = () => estado;
export const alCambiarVoz = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };

// ---------- Presentación ----------

function cambiar(nuevo, datos = {}) {
  estado = nuevo;
  ultimo = { ...ultimo, ...datos };
  clearTimeout(temporizadorReposo);
  if (nuevo === E.EJECUTADO || nuevo === E.ERROR) {
    temporizadorReposo = setTimeout(() => { if (estado === nuevo) cambiar(E.INACTIVO); }, 6000);
  }
  pintarPanel();
  oyentes.forEach((fn) => fn(estado));
}

function pintarPanel() {
  if (!panel) return;
  const p = PRESENTACION[estado];
  const conFoco = panel.contains(document.activeElement) ? document.activeElement.dataset.foco : null;
  const porcentaje = ultimo.confianza === null ? null : Math.round(ultimo.confianza * 100);
  pintar(panel, html`
    <div class="panel-voz__cabecera">
      <h2 id="titulo-voz" class="panel-voz__titulo">${icono('microfono')} Control por voz</h2>
      <button type="button" class="boton boton--icono boton--fantasma boton--pequeno" data-cerrar-voz aria-label="Cerrar el panel de voz" data-foco="voz-cerrar">${icono('cerrar')}</button>
    </div>
    <p class="estado-voz estado-voz--${estado}"><span class="estado-voz__punto" aria-hidden="true"></span>${icono(p.icono)}<strong>${p.texto}</strong><code class="estado-voz__codigo">${estado.toUpperCase()}</code></p>
    ${ultimo.texto ? html`
      <dl class="panel-voz__datos">
        <div><dt>He oído</dt><dd>«${ultimo.texto}»</dd></div>
        ${porcentaje !== null ? html`<div><dt>Confianza</dt><dd><span class="medidor" aria-hidden="true"><span style="width:${porcentaje}%" class="${porcentaje < UMBRAL_CONFIANZA * 100 ? 'medidor--bajo' : ''}"></span></span> ${porcentaje} %</dd></div>` : ''}
      </dl>` : ''}
    ${ultimo.mensaje ? html`<p class="panel-voz__mensaje panel-voz__mensaje--${estado}">${ultimo.mensaje}</p>` : ''}
    ${estado === E.CONFIRMACION && pendiente ? html`
      <div class="grupo-botones">
        <button type="button" class="boton boton--primario boton--pequeno" data-voz-si data-foco="voz-si">${icono('check')}<span>Sí</span></button>
        <button type="button" class="boton boton--secundario boton--pequeno" data-voz-no data-foco="voz-no">${icono('cerrar')}<span>No</span></button>
      </div>` : ''}
    <div class="grupo-botones panel-voz__acciones">
      ${vozDisponible()
        ? html`<button type="button" class="boton ${estado === E.ESCUCHANDO ? 'boton--peligro' : 'boton--primario'} boton--pequeno" data-voz-hablar aria-pressed="${String(estado === E.ESCUCHANDO)}" data-foco="voz-hablar">${icono('microfono')}<span>${estado === E.ESCUCHANDO ? 'Dejar de escuchar' : 'Hablar'}</span></button>`
        : ''}
      <button type="button" class="boton boton--fantasma boton--pequeno" data-voz-ayuda data-foco="voz-ayuda">${icono('ayuda')}<span>¿Qué puedo decir?</span></button>
    </div>
    ${vozDisponible() ? '' : html`<p class="mensaje mensaje--aviso">${icono('info')}<span>Este navegador no reconoce la voz. Usa Chrome o Edge, o escribe la orden aquí debajo: funciona igual.</span></p>`}
    <form class="panel-voz__escrito" data-voz-escrito>
      <label for="voz-texto" class="campo__etiqueta">O escribe la orden</label>
      <div class="campo__fila">
        <input id="voz-texto" class="control" type="text" autocomplete="off" placeholder="Ej.: riega la albahaca" data-foco="voz-texto">
        <button type="submit" class="boton boton--secundario boton--pequeno" data-foco="voz-enviar">Enviar</button>
      </div>
    </form>`);
  if (conFoco) panel.querySelector(`[data-foco="${conFoco}"]`)?.focus();
  const hablar = document.querySelector('#barra-herramientas [data-accion="hablar"]');
  hablar?.setAttribute('aria-pressed', String(estado === E.ESCUCHANDO));
  hablar?.classList.toggle('boton--escuchando', estado === E.ESCUCHANDO);
}

function mostrarPanel() {
  panel.hidden = false;
  pintarPanel();
}

// Respuesta por los dos canales: visible y anunciada, y además hablada si se quiere.
function responder(mensaje, alTerminar = null) {
  anunciar(mensaje);
  const sintesis = globalThis.speechSynthesis;
  if (!preferencias().respuestasHabladas || !sintesis) { alTerminar?.(); return; }
  sintesis.cancel();
  const frase = new SpeechSynthesisUtterance(mensaje.replace(/[«»]/g, ''));
  frase.lang = 'es-ES';
  frase.rate = 1.05;
  if (alTerminar) {
    frase.onend = alTerminar;
    frase.onerror = alTerminar;
  }
  sintesis.speak(frase);
}

// ---------- Privacidad ----------

async function permisoConcedido() {
  if (preferencias().vozAceptada) return true;
  const ok = await confirmar({
    titulo: '¿Activar el micrófono?',
    mensaje: 'Clorofila solo escucha mientras el botón «Hablar» está activado, y se para al terminar la frase. No graba ni guarda el audio: solo usa el texto de la orden para ejecutarla.',
    detalle: 'El reconocimiento lo hace el servicio de voz del navegador (en Chrome, los servidores de Google). Puedes retirar el permiso en Edición › Preferencias, o escribir las órdenes sin usar el micrófono.',
    aceptar: 'Activar el micrófono',
    cancelar: 'Ahora no',
  });
  if (ok) cambiarPreferencia('vozAceptada', true);
  else anunciar('Micrófono no activado. Puedes escribir la orden en el panel de voz.');
  return ok;
}

// ---------- Reconocimiento ----------

export async function alternarEscucha() {
  mostrarPanel();
  if (estado === E.ESCUCHANDO) { detener(); return; }
  if (!vozDisponible()) {
    cambiar(E.ERROR, { texto: '', confianza: null, mensaje: 'Este navegador no reconoce la voz. Escribe la orden en el campo de abajo.' });
    panel.querySelector('#voz-texto')?.focus();
    return;
  }
  if (!(await permisoConcedido())) { panel.querySelector('#voz-texto')?.focus(); return; }
  escuchar();
}

function detener() {
  reconocedor?.abort();
  reconocedor = null;
  if (estado === E.ESCUCHANDO) {
    if (!pendiente) metricas.abandonar('voz');
    cambiar(E.INACTIVO, { mensaje: 'He dejado de escuchar.' });
  }
}

const ERRORES = {
  'no-speech': 'No te he oído. Pulsa «Hablar» y di la orden.',
  'audio-capture': 'No encuentro ningún micrófono. Conecta uno o escribe la orden.',
  'not-allowed': 'El navegador no deja usar el micrófono. Permítelo en el candado de la barra de direcciones o escribe la orden.',
  'service-not-allowed': 'El servicio de voz no está disponible. Escribe la orden.',
  network: 'El reconocimiento de voz necesita conexión a internet. Escribe la orden mientras tanto.',
  'language-not-supported': 'El navegador no reconoce el español. Escribe la orden.',
};

function escuchar() {
  reconocedor?.abort();
  const r = new Reconocimiento();
  reconocedor = r;
  r.lang = 'es-ES';
  r.interimResults = true;
  r.maxAlternatives = 3;
  r.continuous = false;

  r.onresult = (evento) => {
    const resultado = evento.results[evento.results.length - 1];
    if (!resultado.isFinal) {
      cambiar(E.ESCUCHANDO, { texto: resultado[0].transcript, confianza: null, mensaje: '' });
      return;
    }
    // Varias transcripciones posibles: se queda con la que mejor se entiende.
    const alternativas = [...resultado].map((alt) => ({ texto: alt.transcript.trim(), confianza: alt.confidence > 0 ? alt.confidence : 1 }));
    procesar(alternativas);
  };
  r.onerror = (evento) => {
    if (evento.error === 'aborted') return;
    metricas.error('voz');
    cambiar(E.ERROR, { mensaje: ERRORES[evento.error] ?? 'Algo ha fallado con el reconocimiento. Inténtalo otra vez o escribe la orden.' });
    responder(ERRORES[evento.error] ?? 'Algo ha fallado.');
  };
  r.onend = () => {
    if (reconocedor === r) reconocedor = null;
    if (estado === E.ESCUCHANDO) cambiar(E.INACTIVO);
  };

  if (!pendiente) metricas.iniciar('voz');
  cambiar(E.ESCUCHANDO, { texto: '', confianza: null, mensaje: pendiente ? `Di «sí» o «no».` : 'Di la orden, por ejemplo «riega la albahaca».' });
  try {
    r.start();
  } catch {
    cambiar(E.ERROR, { mensaje: 'No se ha podido abrir el micrófono. Inténtalo de nuevo.' });
  }
}

// ---------- Interpretación y ejecución ----------

export function procesarTexto(texto) {
  mostrarPanel();
  if (!pendiente) metricas.iniciar('voz');
  procesar([{ texto, confianza: 1 }]);
}

function procesar(alternativas) {
  const plantas = almacen.obtener().plantas;
  const interpretadas = alternativas.map((a) => interpretar(a.texto, { plantas, confianza: a.confianza }));
  const r = interpretadas.filter((x) => x.intencion !== I.DESCONOCIDA).sort((a, b) => b.confianza - a.confianza)[0] ?? interpretadas[0];
  cambiar(E.PROCESANDO, { texto: r.texto, confianza: r.confianza, mensaje: '' });

  // Respuesta a una confirmación pendiente.
  if (pendiente && (r.intencion === I.CONFIRMAR || r.intencion === I.NEGAR)) {
    const p = pendiente;
    pendiente = null;
    if (r.intencion === I.CONFIRMAR) { ejecutarIntencion(p); return; }
    metricas.abandonar('voz');
    cambiar(E.INACTIVO, { mensaje: 'De acuerdo, no hago nada.' });
    responder('De acuerdo, no hago nada.');
    return;
  }
  pendiente = null;

  if (r.intencion === I.CONFIRMAR || r.intencion === I.NEGAR) {
    fallo('Ahora mismo no hay nada que confirmar. Di una orden, por ejemplo «riega la albahaca».');
    return;
  }
  if (r.intencion === I.DESCONOCIDA) {
    fallo(`No he entendido «${r.texto}». Prueba con «riega la albahaca» o di «ayuda».`);
    return;
  }
  if (REQUIEREN_PLANTA.has(r.intencion) && !r.plantaId) {
    fallo(r.candidatos?.length
      ? `Hay varias plantas que encajan: ${r.candidatos.join(' y ')}. Di el nombre completo.`
      : 'No encuentro esa planta. Di su nombre tal como aparece en «Mis plantas».');
    return;
  }
  // Confianza insuficiente: preguntar antes de actuar.
  if (r.confianza < UMBRAL_CONFIANZA) {
    pendiente = r;
    const pregunta = `¿Quieres ${describir(r)}?`;
    cambiar(E.CONFIRMACION, { mensaje: `${pregunta} No estoy del todo seguro de haberte entendido. Di «sí» o «no», o pulsa un botón.` });
    responder(pregunta, () => { if (estado === E.CONFIRMACION && vozDisponible() && preferencias().vozAceptada && ultimo.porVoz) escuchar(); });
    return;
  }
  ejecutarIntencion(r);
}

function fallo(mensaje) {
  metricas.error('voz');
  cambiar(E.ERROR, { mensaje });
  responder(mensaje);
}

function hecho(mensaje) {
  metricas.completar('voz');
  cambiar(E.EJECUTADO, { mensaje });
  responder(mensaje);
}

async function ejecutarIntencion(r) {
  const planta = r.plantaId ? almacen.plantaPorId(r.plantaId) : null;
  switch (r.intencion) {
    case I.REGAR:
      regar(planta.id);
      hecho(`Anotado el riego de «${planta.nombre}».`);
      break;
    case I.ABONAR:
      abonar(planta.id);
      hecho(`Anotado el abonado de «${planta.nombre}».`);
      break;
    case I.EDITAR:
      location.hash = `#/plantas/${planta.id}/editar`;
      hecho(`Abro «${planta.nombre}» para editarla.`);
      break;
    case I.ELIMINAR: {
      // Voz para iniciar, pantalla para confirmar: lo irreversible no se decide por un «sí» mal oído.
      cambiar(E.CONFIRMACION, { mensaje: `Confirma en la pantalla si quieres eliminar «${planta.nombre}».` });
      responder(`Confirma en la pantalla si quieres eliminar ${planta.nombre}.`);
      const borrada = await eliminar(planta.id);
      if (borrada) hecho(`«${planta.nombre}» eliminada.`);
      else { metricas.abandonar('voz'); cambiar(E.INACTIVO, { mensaje: 'Eliminación cancelada.' }); }
      break;
    }
    case I.REGAR_TODAS: {
      const n = almacen.obtener().plantas.filter((p) => necesitaRiego(p)).length;
      if (!n) { hecho('Ninguna planta necesita agua hoy.'); break; }
      ejecutar('regarPendientes');
      hecho(`Anotados ${n} riegos.`);
      break;
    }
    case I.CONSULTAR_HOY: {
      const lista = almacen.obtener().plantas.filter((p) => necesitaRiego(p)).map((p) => p.nombre);
      location.hash = '#/hoy';
      hecho(lista.length
        ? `Hoy toca regar ${lista.length === 1 ? 'una planta' : `${lista.length} plantas`}: ${lista.slice(0, -1).join(', ')}${lista.length > 1 ? ' y ' : ''}${lista.at(-1)}.`
        : 'Hoy no toca regar ninguna planta.');
      break;
    }
    case I.NUEVA:
      ejecutar('nuevaPlanta');
      hecho('Abro el formulario de planta nueva.');
      break;
    case I.BUSCAR:
      buscarTexto(r.busqueda);
      hecho(`Busco «${r.busqueda}» en tus plantas.`);
      break;
    case I.DESHACER:
      if (ejecutar('deshacer')) hecho('Deshecho.');
      else fallo('No hay nada que deshacer.');
      break;
    case I.GUARDAR:
      if (ejecutar('guardar')) hecho('Guardando.');
      else fallo('Para guardar, primero abre una planta o el formulario de planta nueva.');
      break;
    case I.IR:
      location.hash = r.destino;
      hecho(`Vamos a ${r.nombreDestino}.`);
      break;
    case I.TEMA: {
      const id = { claro: 'temaClaro', oscuro: 'temaOscuro', altoContraste: 'temaAltoContraste' }[r.tema];
      ejecutar(id);
      hecho(`Tema ${r.nombreTema} aplicado.`);
      break;
    }
    case I.AYUDA:
      mostrarOrdenes();
      hecho('Te enseño lo que puedes decir.');
      break;
    default:
      fallo('No sé hacer eso todavía.');
  }
}

export function mostrarOrdenes() {
  abrirDialogo({
    titulo: 'Órdenes de voz',
    clase: 'dialogo--ancho',
    contenido: html`
      <p>Pulsa <strong>Hablar</strong> (<kbd>Alt+H</kbd>) y di una de estas frases. No hace falta decirlas exactas: se entienden variantes («he regado…», «dale agua a…») y el nombre de la planta o su especie.</p>
      <table class="tabla tabla--atajos">
        <caption>Ejemplos</caption>
        <thead><tr><th scope="col">Di</th><th scope="col">Qué hace</th></tr></thead>
        <tbody>${EJEMPLOS.map(([frase, efecto]) => html`<tr><td>${frase}</td><td>${efecto}</td></tr>`)}</tbody>
      </table>
      <p class="texto-suave">Si la confianza del reconocimiento baja del ${UMBRAL_CONFIANZA * 100} %, Clorofila pregunta antes de hacer nada. Eliminar siempre se confirma en la pantalla.</p>`,
  });
}

// ---------- Montaje ----------

export function montarPanelVoz(elemento) {
  panel = elemento;
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-cerrar-voz]')) {
      detener();
      panel.hidden = true;
      document.querySelector('#barra-herramientas [data-accion="hablar"]')?.focus();
    }
    if (e.target.closest('[data-voz-hablar]')) { ultimo.porVoz = true; alternarEscucha(); }
    if (e.target.closest('[data-voz-ayuda]')) mostrarOrdenes();
    if (e.target.closest('[data-voz-si]')) procesarTexto('sí');
    if (e.target.closest('[data-voz-no]')) procesarTexto('no');
  });
  panel.addEventListener('submit', (e) => {
    e.preventDefault();
    const campo = panel.querySelector('#voz-texto');
    const texto = campo.value.trim();
    if (!texto) { campo.focus(); anunciar('Escribe una orden, por ejemplo «riega la albahaca».'); return; }
    ultimo.porVoz = false;
    procesarTexto(texto);
    panel.querySelector('#voz-texto').focus();
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); panel.querySelector('[data-cerrar-voz]').click(); }
  });
}

export function iniciarVoz() {
  ultimo.porVoz = true;
  return alternarEscucha();
}
