// Inicio: observatorio botánico con una ronda diaria y una agenda explorables.

import { html, pintar, conservarFoco } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { hoyISO, estadoRiego, formatearFechaLarga, formatearFechaCorta, proximoRiego, sumarDias, etiquetaLuz, diferenciaDias } from '../logica/datos.js';
import { regar, ejecutar } from '../interfaz/acciones.js';
import { estadoVacio, insigniaRiego } from './comunes.js';

let raiz = null;
let modoAgenda = 'hoy';
let plantaActiva = null;
let plantaRegando = null;
let luzEscena = 64;
let diaAgendaSeleccionado = null;
let arrastreRegadera = null;
let omitirClickRegadera = false;
let anguloPlanta = 0;

function bienvenida(fecha, total) {
  return html`<section class="portada-jardin" aria-labelledby="titulo-portada">
    <div class="portada-jardin__foto" role="img" aria-label="Monstera iluminada en un invernadero oscuro"></div>
    <div class="portada-jardin__velo" aria-hidden="true"></div>
    <div class="portada-jardin__contenido">
      <div class="portada-jardin__marca"><span class="marca-viva">${icono('hoja')}</span><span>CUADERNO VIVO <i></i> COLECCIÓN DE CASA</span></div>
      <p class="portada-jardin__ceja">${fecha}</p>
      <h1 id="titulo-portada" data-titulo-vista tabindex="-1">Cultivar es<br><em>observar.</em></h1>
      <p class="portada-jardin__texto">Un lugar para escuchar el ritmo de tus plantas y cuidar cada pequeño cambio.</p>
      <div class="portada-jardin__acciones"><a class="boton boton--primario boton--cosecha" href="#/plantas/nueva">${icono('mas')}<span>Añadir a mi jardín</span></a><span class="portada-jardin__coleccion"><strong>${String(total).padStart(2, '0')}</strong> ESPECIES EN TU COLECCIÓN</span></div>
    </div>
    <div class="portada-jardin__nota"><span>MONSTERA DEL SALÓN</span><span>01 — FOLLAJE</span></div>
    <span class="portada-jardin__ornamento" aria-hidden="true">01 <i></i> ${String(total).padStart(2, '0')}</span>
  </section>`;
}

function estadoColeccion(plantas, hoy) {
  const pendientes = plantas.filter((p) => estadoRiego(p, hoy).dias <= 0);
  const atrasadas = pendientes.filter((p) => estadoRiego(p, hoy).dias < 0).length;
  const alDia = plantas.length - pendientes.length;
  return html`<section class="marcadores-jardin" aria-label="Resumen de cuidados">
    <div class="marcadores-jardin__introduccion"><span class="marcadores-jardin__punto"></span><span>RITMO DE HOY</span></div>
    <div class="marcador"><strong>${String(pendientes.length).padStart(2, '0')}</strong><span>pendientes<br>de cuidado</span></div>
    <span class="marcadores-jardin__linea"></span>
    <div class="marcador"><strong>${String(atrasadas).padStart(2, '0')}</strong><span>necesitan<br>atención</span></div>
    <span class="marcadores-jardin__linea"></span>
    <div class="marcador marcador--suave"><strong>${String(alDia).padStart(2, '0')}</strong><span>siguen<br>su ritmo</span></div>
    <span class="marcadores-jardin__estado">${icono(atrasadas ? 'reloj' : 'check')} ${atrasadas ? 'Ronda abierta' : 'Jardín en calma'}</span>
  </section>`;
}

