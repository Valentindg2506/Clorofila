// Vista «Informe»: medir para decidir.
//  · Métricas ligadas a tareas (tasa de éxito, tiempo, errores) y cuestionario de satisfacción.
//  · Auditoría de contraste del tema activo y editor de temas que rechaza lo que no cumple.

import { html, pintar, descargar, conservarFoco } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import { metricas } from '../nucleo/registroMetricas.js';
import { preferencias, coloresTema, nombreTema, guardarTemaPersonalizado } from '../nucleo/preferencias.js';
import { PREGUNTAS } from '../logica/metricas.js';
import { auditarTema, derivarTema, validarTema, TEMA_PASTEL, ErrorContraste } from '../logica/temas.js';
import { formatearRatio } from '../logica/contraste.js';
import { hoyISO } from '../logica/datos.js';
import { avisar, anunciar, confirmar } from '../interfaz/dialogos.js';
import { interruptor, enlazarInterruptores } from '../interfaz/preferenciasDialogo.js';
import { cabeceraVista } from './comunes.js';

let raiz = null;
let editor = { base: 'claro', primario: '#3B5D3B', fondo: '#F2EADC', texto: '#2C2B22' };

const porcentaje = (v) => (v === null ? '—' : `${Math.round(v * 100)} %`);
const segundos = (ms) => (ms === null ? '—' : `${(ms / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} s`);
const decimal = (v) => (v === null ? '—' : v.toLocaleString('es-ES', { maximumFractionDigits: 2 }));
const ICONO_TONO = { exito: 'check', aviso: 'alerta', error: 'alerta', neutro: 'info' };

function seccionMetricas() {
  const filas = metricas.resumen();
  const t = metricas.totales();
  return html`
    <section class="seccion" aria-labelledby="t-metricas">
      <div class="seccion__cabecera">
        <h2 id="t-metricas" class="seccion__titulo">Métricas de las tareas</h2>
        <div class="grupo-botones">
          <button type="button" class="boton boton--secundario" data-exportar-metricas>${icono('descargar')}<span>Exportar métricas</span></button>
          <button type="button" class="boton boton--fantasma" data-reiniciar-metricas>Reiniciar métricas…</button>
        </div>
      </div>
      <p class="texto-suave">Se registran mientras usas la aplicación. Cada métrica está ligada a una tarea concreta, así que los datos sirven para decidir qué rediseñar.</p>
      <ul class="resumen" aria-label="Totales">
        <li class="cifra cifra--neutro"><span class="cifra__valor">${t.sesiones}</span><span class="cifra__etiqueta">sesiones</span></li>
        <li class="cifra cifra--${t.erroresPorSesion > 2 ? 'aviso' : 'neutro'}"><span class="cifra__valor">${decimal(t.erroresPorSesion)}</span><span class="cifra__etiqueta">errores por sesión</span></li>
      </ul>
      <div class="tabla-desplazable" tabindex="0" role="region" aria-labelledby="cap-metricas">
        <table class="tabla">
          <caption id="cap-metricas">Resultados por tarea</caption>
          <thead><tr><th scope="col">Tarea</th><th scope="col">Intentos terminados</th><th scope="col">Tasa de éxito</th><th scope="col">Tiempo medio</th><th scope="col">Errores por intento</th><th scope="col">Interpretación</th></tr></thead>
          <tbody>${filas.map((f) => html`
            <tr>
              <th scope="row">${f.nombre}</th>
              <td>${f.finalizadas}</td>
              <td>${porcentaje(f.tasaExito)}</td>
              <td>${f.instantanea ? 'Inmediata' : segundos(f.tiempoMedio)}</td>
              <td>${decimal(f.erroresPorIntento)}</td>
              <td><span class="insignia insignia--tono-${f.interpretacion.tono}">${icono(ICONO_TONO[f.interpretacion.tono])}<span>${f.interpretacion.texto}</span></span></td>
            </tr>`)}</tbody>
        </table>
      </div>
      <p class="texto-pequeno texto-suave">Un intento se abandona al salir del formulario sin guardar o al cancelar una eliminación. Un error es cada campo rechazado al guardar, cada fallo de guardado y cada riego deshecho.</p>
    </section>`;
}

