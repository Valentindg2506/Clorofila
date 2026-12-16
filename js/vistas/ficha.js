// Ficha botánica de consulta. La edición permanece en el formulario independiente.

import { html, pintar, conservarFoco } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { CUIDADOS, TIPOS_REGISTRO, estadoRiego, hoyISO, etiquetaLuz, formatearFecha, formatearFechaCorta, proximoRiego, diferenciaDias } from '../logica/datos.js';
import { regar } from '../interfaz/acciones.js';
import { estadoVacio, insigniaRiego, ubicacion } from './comunes.js';

let raiz = null;
let plantaId = null;
let luzAmbiente = 58;
let giroPlanta = 0;
let zonaObservada = null;
let animarRiego = false;

function escenaPlanta(planta, hoy) {
  const zonas = [
    { id: 'hoja-superior', titulo: 'Brote nuevo', detalle: 'Revisa que las hojas jóvenes conserven un color uniforme y no tengan bordes secos.' },
    { id: 'hoja-izquierda', titulo: 'Hoja lateral', detalle: 'Mira el envés en busca de polvo o pequeñas manchas. Puedes limpiar el polvo con un paño húmedo.' },
    { id: 'hoja-derecha', titulo: 'Hoja lateral', detalle: 'Comprueba que esta zona reciba la luz indirecta que tienes registrada como ideal.' },
    { id: 'hoja-baja', titulo: 'Crecimiento bajo', detalle: 'Retira solo las hojas que estén secas; las hojas verdes siguen alimentando la planta.' },
  ];
  const zona = zonas.find((x) => x.id === zonaObservada);
  const diferencia = luzAmbiente - Number(planta.luz);
  const consejoLuz = Math.abs(diferencia) <= 18
    ? 'La luz simulada se acerca a la que tienes registrada como ideal.'
    : diferencia < 0 ? 'Este rincón parece más oscuro que la preferencia registrada.' : 'Este rincón recibe más luz que la preferencia registrada.';
  const luzSimulada = luzAmbiente < 34 ? 'Semisombra' : luzAmbiente < 68 ? 'Luz indirecta' : 'Sol directo';

  return html`<section class="ficha-detalle__escena${animarRiego ? ' ficha-detalle__escena--regando' : ''}" aria-labelledby="titulo-escena">
    <div class="ficha-detalle__escena-cabecera"><span class="ficha-detalle__sobrelinea">OBSERVATORIO DE CASA</span><span class="ficha-detalle__escena-indicador"><i></i> SIMULACIÓN INTERACTIVA</span></div>
    <h2 id="titulo-escena" class="solo-lector">Explora ${planta.nombre}</h2>
    <div class="ficha-detalle__escenario" style="--luz-escena:${luzAmbiente}%;--luz-opacidad:${(luzAmbiente / 100).toFixed(2)};--giro-planta:${giroPlanta}deg">
      <div class="ficha-detalle__sol" aria-hidden="true"></div><div class="ficha-detalle__resplandor" aria-hidden="true"></div>
      <svg class="ficha-detalle__ilustracion" viewBox="0 0 460 340" role="group" aria-label="Ilustración interactiva de ${planta.nombre}">
        <defs>
          <linearGradient id="hoja-gradiente" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#A9C77B"/><stop offset=".48" stop-color="#628C4E"/><stop offset="1" stop-color="#284C35"/></linearGradient>
          <linearGradient id="maceta-gradiente" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#B8784C"/><stop offset="1" stop-color="#70452F"/></linearGradient>
        </defs>
        <ellipse class="ficha-detalle__sombra-maceta" cx="230" cy="298" rx="91" ry="15"/>
        <path class="ficha-detalle__tallo" d="M229 266c-2-58 5-110 0-189m0 153c-40-26-74-51-91-102m91 124c34-43 54-82 61-135m-61 88c-24-36-30-63-25-94m25 107c23-25 34-48 38-79"/>
        ${zonas.map((z, i) => html`<g class="ficha-detalle__hoja${zonaObservada === z.id ? ' ficha-detalle__hoja--activa' : ''}" data-hoja="${z.id}" data-foco="observar-${z.id}" role="button" tabindex="0" aria-label="Observar ${z.titulo.toLowerCase()} ${i + 1}" aria-pressed="${String(zonaObservada === z.id)}">
          <path class="ficha-detalle__hoja-forma" d="${i === 0 ? 'M225 116C181 102 172 64 193 28c35 16 49 48 32 88Z' : i === 1 ? 'M191 175C145 177 117 151 112 112c42-5 72 15 79 63Z' : i === 2 ? 'M236 164c8-45 38-68 80-62-1 42-29 67-80 62Z' : 'M224 220c-41 4-68-17-75-53 40-7 68 12 75 53Z'}"/>
          <path class="ficha-detalle__nervio" d="${i === 0 ? 'M226 112c-12-30-22-53-31-75' : i === 1 ? 'M188 172c-24-27-43-42-66-55' : i === 2 ? 'M240 160c28-28 48-42 71-52' : 'M221 215c-23-20-42-31-62-40'}"/>
        </g>`)}
        <path class="ficha-detalle__maceta" d="M162 259h136l-13 65h-110z"/><ellipse class="ficha-detalle__borde-maceta" cx="230" cy="260" rx="69" ry="12"/><ellipse class="ficha-detalle__tierra-maceta" cx="230" cy="260" rx="59" ry="7"/>
        <g class="ficha-detalle__gotas" aria-hidden="true"><path d="M335 187c-8 12-9 17-3 21 6 3 12-2 10-8-1-4-4-8-7-13Z"/><path d="M353 205c-5 8-7 12-3 15 5 2 9-1 8-6-1-3-3-6-5-9Z"/></g>
      </svg>
      <span class="ficha-detalle__escena-etiqueta">${zona ? zona.titulo : 'Toca una hoja para observarla'}</span>
    </div>
    <div class="ficha-detalle__inspector" aria-live="polite"><span class="ficha-detalle__inspector-icono">${icono(zona ? 'buscar' : 'hoja')}</span><div><strong>${zona ? zona.titulo : 'Inspección de hojas'}</strong><p>${zona ? zona.detalle : 'Selecciona una hoja de la ilustración para ver qué revisar en tu planta.'}</p></div></div>
    <div class="ficha-detalle__controles">
      <div class="ficha-detalle__control-luz"><label for="luz-ficha-${planta.id}"><span>${icono('sol')} Simular luz del rincón</span><output for="luz-ficha-${planta.id}" data-valor-luz aria-live="polite">${luzSimulada} · ${luzAmbiente}%</output></label><input id="luz-ficha-${planta.id}" type="range" min="0" max="100" value="${luzAmbiente}" data-simular-luz aria-describedby="ayuda-luz-ficha-${planta.id}"><small id="ayuda-luz-ficha-${planta.id}" data-consejo-luz aria-live="polite">${consejoLuz}</small></div>
      <div class="ficha-detalle__control-acciones"><button type="button" class="boton boton--secundario" data-girar-planta data-foco="girar-maceta">${icono('rotar')}<span>Girar maceta</span></button><button type="button" class="boton boton--primario" data-regar="${planta.id}" data-foco="escena-regar-${planta.id}" ${planta.ultimoRiego === hoy ? html`aria-disabled="true"` : ''}>${icono(planta.ultimoRiego === hoy ? 'check' : 'gota')}<span>${planta.ultimoRiego === hoy ? 'Regada hoy' : animarRiego ? 'Agua aplicada' : 'Regar planta'}</span></button></div>
    </div>
  </section>`;
}

