// Guía de estilos viva: el mockup de alta fidelidad con tokens, tipografía, iconos,
// estados de cada control y criterio para elegir controles. Se pinta con el tema activo.

import { html, pintar } from '../nucleo/utilidades.js';
import { icono, NOMBRES_ICONOS } from '../nucleo/iconos.js';
import { preferencias, coloresTema, nombreTema } from '../nucleo/preferencias.js';
import { ratioContraste, formatearRatio } from '../logica/contraste.js';
import { cabeceraVista } from './comunes.js';

const PALETA = [
  ['primario', 'sobrePrimario', 'Primario', 'Acción principal, enlaces, selección'],
  ['exito', 'exitoFondo', 'Éxito', 'Confirmaciones, «Guardada ✓»'],
  ['aviso', 'avisoFondo', 'Advertencia', 'Riegos próximos, precaución'],
  ['error', 'errorFondo', 'Error', 'Errores y acciones destructivas'],
  ['info', 'infoFondo', 'Información', 'Mensajes neutros'],
  ['texto', 'fondo', 'Neutro · texto', 'Texto principal'],
  ['textoSuave', 'superficie', 'Neutro · suave', 'Ayudas, placeholder, metadatos'],
  ['borde', 'superficie', 'Neutro · borde', 'Bordes de campos (3:1)'],
];

const TIPOGRAFIA = [
  ['--texto-display', 'Título de pantalla grande', 'Clorofila'],
  ['--texto-titulo', 'Título de vista (h1)', 'Mis plantas'],
  ['--texto-subtitulo', 'Título de sección (h2)', 'Toca regar'],
  ['--texto-base', 'Texto base (16 px)', 'Regar cada 7 días. Luz indirecta.'],
  ['--texto-sm', 'Ayuda y metadatos', 'Cómo la llamas tú, para reconocerla.'],
];

const ESTADOS_BOTON = [
  ['Normal', 'boton--primario', 'Guardar', 'check'],
  ['Hover', 'boton--primario es-hover', 'Guardar', 'check'],
  ['Foco', 'boton--primario es-foco', 'Guardar', 'check'],
  ['Pulsado', 'boton--primario es-pulsado', 'Guardar', 'check'],
  ['Deshabilitado', 'boton--primario es-deshabilitado', 'Guardar', 'check'],
  ['Cargando', 'boton--primario boton--cargando', 'Guardando…', null],
  ['Éxito', 'boton--primario boton--exito', 'Guardada ✓', null],
  ['Error', 'boton--peligro', 'Reintentar', 'rotar'],
];

const CONTROLES = [
  ['Casilla de verificación', 'Selección múltiple e independiente', '«Necesita también»: abonar, pulverizar, girar', html`<label class="casilla"><input type="checkbox" checked> Pulverizar las hojas</label>`],
  ['Botón de opción', 'Una opción entre pocas (2–5) visibles', 'Ubicación (3 opciones) · tipo de actividad del diario', html`<label class="casilla"><input type="radio" name="demo-radio" checked> Interior</label><label class="casilla"><input type="radio" name="demo-radio"> Jardín</label>`],
  ['Lista desplegable', 'Una opción entre muchas con poco espacio', 'Categoría (12 opciones) · filtros', html`<select class="control" aria-label="Categoría de ejemplo"><option>Suculenta</option><option>Helecho</option></select>`],
  ['Interruptor', 'Activar o desactivar con efecto inmediato', 'Preferencias: avisos, reducir animaciones', html`<span class="interruptor interruptor--activo" role="img" aria-label="Interruptor activado"><span class="interruptor__pista"><span class="interruptor__pomo"></span></span><span class="interruptor__estado">Sí</span></span>`],
  ['Control deslizante', 'Valor en un rango cuando importa la posición', 'Luz que necesita · tamaño del texto', html`<input type="range" value="60" aria-label="Luz de ejemplo">`],
];