function filaCuidado(planta, hoy, activa, indice) {
  const estado = estadoRiego(planta, hoy);
  const retraso = estado.dias < 0;
  return html`<li class="ronda-item${activa ? ' ronda-item--activa' : ''}${retraso ? ' ronda-item--retrasada' : ''}">
    <span class="ronda-item__numero">${String(indice + 1).padStart(2, '0')}</span>
    <button type="button" class="ronda-item__planta" data-planta-ficha="${planta.id}" data-foco="ficha-${planta.id}" aria-pressed="${String(activa)}">
      <span class="ronda-item__nombre">${planta.nombre}</span><span class="ronda-item__especie">${planta.especie || planta.categoria}</span>
    </button>
    <span class="ronda-item__estado">${insigniaRiego(planta, hoy)}</span>
    <button type="button" class="ronda-item__agua" data-regar="${planta.id}" data-foco="regar-${planta.id}" aria-label="Regar ${planta.nombre}" ${planta.ultimoRiego === hoy ? html`aria-disabled="true" aria-describedby="regado-${planta.id}"` : ''}>
      ${planta.ultimoRiego === hoy ? icono('check') : icono('gota')}<span>${planta.ultimoRiego === hoy ? 'Hecho' : 'Regar'}</span>
    </button>
    ${planta.ultimoRiego === hoy ? html`<span class="solo-lector" id="regado-${planta.id}">El riego de hoy ya está registrado.</span>` : ''}
  </li>`;
}

function ronda(planta, hoy, activa) {
  const pendientes = planta.filter((p) => estadoRiego(p, hoy).dias <= 0).sort((a, b) => estadoRiego(a, hoy).dias - estadoRiego(b, hoy).dias || a.nombre.localeCompare(b.nombre, 'es'));
  const proximas = planta.map((p) => ({ p, estado: estadoRiego(p, hoy) })).filter(({ estado }) => estado.dias > 0 && estado.dias <= 7).sort((a, b) => a.estado.dias - b.estado.dias || a.p.nombre.localeCompare(b.p.nombre, 'es'));
  const diaSeleccionado = diaAgendaSeleccionado ? sumarDias(hoy, diferenciaDias(hoy, diaAgendaSeleccionado)) : null;
  const lista = modoAgenda === 'hoy' ? pendientes : diaSeleccionado
    ? planta.filter((p) => proximoRiego(p) === diaSeleccionado)
    : proximas.map(({ p }) => p);
  const fechaElegida = diaSeleccionado ? formatearFechaCorta(diaSeleccionado) : null;
  return html`<section class="ronda-jardin" aria-labelledby="titulo-ronda">
    <div class="ronda-jardin__cabecera"><div><p class="sobrelinea">TU JARDÍN, A SU RITMO</p><h2 id="titulo-ronda">${modoAgenda === 'hoy' ? 'La ronda de hoy' : fechaElegida ? `Cuidados · ${fechaElegida}` : 'Lo que viene'}</h2><p>${modoAgenda === 'hoy' ? pendientes.length ? `${pendientes.length} plantas esperan un poco de cuidado.` : 'No hay tareas urgentes. Disfruta el jardín.' : fechaElegida ? lista.length ? `${lista.length} ${lista.length === 1 ? 'planta' : 'plantas'} para ese día.` : 'Ese día no hay riegos previstos.' : 'Una pequeña previsión para los próximos siete días.'}</p></div><div class="conmutador-agenda" role="group" aria-label="Periodo de cuidados"><button type="button" data-modo-agenda="hoy" data-foco="agenda-hoy" aria-pressed="${String(modoAgenda === 'hoy')}">Hoy</button><button type="button" data-modo-agenda="semana" data-foco="agenda-semana" aria-pressed="${String(modoAgenda === 'semana')}">7 días</button></div></div>
    ${lista.length ? html`<ol class="ronda-lista">${lista.slice(0, 7).map((p, i) => filaCuidado(p, hoy, p.id === activa?.id, i))}</ol>` : html`<div class="ronda-vacia">${icono(modoAgenda === 'hoy' ? 'check' : 'calendario')}<span><strong>${modoAgenda === 'hoy' ? 'Todo en calma' : fechaElegida ? 'Día despejado' : 'Semana despejada'}</strong><small>${modoAgenda === 'hoy' ? 'Tus plantas están atendidas por hoy.' : fechaElegida ? 'No tienes que cuidar plantas este día.' : 'No hay riegos previstos para los próximos siete días.'}</small></span></div>`}
    ${modoAgenda === 'hoy' && pendientes.length > 1 ? html`<button type="button" class="ronda-jardin__todas" data-regar-todas>${icono('gota')} Regar toda la ronda <span>${pendientes.length} plantas</span></button>` : ''}
  </section>`;
}