function seccionSatisfaccion() {
  const s = metricas.satisfaccion();
  const escala = ['Nada de acuerdo', 'Poco de acuerdo', 'Neutral', 'Bastante de acuerdo', 'Totalmente de acuerdo'];
  return html`
    <section class="seccion" aria-labelledby="t-satisfaccion">
      <h2 id="t-satisfaccion" class="seccion__titulo">Cuestionario breve de satisfacción</h2>
      <p class="texto-suave">${s.total ? `Respuestas recogidas: ${s.total}. Media global: ${decimal(s.global)} sobre 5.` : 'Todavía no hay respuestas. Rellénalo después de probar la aplicación.'}</p>
      <form class="formulario formulario--compacto" data-cuestionario novalidate>
        ${PREGUNTAS.map((p, i) => html`
          <fieldset class="campo grupo-opciones escala" data-campo="p${i}" aria-describedby="p${i}-error">
            <legend class="campo__etiqueta">${i + 1}. ${p} <span class="obligatorio" aria-hidden="true">*</span>${s.porPregunta[i] !== null ? html` <span class="texto-suave">(media ${decimal(s.porPregunta[i])})</span>` : ''}</legend>
            <div class="escala__opciones">${escala.map((t, v) => html`
              <label class="escala__opcion"><input type="radio" name="p${i}" value="${v + 1}" required><span class="escala__numero">${v + 1}</span><span class="escala__texto">${t}</span></label>`)}</div>
            <p class="campo__error" id="p${i}-error" hidden></p>
          </fieldset>`)}
        <button type="submit" class="boton boton--primario">${icono('check')}<span>Enviar respuestas</span></button>
      </form>
    </section>`;
}

function filaAuditoria(r) {
  return html`
    <tr>
      <th scope="row">${r.uso}</th>
      <td><span class="muestra" style="background:${r.colorDetras};color:${r.colorDelante};border-color:${r.colorDelante}" aria-hidden="true">Aa</span> <code>${r.colorDelante}</code> sobre <code>${r.colorDetras}</code></td>
      <td>${formatearRatio(r.ratio)}</td>
      <td>${String(r.minimo).replace('.', ',')}:1 · ${r.criterio}</td>
      <td>${r.cumple ? html`<span class="insignia insignia--tono-exito">${icono('check')}<span>Cumple</span></span>` : html`<span class="insignia insignia--tono-error">${icono('alerta')}<span>No cumple</span></span>`}</td>
    </tr>`;
}

function seccionAuditoria() {
  const id = preferencias().tema;
  const resultados = auditarTema(coloresTema(id));
  const fallos = resultados.filter((r) => !r.cumple).length;
  return html`
    <section class="seccion" aria-labelledby="t-auditoria">
      <h2 id="t-auditoria" class="seccion__titulo">Auditoría de contraste · tema ${nombreTema(id)}</h2>
      <p>${fallos ? `${fallos} combinaciones no cumplen.` : `Las ${resultados.length} combinaciones de color del tema cumplen WCAG 2.2 AA.`} Los valores se calculan con la fórmula de luminancia relativa, no a ojo, y se truncan a dos decimales.</p>
      <details class="desplegable">
        <summary>Ver las ${resultados.length} combinaciones</summary>
        <div class="tabla-desplazable" tabindex="0" role="region" aria-label="Combinaciones de color del tema activo">
          <table class="tabla tabla--compacta">
            <thead><tr><th scope="col">Uso</th><th scope="col">Colores</th><th scope="col">Contraste</th><th scope="col">Mínimo · criterio</th><th scope="col">Resultado</th></tr></thead>
            <tbody>${resultados.map(filaAuditoria)}</tbody>
          </table>
        </div>
      </details>
    </section>`;
}

const estiloVariables = (colores) => Object.entries(colores).map(([k, v]) => `--color-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${v}`).join(';');

function resultadoEditor() {
  const colores = derivarTema(editor);
  const resultados = auditarTema(colores);
  const fallos = resultados.filter((r) => !r.cumple);
  return html`
    <div class="vista-previa" style="${estiloVariables(colores)}" aria-label="Vista previa del tema" role="group">
      <p class="vista-previa__titulo">Monstera del salón</p>
      <p class="vista-previa__texto">Texto de ayuda con el color suave.</p>
      <span class="boton boton--primario boton--pequeno" aria-hidden="true">${icono('gota')} Regar</span>
      <p class="campo__error">${icono('alerta')} <span>La frecuencia debe estar entre 1 y 60 días.</span></p>
    </div>
    <div class="resultado-editor" data-resultado>
      ${fallos.length
        ? html`<p class="mensaje mensaje--error">${icono('alerta')}<span><strong>No se puede aplicar:</strong> ${fallos.length} ${fallos.length === 1 ? 'combinación no cumple' : 'combinaciones no cumplen'} el contraste mínimo.</span></p>
          <ul class="lista-fallos">${fallos.map((f) => html`<li>${f.uso}: <strong>${formatearRatio(f.ratio)}</strong> (mínimo ${String(f.minimo).replace('.', ',')}:1, criterio ${f.criterio})</li>`)}</ul>`
        : html`<p class="mensaje mensaje--exito">${icono('check')}<span>Las ${resultados.length} combinaciones cumplen WCAG 2.2 AA. Ya puedes aplicarlo.</span></p>`}
    </div>`;
}