function actividadReciente(registros, planta) {
  const lista = registros.filter((r) => r.plantaId === planta.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 6);
  return lista.length ? html`<ol class="ficha-detalle__timeline">${lista.map((r) => {
    const tipo = TIPOS_REGISTRO[r.tipo] ?? TIPOS_REGISTRO.riego;
    return html`<li class="ficha-detalle__evento--${r.tipo}"><span class="ficha-detalle__timeline-icono">${icono(tipo.icono)}</span><div><strong>${tipo.etiqueta}</strong><time datetime="${r.fecha}">${formatearFechaCorta(r.fecha)}</time></div></li>`;
  })}</ol>` : html`<p class="ficha-detalle__sin-actividad">Aún no hay cuidados en el diario. El primer riego quedará registrado aquí.</p>`;
}

function contenido() {
  const { plantas, diario } = almacen.obtener();
  const p = almacen.plantaPorId(plantaId);
  if (!p) return html`<div class="ficha-detalle">${estadoVacio({ icono: 'buscar', titulo: 'No encontramos esa planta', texto: 'Puede que se haya eliminado de la colección.', accion: html`<a class="boton boton--secundario" href="#/plantas">Volver a Mis plantas</a>` })}</div>`;

  const hoy = hoyISO();
  const riego = estadoRiego(p, hoy);
  const proxima = proximoRiego(p);
  const diasDesde = Math.max(0, diferenciaDias(p.ultimoRiego, hoy));
  const hidratacion = Math.max(0, Math.min(100, Math.round(100 - (diasDesde / Math.max(1, p.frecuencia)) * 100)));
  const u = ubicacion(p.ubicacion);
  const cuidados = CUIDADOS.filter((c) => p.cuidados?.includes(c.valor));
  const esMonstera = /monstera/i.test(`${p.nombre} ${p.especie ?? ''}`);
  const numero = String(plantas.findIndex((x) => x.id === p.id) + 1).padStart(2, '0');

  return html`<div class="ficha-detalle">
    <nav class="ficha-detalle__migas" aria-label="Ruta de navegación"><a href="#/plantas">Mis plantas</a><span aria-hidden="true">/</span><span aria-current="page">${p.nombre}</span></nav>
    <header class="ficha-detalle__portada${esMonstera ? ' ficha-detalle__portada--monstera' : ''}">
      <div class="ficha-detalle__portada-foto" aria-hidden="true"></div><div class="ficha-detalle__portada-velo" aria-hidden="true"></div>
      <div class="ficha-detalle__portada-texto"><p class="ficha-detalle__sobrelinea">HERBARIO DOMÉSTICO <span>·</span> EJEMPLAR ${numero}</p><p class="ficha-detalle__categoria">${p.categoria} <span>·</span> ${u.etiqueta}</p><h1 data-titulo-vista tabindex="-1">${p.nombre}</h1><p class="ficha-detalle__especie">${p.especie || 'Especie sin identificar'}</p><div class="ficha-detalle__estado">${insigniaRiego(p, hoy)}<span>${riego.dias <= 0 ? 'Necesita atención hoy' : `Próximo riego ${formatearFechaCorta(proxima)}`}</span></div></div>
      ${esMonstera ? html`<img class="ficha-detalle__planta" src="assets/monstera-interactiva.png" alt="" aria-hidden="true">` : html`<div class="ficha-detalle__sello-planta" aria-hidden="true">${icono('hoja')}</div>`}
      <div class="ficha-detalle__acciones"><a class="boton boton--secundario" href="#/plantas/${p.id}/editar">${icono('editar')}<span>Editar datos</span></a><button type="button" class="boton boton--primario" data-regar="${p.id}" data-foco="ficha-regar-${p.id}" ${p.ultimoRiego === hoy ? html`aria-disabled="true"` : ''}>${icono(p.ultimoRiego === hoy ? 'check' : 'gota')}<span>${p.ultimoRiego === hoy ? 'Regada hoy' : 'Registrar riego'}</span></button></div>
    </header>

    ${escenaPlanta(p, hoy)}

    <div class="ficha-detalle__contenido">
      <section class="ficha-detalle__bloque ficha-detalle__cuidados" aria-labelledby="titulo-cuidados-ficha">
        <div class="ficha-detalle__bloque-cabecera"><div><p class="ficha-detalle__sobrelinea">GUÍA DE CUIDADO</p><h2 id="titulo-cuidados-ficha">Lo que necesita</h2></div><span class="ficha-detalle__badge">${icono('hoja')} Perfil de cuidado</span></div>
        <div class="ficha-detalle__cuidados-grid">
          <article class="ficha-detalle__dato ficha-detalle__dato--agua"><span class="ficha-detalle__dato-icono">${icono('gota')}</span><span class="ficha-detalle__dato-label">RIEGO</span><strong>Cada ${p.frecuencia} días</strong><small>Último riego: ${formatearFecha(p.ultimoRiego)}</small><div class="ficha-detalle__progreso" role="meter" aria-label="Hidratación estimada" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${hidratacion}"><span style="width:${hidratacion}%"></span></div><small>${hidratacion}% de hidratación estimada</small></article>
          <article class="ficha-detalle__dato ficha-detalle__dato--luz"><span class="ficha-detalle__dato-icono">${icono('sol')}</span><span class="ficha-detalle__dato-label">LUZ IDEAL</span><strong>${etiquetaLuz(p.luz)}</strong><small>Intensidad registrada: ${p.luz} %</small><div class="ficha-detalle__escala-luz" aria-hidden="true"><i style="width:${p.luz}%"></i></div><small>De sombra a sol directo</small></article>
          <article class="ficha-detalle__dato"><span class="ficha-detalle__dato-icono">${icono(u.icono)}</span><span class="ficha-detalle__dato-label">UBICACIÓN</span><strong>${u.etiqueta}</strong><small>${u.ayuda}</small></article>
          <article class="ficha-detalle__dato"><span class="ficha-detalle__dato-icono">${icono('calendario')}</span><span class="ficha-detalle__dato-label">EN TU COLECCIÓN</span><strong>${p.adquisicion ? formatearFecha(p.adquisicion) : 'Sin fecha'}</strong><small>${p.adquisicion ? 'Día en que llegó a casa' : 'Aún no has indicado cuándo llegó'}</small></article>
        </div>
      </section>

      <aside class="ficha-detalle__columna">
        <section class="ficha-detalle__bloque" aria-labelledby="titulo-cuidados-extra"><div class="ficha-detalle__bloque-cabecera"><div><p class="ficha-detalle__sobrelinea">RUTINA</p><h2 id="titulo-cuidados-extra">Cuidados extra</h2></div></div>${cuidados.length ? html`<ul class="ficha-detalle__chips">${cuidados.map((c) => html`<li>${icono(c.icono)}<span>${c.etiqueta}</span></li>`)}</ul>` : html`<p class="ficha-detalle__vacio">No has añadido otros cuidados.</p>`}</section>
        <section class="ficha-detalle__bloque ficha-detalle__notas" aria-labelledby="titulo-notas"><div class="ficha-detalle__bloque-cabecera"><div><p class="ficha-detalle__sobrelinea">OBSERVACIONES</p><h2 id="titulo-notas">Notas de esta planta</h2></div></div><p>${p.notas || 'Todavía no hay notas. Puedes añadir consejos de cuidado, cambios o recordatorios desde «Editar datos».'}</p></section>
      </aside>

      <section class="ficha-detalle__bloque ficha-detalle__historial" aria-labelledby="titulo-historial"><div class="ficha-detalle__bloque-cabecera"><div><p class="ficha-detalle__sobrelinea">MEMORIA DEL JARDÍN</p><h2 id="titulo-historial">Actividad reciente</h2><p>Los últimos cuidados registrados para ${p.nombre}.</p></div><a href="#/diario">Ver diario completo <span aria-hidden="true">↗</span></a></div>${actividadReciente(diario, p)}</section>
    </div>
  </div>`;
}