function ficha(planta, hoy) {
  if (!planta) return html`<aside class="ficha-jardin ficha-jardin--vacia"><span class="ficha-jardin__etiqueta">OBSERVACIÓN BOTÁNICA</span><p>Elige una planta de la ronda para ver su ficha.</p></aside>`;
  const estado = estadoRiego(planta, hoy);
  const proxima = estado.dias <= 0 ? 'Hoy' : estado.dias === 1 ? 'Mañana' : `En ${estado.dias} días`;
  const diferenciaLuz = luzEscena - Number(planta.luz);
  const diasDesdeRiego = Math.max(0, diferenciaDias(planta.ultimoRiego, hoy));
  const hidratacion = Math.max(0, Math.min(100, Math.round(100 - (diasDesdeRiego / Math.max(1, Number(planta.frecuencia))) * 100)));
  const estadoAgua = hidratacion < 26 ? 'Necesita agua' : hidratacion < 56 ? 'Vigila la tierra' : 'Bien hidratada';
  const esMonstera = /monstera/i.test(`${planta.nombre} ${planta.especie ?? ''}`);
  const clasesEstado = `${hidratacion < 26 ? ' ficha-jardin--sedienta' : ''}${diferenciaLuz < -20 ? ' ficha-jardin--poca-luz' : ''}${diferenciaLuz > 20 ? ' ficha-jardin--mucho-sol' : ''}`;
  const lecturaLuz = Math.abs(diferenciaLuz) <= 20 ? 'Luz adecuada para sus necesidades.' : diferenciaLuz < 0 ? 'Este rincón necesita más luz.' : 'Busca una luz más indirecta.';
  const arte = esMonstera
    ? html`<img class="ficha-jardin__planta" src="assets/monstera-interactiva.png" data-planta-destino="${planta.id}" alt="" draggable="false" style="--angulo-planta:${anguloPlanta}deg;transform:perspective(700px) rotateY(${anguloPlanta}deg)" aria-hidden="true">`
    : html`<svg class="ficha-jardin__planta ficha-jardin__planta--vector" data-planta-destino="${planta.id}" viewBox="0 0 220 145" focusable="false" aria-hidden="true" style="--angulo-planta:${anguloPlanta}deg;transform:perspective(700px) rotateY(${anguloPlanta}deg)"><path class="planta__tallo" d="M108 112V33m0 53C81 79 72 65 73 47c21 4 32 17 35 39Zm0-21c19-4 30-17 30-36-20 4-31 16-30 36Zm0 17c24-8 39-4 49 9-16 13-34 11-49-9Zm-1 0C87 92 72 97 64 113c19 10 34 3 43-12Zm2-41c9-22 8-38-4-52-13 18-11 37 4 52Z"/><path class="planta__suelo" d="M79 111c16-7 35-7 58 0"/><path class="planta__maceta" d="M80 114h57l-7 26H87z"/><path class="planta__borde" d="M77 112h63"/></svg>`;
  return html`<aside class="ficha-jardin${plantaRegando === planta.id ? ' ficha-jardin--regando' : ''}${clasesEstado}" aria-live="polite" aria-label="Ficha de ${planta.nombre}">
    <div class="ficha-jardin__cabecera"><span class="ficha-jardin__etiqueta">OBSERVACIÓN BOTÁNICA</span><span class="ficha-jardin__numero">N.º ${String((almacen.obtener().plantas.findIndex((p) => p.id === planta.id) + 1)).padStart(2, '0')}</span></div>
    <div class="ficha-jardin__ilustracion" style="--luz-escena:${luzEscena}%;--sol-intensidad:${(0.25 + luzEscena / 135).toFixed(2)}"><div class="ficha-jardin__aureola" aria-hidden="true"></div>${arte}<button type="button" class="ficha-jardin__regadera" data-regadera="${planta.id}" data-foco="regadera-${planta.id}" aria-label="Arrastra la regadera sobre ${planta.nombre} o pulsa para regar"><span></span></button><div class="ficha-jardin__chorro" aria-hidden="true"><i></i><i></i><i></i></div><span class="ficha-jardin__riego-flash" aria-hidden="true">AGUA APLICADA</span></div>
    <p class="ficha-jardin__instruccion">Arrastra la regadera sobre las hojas <span>o pulsa «Regar ahora»</span></p>
    <div class="ficha-jardin__vitales"><div class="medidor-hidratacion" role="meter" aria-label="Hidratación estimada de la tierra" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${hidratacion}" style="--nivel-hidratacion:${hidratacion}%"><strong>${hidratacion}<small>%</small></strong></div><div class="ficha-jardin__vital-texto"><span>TIERRA · ${estadoAgua.toUpperCase()}</span><strong>${estadoAgua}</strong><small>Estimación según frecuencia y último riego</small></div><div class="ficha-jardin__giro" role="group" aria-label="Girar la planta"><button type="button" data-girar-planta="-15" data-foco="giro-izquierda-${planta.id}" aria-label="Girar la planta a la izquierda">↶</button><button type="button" data-girar-planta="15" data-foco="giro-derecha-${planta.id}" aria-label="Girar la planta a la derecha">↷</button></div></div>
    <p class="ficha-jardin__categoria">${planta.categoria} <span>·</span> ${planta.ubicacion === 'interior' ? 'INTERIOR' : planta.ubicacion === 'terraza' ? 'TERRAZA' : 'JARDÍN'}</p>
    <h3>${planta.nombre}</h3><p class="ficha-jardin__especie">${planta.especie || 'Especie sin identificar'}</p>
    <div class="ficha-jardin__lecturas"><div><span>PRÓXIMO RIEGO</span><strong>${proxima}</strong></div><div><span>FRECUENCIA</span><strong>${planta.frecuencia} <small>días</small></strong></div><div><span>LUZ IDEAL</span><strong>${etiquetaLuz(planta.luz)}</strong></div></div>
    <div class="ficha-jardin__luz"><label for="luz-escena-${planta.id}"><span>Simula la luz del rincón</span><output data-luz-valor>${etiquetaLuz(luzEscena)}</output></label><input id="luz-escena-${planta.id}" type="range" min="0" max="100" value="${luzEscena}" data-control-sol aria-valuetext="${etiquetaLuz(luzEscena)}" aria-describedby="luz-ayuda-${planta.id}"><div class="ficha-jardin__luz-extremos"><span>SEMISOMBRA</span><span>SOL DIRECTO</span></div><p id="luz-ayuda-${planta.id}" data-luz-consejo aria-live="polite">${lecturaLuz}</p></div>
      <div class="ficha-jardin__acciones"><a href="#/plantas/${planta.id}">Ver ficha completa <span aria-hidden="true">↗</span></a><a href="#/plantas/${planta.id}/editar">Editar datos</a><span class="ficha-jardin__estado">${insigniaRiego(planta, hoy)}</span><button type="button" class="ficha-jardin__regar" data-regar="${planta.id}" data-foco="regar-ficha-${planta.id}" ${planta.ultimoRiego === hoy ? html`aria-disabled="true"` : ''}>${icono(planta.ultimoRiego === hoy ? 'check' : 'gota')}<span>${planta.ultimoRiego === hoy ? 'Regada hoy' : 'Regar ahora'}</span></button></div>
  </aside>`;
}