function contenido() {
  const idTema = preferencias().tema;
  const colores = coloresTema(idTema);
  return html`
    ${cabeceraVista({ titulo: 'Guía de estilos', subtitulo: `Tokens y estados de los componentes con el tema ${nombreTema(idTema)}. Ninguna pantalla inventa su propio estilo: todas usan estas piezas.` })}

    <section class="seccion" aria-labelledby="g-paleta">
      <h2 id="g-paleta" class="seccion__titulo">Paleta con intención</h2>
      <p class="texto-suave">Principales, semánticos y neutros. Cada color tiene un uso; el color refuerza el mensaje, nunca lo sustituye.</p>
      <ul class="paleta">${PALETA.map(([delante, detras, nombre, uso]) => html`
        <li class="paleta__color">
          <span class="paleta__muestra" style="background:${colores[delante]};color:${colores[detras]}" aria-hidden="true">Aa</span>
          <span class="paleta__nombre">${nombre}</span>
          <code>--color-${delante.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}</code>
          <code>${colores[delante]}</code>
          <span class="texto-pequeno texto-suave">${uso} · ${formatearRatio(ratioContraste(colores[delante], colores[detras]))}</span>
        </li>`)}</ul>
    </section>

    <section class="seccion" aria-labelledby="g-tipo">
      <h2 id="g-tipo" class="seccion__titulo">Tipografía para escanear</h2>
      <p class="texto-suave">Atkinson Hyperlegible, diseñada para distinguir bien caracteres parecidos (I, l, 1). Tamaños en rem: crecen con el ajuste de texto.</p>
      <dl class="tipografia">${TIPOGRAFIA.map(([token, uso, ejemplo]) => html`
        <div class="tipografia__fila"><dt><code>${token}</code><span class="texto-suave texto-pequeno">${uso}</span></dt><dd style="font-size:var(${token})">${ejemplo}</dd></div>`)}</dl>
    </section>

    <section class="seccion" aria-labelledby="g-iconos">
      <h2 id="g-iconos" class="seccion__titulo">Iconografía</h2>
      <p class="texto-suave">Un solo estilo de trazo (24 px, grosor 2). En las acciones, siempre icono + etiqueta; el único botón solo-icono (⋮) tiene nombre accesible propio.</p>
      <ul class="iconos">${NOMBRES_ICONOS.map((n) => html`<li>${icono(n)}<span>${n}</span></li>`)}</ul>
    </section>

    <section class="seccion" aria-labelledby="g-botones">
      <h2 id="g-botones" class="seccion__titulo">Estados de un botón</h2>
      <p class="texto-suave">Muestras estáticas (no interactivas) de cada estado. El foco es un anillo de dos tonos que contrasta sobre cualquier fondo; deshabilitado usa colores propios, no opacidad.</p>
      <ul class="estados" inert>${ESTADOS_BOTON.map(([nombre, clase, texto, ic]) => html`
        <li class="estados__item"><span class="boton ${clase}">${ic ? icono(ic) : ''}<span>${texto}</span></span><span class="estados__nombre">${nombre}</span></li>`)}</ul>
    </section>

    <section class="seccion" aria-labelledby="g-campos">
      <h2 id="g-campos" class="seccion__titulo">Estados de un campo</h2>
      <div class="estados estados--campos" inert>
        <div class="campo"><span class="campo__etiqueta">Normal</span><span class="control control--demo">Monstera</span></div>
        <div class="campo"><span class="campo__etiqueta">Foco</span><span class="control control--demo es-foco">Monstera</span></div>
        <div class="campo campo--error"><span class="campo__etiqueta">Error</span><span class="control control--demo">0</span><p class="campo__error">${icono('alerta')}<span>La frecuencia debe estar entre 1 y 60 días.</span></p></div>
        <div class="campo"><span class="campo__etiqueta">Deshabilitado</span><span class="control control--demo es-deshabilitado">No editable</span></div>
      </div>
    </section>

    <section class="seccion" aria-labelledby="g-controles">
      <h2 id="g-controles" class="seccion__titulo">Elegir el control por el contexto</h2>
      <div class="tabla-desplazable" tabindex="0" role="region" aria-label="Tabla de controles y su uso">
        <table class="tabla">
          <thead><tr><th scope="col">Control</th><th scope="col">Cuándo usarlo</th><th scope="col">Dónde está en Clorofila</th><th scope="col">Ejemplo</th></tr></thead>
          <tbody>${CONTROLES.map(([c, cuando, donde, ejemplo]) => html`<tr><th scope="row">${c}</th><td>${cuando}</td><td>${donde}</td><td class="tabla__ejemplo">${ejemplo}</td></tr>`)}</tbody>
        </table>
      </div>
    </section>

    <section class="seccion" aria-labelledby="g-espacio">
      <h2 id="g-espacio" class="seccion__titulo">Espaciado y densidad</h2>
      <p class="texto-suave">Escala de espaciado en tokens. La vista compacta (Ver › Vista compacta) solo cambia el valor de estos tokens.</p>
      <ul class="espaciado">${['xs', 'sm', 'md', 'lg', 'xl'].map((t) => html`<li><span class="espaciado__barra" style="width:var(--espacio-${t})"></span><code>--espacio-${t}</code></li>`)}</ul>
    </section>`;
}

let raiz = null;
export const vistaEstilos = {
  titulo: () => 'Guía de estilos',
  montar(elemento) { raiz = elemento; pintar(raiz, contenido()); },
  actualizar() { pintar(raiz, contenido()); },
};