function seccionEditor() {
  const color = (campo, etiqueta) => html`
    <div class="campo campo--color">
      <label for="ed-${campo}" class="campo__etiqueta">${etiqueta}</label>
      <div class="campo__fila"><input type="color" id="ed-${campo}" name="${campo}" value="${editor[campo]}" data-foco="ed-${campo}"><code data-hex="${campo}">${editor[campo].toUpperCase()}</code></div>
    </div>`;
  return html`
    <section class="seccion" aria-labelledby="t-editor">
      <h2 id="t-editor" class="seccion__titulo">Editor de temas</h2>
      <p class="texto-suave">Elige tres colores y Clorofila calcula el resto. El tema solo se aplica si supera la auditoría: un tema que no cumple se rechaza.</p>
      <form class="editor-tema" data-editor novalidate>
        <fieldset class="campo grupo-opciones grupo-opciones--en-linea">
          <legend class="campo__etiqueta">Base</legend>
          ${[['claro', 'Clara'], ['oscuro', 'Oscura']].map(([v, t]) => html`<label class="casilla"><input type="radio" name="base" value="${v}" ${editor.base === v ? html`checked` : ''}> ${t}</label>`)}
        </fieldset>
        ${color('primario', 'Color principal')}
        ${color('fondo', 'Fondo')}
        ${color('texto', 'Texto')}
        <div class="editor-tema__resultado" data-resultado-editor>${resultadoEditor()}</div>
        <div class="grupo-botones">
          <button type="submit" class="boton boton--primario" data-aplicar>${icono('paleta')}<span>Aplicar tema</span></button>
          <button type="button" class="boton boton--secundario" data-pastel>Probar el tema «Pastel»</button>
          <button type="button" class="boton boton--fantasma" data-actual>Partir del tema claro</button>
        </div>
      </form>
    </section>`;
}

function seccionPruebas() {
  return html`
    <section class="seccion" aria-labelledby="t-pruebas">
      <h2 id="t-pruebas" class="seccion__titulo">Herramientas de prueba</h2>
      <p class="texto-suave">Para comprobar cómo responde la interfaz cuando algo sale mal.</p>
      <div data-interruptores>${interruptor({ clave: 'simularFallo', titulo: 'Simular un fallo al guardar', descripcion: 'El siguiente guardado del formulario fallará y mostrará el estado de error con «Reintentar».' })}</div>
    </section>`;
}

function contenido() {
  return html`
    ${cabeceraVista({ titulo: 'Informe de usabilidad', subtitulo: 'Métricas de uso, satisfacción y auditoría de accesibilidad del tema.' })}
    ${seccionMetricas()}${seccionSatisfaccion()}${seccionAuditoria()}${seccionEditor()}${seccionPruebas()}`;
}

function refrescarEditor() {
  const zona = raiz.querySelector('[data-resultado-editor]');
  pintar(zona, resultadoEditor());
  for (const campo of ['primario', 'fondo', 'texto']) raiz.querySelector(`[data-hex="${campo}"]`).textContent = editor[campo].toUpperCase();
  let cumple = true;
  try { validarTema(derivarTema(editor)); } catch { cumple = false; }
  raiz.querySelector('[data-aplicar]').setAttribute('aria-disabled', String(!cumple));
}