function agendaSemana(plantas, hoy) {
  const semana = Array.from({ length: 7 }, (_, i) => {
    const iso = sumarDias(hoy, i);
    return { iso, nombre: i === 0 ? 'HOY' : formatearFechaCorta(iso).toUpperCase(), plantas: plantas.filter((p) => proximoRiego(p) === iso) };
  });
  return html`<section class="semana-jardin" aria-label="Agenda de riego de siete días">${semana.map((dia) => html`<button type="button" class="semana-jardin__dia${dia.iso === hoy ? ' semana-jardin__dia--hoy' : ''}${diaAgendaSeleccionado === dia.iso ? ' semana-jardin__dia--seleccionado' : ''}" data-dia-agenda="${dia.iso}" data-foco="dia-${dia.iso}" aria-pressed="${String(diaAgendaSeleccionado === dia.iso)}"><span>${dia.nombre}</span><strong>${String(dia.plantas.length).padStart(2, '0')}</strong><small>${dia.plantas.length ? dia.plantas.map((p) => p.nombre).join(' · ') : 'Sin cuidados'}</small><i aria-hidden="true" style="--ocupacion:${Math.min(100, dia.plantas.length * 22)}%"></i></button>`)}</section>`;
}

function contenido() {
  const hoy = hoyISO();
  const { plantas } = almacen.obtener();
  const fecha = formatearFechaLarga(hoy).replace(/^./, (c) => c.toUpperCase());
  const activa = plantas.find((p) => p.id === plantaActiva) || plantas.find((p) => estadoRiego(p, hoy).dias <= 0) || plantas[0] || null;
  if (activa && !plantaActiva) plantaActiva = activa.id;
  const portada = bienvenida(fecha, plantas.length);
  if (!plantas.length) return html`<div class="inicio-jardin">${portada}${estadoVacio({ titulo: 'Tu jardín empieza con una', texto: 'Añade la primera planta y empieza tu cuaderno vivo.', accion: html`<a class="boton boton--primario boton--cosecha" href="#/plantas/nueva">${icono('mas')}<span>Añadir primera planta</span></a>` })}</div>`;
  return html`<div class="inicio-jardin">
    ${portada}
    ${estadoColeccion(plantas, hoy)}
    <div class="paneles-jardin">${ronda(plantas, hoy, activa)}${ficha(activa, hoy)}</div>
    ${agendaSemana(plantas, hoy)}
  </div>`;
}

