// Preferencias: interruptores (role="switch") con efecto inmediato, sin botón Guardar,
// y un control deslizante para el tamaño del texto (importa más la posición que el valor exacto).

import { html } from '../nucleo/utilidades.js';
import { preferencias, cambiarPreferencia } from '../nucleo/preferencias.js';
import { abrirDialogo, anunciar } from './dialogos.js';

export function interruptor({ clave, titulo, descripcion }) {
  const activo = preferencias()[clave];
  return html`
    <div class="ajuste">
      <div class="ajuste__texto">
        <span class="ajuste__titulo" id="aj-${clave}">${titulo}</span>
        <p class="ajuste__descripcion" id="aj-${clave}-desc">${descripcion}</p>
      </div>
      <button type="button" role="switch" class="interruptor" aria-checked="${String(activo)}" data-preferencia="${clave}" data-foco="sw-${clave}"
        aria-labelledby="aj-${clave}" aria-describedby="aj-${clave}-desc">
        <span class="interruptor__pista" aria-hidden="true"><span class="interruptor__pomo"></span></span>
        <span class="interruptor__estado" aria-hidden="true">${activo ? 'Sí' : 'No'}</span>
      </button>
    </div>`;
}

export function enlazarInterruptores(raiz) {
  raiz.addEventListener('click', (e) => {
    const boton = e.target.closest('[role="switch"][data-preferencia]');
    if (!boton) return;
    const clave = boton.dataset.preferencia;
    const nuevo = !preferencias()[clave];
    cambiarPreferencia(clave, nuevo);
    boton.setAttribute('aria-checked', String(nuevo));
    boton.querySelector('.interruptor__estado').textContent = nuevo ? 'Sí' : 'No';
  });
}

export function abrirPreferencias() {
  const p = preferencias();
  abrirDialogo({
    titulo: 'Preferencias',
    contenido: html`
      <p class="texto-suave">Los cambios se aplican al momento.</p>
      ${interruptor({ clave: 'avisos', titulo: 'Avisos de riego al abrir', descripcion: 'Al entrar, un aviso te dice cuántas plantas toca regar.' })}
      ${interruptor({ clave: 'respuestasHabladas', titulo: 'Respuestas habladas', descripcion: 'Al dar una orden por voz, Clorofila contesta también en voz alta.' })}
      ${interruptor({ clave: 'vozAceptada', titulo: 'Permiso para usar el micrófono', descripcion: 'Si lo desactivas, se volverá a pedir la próxima vez que pulses «Hablar».' })}
      ${interruptor({ clave: 'reducirMovimiento', titulo: 'Reducir animaciones', descripcion: 'Quita transiciones y desplazamientos animados.' })}
      <div class="campo">
        <label for="pref-texto" class="campo__etiqueta">Tamaño del texto</label>
        <p class="campo__ayuda" id="pref-texto-ayuda">Afecta a toda la aplicación. El diseño se reorganiza para que nada se corte.</p>
        <div class="deslizador">
          <span aria-hidden="true" class="deslizador__extremo">A</span>
          <input id="pref-texto" type="range" min="90" max="140" step="10" value="${p.tamanoTexto}"
            aria-describedby="pref-texto-ayuda" aria-valuetext="${p.tamanoTexto} %">
          <span aria-hidden="true" class="deslizador__extremo deslizador__extremo--grande">A</span>
          <output for="pref-texto" class="deslizador__valor">${p.tamanoTexto} %</output>
        </div>
      </div>`,
    alMontar: (dialogo) => {
      enlazarInterruptores(dialogo);
      const rango = dialogo.querySelector('#pref-texto');
      rango.addEventListener('input', () => {
        const v = Number(rango.value);
        rango.setAttribute('aria-valuetext', `${v} %`);
        dialogo.querySelector('output').textContent = `${v} %`;
        cambiarPreferencia('tamanoTexto', v);
      });
      rango.addEventListener('change', () => anunciar(`Tamaño del texto: ${rango.value} %`));
    },
  });
}