function enlazar() {
  raiz.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.matches('[data-cuestionario]')) enviarCuestionario(e.target);
    if (e.target.matches('[data-editor]')) aplicarTema();
  });
  raiz.addEventListener('input', (e) => {
    const form = e.target.closest('[data-editor]');
    if (form) {
      editor = { ...editor, [e.target.name]: e.target.value };
      refrescarEditor();
    }
    const pregunta = e.target.closest('[data-cuestionario] [data-campo]');
    if (pregunta) marcarPregunta(pregunta, '');
  });
  raiz.addEventListener('change', (e) => {
    if (e.target.closest('[data-editor]') && e.target.type === 'color') {
      const fallos = auditarTema(derivarTema(editor)).filter((r) => !r.cumple).length;
      anunciar(fallos ? `${fallos} combinaciones no cumplen el contraste.` : 'Todas las combinaciones cumplen.');
    }
  });
  raiz.addEventListener('click', async (e) => {
    if (e.target.closest('[data-pastel]')) {
      editor = { base: TEMA_PASTEL.base, primario: TEMA_PASTEL.primario, fondo: TEMA_PASTEL.fondo, texto: TEMA_PASTEL.texto };
      sincronizarEditor();
      aplicarTema();
    }
    if (e.target.closest('[data-actual]')) {
      editor = { base: 'claro', primario: '#3B5D3B', fondo: '#F2EADC', texto: '#2C2B22' };
      sincronizarEditor();
      anunciar('Editor restablecido con los colores del tema claro.');
    }
    if (e.target.closest('[data-exportar-metricas]')) {
      descargar(`clorofila-metricas-${hoyISO()}.json`, JSON.stringify(metricas.exportar(), null, 2), 'application/json');
      avisar({ tipo: 'exito', mensaje: 'Métricas descargadas.' });
    }
    if (e.target.closest('[data-reiniciar-metricas]')) {
      const ok = await confirmar({ titulo: '¿Reiniciar las métricas?', mensaje: 'Se borrarán todas las métricas y respuestas del cuestionario recogidas hasta ahora. Tu colección de plantas no se toca.', aceptar: 'Reiniciar métricas', peligro: true });
      if (ok) { metricas.reiniciar(); vistaInforme.actualizar(); avisar({ tipo: 'exito', mensaje: 'Métricas reiniciadas.' }); }
    }
  });
  enlazarInterruptores(raiz.querySelector('[data-interruptores]'));
}

function sincronizarEditor() {
  const form = raiz.querySelector('[data-editor]');
  form.elements.base.value = editor.base;
  for (const campo of ['primario', 'fondo', 'texto']) form.elements[campo].value = editor[campo];
  refrescarEditor();
}

function aplicarTema() {
  try {
    guardarTemaPersonalizado(derivarTema(editor));
    avisar({ tipo: 'exito', mensaje: 'Tema personalizado aplicado. Puedes volver a los otros desde Ver › Tema.' });
  } catch (error) {
    if (!(error instanceof ErrorContraste)) throw error;
    avisar({ tipo: 'error', mensaje: `Tema rechazado: ${error.fallos.length} combinaciones no llegan al contraste mínimo. Revisa la lista bajo la vista previa.`, duracion: 10000 });
    raiz.querySelector('[data-resultado]')?.focus?.();
  }
}

function marcarPregunta(caja, mensaje) {
  const error = caja.querySelector('.campo__error');
  caja.classList.toggle('campo--error', Boolean(mensaje));
  error.hidden = !mensaje;
  pintar(error, mensaje ? html`${icono('alerta')}<span>${mensaje}</span>` : '');
}

function enviarCuestionario(form) {
  const respuestas = PREGUNTAS.map((_, i) => Number(new FormData(form).get(`p${i}`)) || null);
  const faltan = respuestas.map((r, i) => (r ? null : i)).filter((i) => i !== null);
  form.querySelectorAll('[data-campo]').forEach((caja, i) => marcarPregunta(caja, faltan.includes(i) ? 'Elige un valor del 1 al 5.' : ''));
  if (faltan.length) {
    form.querySelector(`[name="p${faltan[0]}"]`).focus();
    anunciar(`Falta responder ${faltan.length === 1 ? 'una pregunta' : `${faltan.length} preguntas`}.`);
    return;
  }
  metricas.registrarSatisfaccion(respuestas);
  avisar({ tipo: 'exito', mensaje: '¡Gracias! Tus respuestas se han guardado.' });
  vistaInforme.actualizar();
}

export const vistaInforme = {
  titulo: () => 'Informe',
  montar(elemento) {
    raiz = elemento;
    pintar(raiz, contenido());
    enlazar();
    refrescarEditor();
  },
  actualizar() {
    // Los datos de plantas no afectan a esta vista; se repinta tras métricas o cambio de tema.
    conservarFoco(raiz, () => { pintar(raiz, contenido()); refrescarEditor(); enlazarInterruptores(raiz.querySelector('[data-interruptores]')); });
  },
};