function repintar() { conservarFoco(raiz, () => pintar(raiz, contenido())); }

function regarConAnimacion(id) {
  const planta = almacen.plantaPorId(id);
  if (!planta || planta.ultimoRiego === hoyISO()) { regar(id); return; }
  plantaActiva = id;
  plantaRegando = id;
  repintar();
  regar(id);
  window.setTimeout(() => {
    if (plantaRegando !== id) return;
    plantaRegando = null;
    repintar();
  }, 1650);
}

function actualizarSimulacionSol(control) {
  luzEscena = Number(control.value);
  const fichaActual = control.closest('.ficha-jardin');
  const planta = almacen.plantaPorId(plantaActiva);
  if (!fichaActual || !planta) return;
  const escena = fichaActual.querySelector('.ficha-jardin__ilustracion');
  const lectura = fichaActual.querySelector('[data-luz-valor]');
  const consejo = fichaActual.querySelector('[data-luz-consejo]');
  const diferencia = luzEscena - Number(planta.luz);
  if (escena) {
    escena.style.setProperty('--luz-escena', `${luzEscena}%`);
    escena.style.setProperty('--sol-intensidad', (0.25 + luzEscena / 135).toFixed(2));
  }
  control.setAttribute('aria-valuetext', etiquetaLuz(luzEscena));
  if (lectura) lectura.textContent = etiquetaLuz(luzEscena);
  if (consejo) consejo.textContent = Math.abs(diferencia) <= 20
    ? 'La luz del rincón encaja con sus necesidades.'
    : diferencia < 0 ? 'Este rincón necesita más luz.' : 'Busca una luz más indirecta.';
  fichaActual.classList.toggle('ficha-jardin--poca-luz', diferencia < -20);
  fichaActual.classList.toggle('ficha-jardin--mucho-sol', diferencia > 20);
}