export const vistaFicha = {
  titulo: (params) => almacen.plantaPorId(params.id)?.nombre ?? 'Ficha de planta',
  montar(elemento, params) {
    raiz = elemento;
    plantaId = params.id;
    luzAmbiente = 58;
    giroPlanta = 0;
    zonaObservada = null;
    animarRiego = false;
    raiz.addEventListener('click', (e) => {
      const hoja = e.target.closest('[data-hoja]');
      if (hoja) {
        zonaObservada = hoja.dataset.hoja;
        conservarFoco(raiz, () => pintar(raiz, contenido()));
        return;
      }
      const giro = e.target.closest('[data-girar-planta]');
      if (giro) {
        giroPlanta = (giroPlanta + 90) % 360;
        raiz.querySelector('.ficha-detalle__ilustracion')?.style.setProperty('--giro-planta', `${giroPlanta}deg`);
        return;
      }
      const boton = e.target.closest('[data-regar]');
      if (boton) {
        const planta = almacen.plantaPorId(boton.dataset.regar);
        animarRiego = Boolean(planta && planta.ultimoRiego !== hoyISO());
        regar(boton.dataset.regar);
        if (animarRiego) {
          const raizRiego = raiz;
          window.setTimeout(() => { animarRiego = false; if (raiz === raizRiego && raizRiego?.isConnected) conservarFoco(raizRiego, () => pintar(raizRiego, contenido())); }, 1100);
        }
      }
    });
    raiz.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hoja]')) {
        e.preventDefault();
        e.target.click();
      }
    });
    raiz.addEventListener('input', (e) => {
      if (!e.target.matches('[data-simular-luz]')) return;
      luzAmbiente = Number(e.target.value);
      const escenario = raiz.querySelector('.ficha-detalle__escenario');
      escenario?.style.setProperty('--luz-escena', `${luzAmbiente}%`);
      escenario?.style.setProperty('--luz-opacidad', (luzAmbiente / 100).toFixed(2));
      const etiqueta = luzAmbiente < 34 ? 'Semisombra' : luzAmbiente < 68 ? 'Luz indirecta' : 'Sol directo';
      const valor = raiz.querySelector('[data-valor-luz]');
      if (valor) valor.textContent = `${etiqueta} · ${luzAmbiente}%`;
      const planta = almacen.plantaPorId(plantaId);
      const diferencia = luzAmbiente - Number(planta?.luz ?? 50);
      const consejo = raiz.querySelector('[data-consejo-luz]');
      if (consejo) consejo.textContent = Math.abs(diferencia) <= 18
        ? 'La luz simulada se acerca a la que tienes registrada como ideal.'
        : diferencia < 0 ? 'Este rincón parece más oscuro que la preferencia registrada.' : 'Este rincón recibe más luz que la preferencia registrada.';
    });
    pintar(raiz, contenido());
  },
  actualizar() { conservarFoco(raiz, () => pintar(raiz, contenido())); },
};