function instalarRiegoPorArrastre() {
  raiz.addEventListener('pointerdown', (e) => {
    const regadera = e.target.closest('[data-regadera]');
    if (!regadera || e.button !== 0) return;
    arrastreRegadera = { id: regadera.dataset.regadera, x: e.clientX, y: e.clientY, dx: 0, dy: 0, movida: false, elemento: regadera };
    regadera.setPointerCapture?.(e.pointerId);
  });
  raiz.addEventListener('pointermove', (e) => {
    if (!arrastreRegadera) return;
    const d = arrastreRegadera;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    if (Math.hypot(d.dx, d.dy) > 7) d.movida = true;
    if (!d.movida) return;
    e.preventDefault();
    d.elemento.classList.add('regadera--arrastrando');
    d.elemento.style.translate = `${d.dx}px ${d.dy}px`;
    const planta = raiz.querySelector('[data-planta-destino]');
    const rect = planta?.getBoundingClientRect();
    const sobrePlanta = rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    planta?.classList.toggle('planta--objetivo', Boolean(sobrePlanta));
    d.elemento.classList.toggle('regadera--sobre-planta', Boolean(sobrePlanta));
  });
  raiz.addEventListener('pointerup', (e) => {
    if (!arrastreRegadera) return;
    const d = arrastreRegadera;
    arrastreRegadera = null;
    if (!d.movida) return;
    const planta = raiz.querySelector('[data-planta-destino]');
    const rect = planta?.getBoundingClientRect();
    const soltoSobrePlanta = rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    planta?.classList.remove('planta--objetivo');
    d.elemento.classList.remove('regadera--sobre-planta');
    d.elemento.classList.remove('regadera--arrastrando');
    d.elemento.style.translate = '';
    omitirClickRegadera = true;
    window.setTimeout(() => { omitirClickRegadera = false; }, 0);
    if (soltoSobrePlanta) regarConAnimacion(d.id);
  });
  raiz.addEventListener('pointercancel', () => {
    if (!arrastreRegadera) return;
    arrastreRegadera.elemento.style.translate = '';
    arrastreRegadera.elemento.classList.remove('regadera--sobre-planta');
    arrastreRegadera.elemento.classList.remove('regadera--arrastrando');
    raiz.querySelector('[data-planta-destino]')?.classList.remove('planta--objetivo');
    arrastreRegadera = null;
  });
}

export const vistaHoy = {
  titulo: () => 'Hoy',
  montar(elemento) {
    raiz = elemento;
    instalarRiegoPorArrastre();
    raiz.addEventListener('input', (e) => {
      const control = e.target.closest('[data-control-sol]');
      if (control) actualizarSimulacionSol(control);
    });
    raiz.addEventListener('click', (e) => {
      const regadera = e.target.closest('[data-regadera]');
      if (regadera) {
        if (omitirClickRegadera) { omitirClickRegadera = false; return; }
        regarConAnimacion(regadera.dataset.regadera);
        return;
      }
      const modo = e.target.closest('[data-modo-agenda]');
      if (modo) { modoAgenda = modo.dataset.modoAgenda; if (modoAgenda === 'hoy') diaAgendaSeleccionado = null; repintar(); return; }
      const dia = e.target.closest('[data-dia-agenda]');
      if (dia) { diaAgendaSeleccionado = diaAgendaSeleccionado === dia.dataset.diaAgenda ? null : dia.dataset.diaAgenda; modoAgenda = 'semana'; repintar(); return; }
      const giro = e.target.closest('[data-girar-planta]');
      if (giro) { anguloPlanta = Math.max(-35, Math.min(35, anguloPlanta + Number(giro.dataset.girarPlanta))); repintar(); return; }
      const seleccion = e.target.closest('[data-planta-ficha]');
      if (seleccion) { plantaActiva = seleccion.dataset.plantaFicha; repintar(); return; }
      const boton = e.target.closest('[data-regar]');
      if (boton) { regarConAnimacion(boton.dataset.regar); return; }
      if (e.target.closest('[data-regar-todas]')) ejecutar('regarPendientes');
    });
    repintar();
  },
  actualizar() { conservarFoco(raiz, () => pintar(raiz, contenido())); },
};
