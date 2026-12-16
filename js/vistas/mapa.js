// Plano vivo del hogar: las estancias representan las ubicaciones de la colección.

import { html, pintar, conservarFoco } from '../nucleo/utilidades.js';
import { icono } from '../nucleo/iconos.js';
import * as almacen from '../nucleo/estado.js';
import { UBICACIONES, hoyISO, estadoRiego, necesitaRiego } from '../logica/datos.js';
import { avisar } from '../interfaz/dialogos.js';
import { ejecutar } from '../interfaz/acciones.js';
import { estadoVacio, insigniaRiego } from './comunes.js';

let raiz = null;

const AMBIENTES = [
  { ...UBICACIONES[0], titulo: 'Interior', escena: 'Salón, cocina o baño', clase: 'interior', texto: 'Un rincón protegido, con luz filtrada y temperatura estable.' },
  { ...UBICACIONES[1], titulo: 'Terraza y balcón', escena: 'Aire libre protegido', clase: 'terraza', texto: 'Aprovecha la luz natural y resguarda las hojas del viento.' },
  { ...UBICACIONES[2], titulo: 'Jardín', escena: 'Bajo el cielo abierto', clase: 'jardin', texto: 'Plantas al exterior, expuestas a los cambios del tiempo.' },
];

function marcadores(plantas, ubicacion, posiciones) {
  const ejemplares = plantas.filter((p) => p.ubicacion === ubicacion);
  return html`${ejemplares.slice(0, posiciones.length).map((p, i) => html`<g class="mapa-marcador" transform="translate(${posiciones[i][0]} ${posiciones[i][1]})"><title>${p.nombre}</title><path class="mapa-marcador__maceta" d="M0 16h24l-3 15H3z"/><path class="mapa-marcador__tallo" d="M12 17V4m0 8C5 10 4 6 5 3c5 1 7 4 7 9m0-4c5-5 8-5 11-4-1 5-5 7-11 7"/><path class="mapa-marcador__tierra" d="M2 16c5-3 15-3 21 0"/></g>`)}${ejemplares.length > posiciones.length ? html`<text class="mapa-marcador__mas" x="${posiciones.at(-1)[0] + 30}" y="${posiciones.at(-1)[1] + 23}">+${ejemplares.length - posiciones.length}</text>` : ''}`;
}

function ilustracionCasa(plantas) {
  const total = plantas.length;
  return html`<div class="mapa-hogar__ilustracion">
    <svg viewBox="0 0 1100 300" role="img" aria-label="Ilustración de una casa con interior, terraza y jardín">
      <defs>
        <linearGradient id="mapa-cielo" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#E9C45E" stop-opacity=".36"/><stop offset="1" stop-color="#E9C45E" stop-opacity="0"/></linearGradient>
        <linearGradient id="mapa-pared" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#F1E8D0" stop-opacity=".12"/><stop offset="1" stop-color="#76563B" stop-opacity=".24"/></linearGradient>
      </defs>
      <circle class="mapa-cielo-sol" cx="900" cy="68" r="37"/><circle class="mapa-cielo-halo" cx="900" cy="68" r="66"/>
      <path class="mapa-casa-techo" d="m63 111 256-95 259 95"/><path class="mapa-casa-pared" d="M112 98v158h406V98L319 24z"/>
      <path class="mapa-casa-interior" d="M147 117h158v111H147z"/><path class="mapa-casa-ventana" d="M166 135h120v66H166z"/><path class="mapa-casa-montante" d="M226 135v66m-60-33h120"/>
      <path class="mapa-casa-puerta" d="M340 130h91v126h-91z"/><circle class="mapa-casa-pomo" cx="414" cy="195" r="4"/>
      <path class="mapa-casa-suelo" d="M90 257h470"/><path class="mapa-terraza" d="M518 228h188v29H518z"/><path class="mapa-terraza-linea" d="M541 229v27m43-27v27m43-27v27m43-27v27"/>
      <path class="mapa-jardin-suelo" d="M705 256h319"/><path class="mapa-arbol-tronco" d="M936 219v-63m0 29-20-19m20 32 22-24"/><circle class="mapa-arbol-copa" cx="936" cy="137" r="41"/><circle class="mapa-arbol-copa mapa-arbol-copa--pequena" cx="908" cy="151" r="27"/><circle class="mapa-arbol-copa mapa-arbol-copa--pequena" cx="963" cy="152" r="29"/>
      ${marcadores(plantas, 'interior', [[170, 192], [226, 192], [280, 192], [332, 192]])}${marcadores(plantas, 'terraza', [[538, 194], [590, 194], [642, 194]])}${marcadores(plantas, 'jardin', [[744, 195], [794, 195], [844, 195], [886, 195]])}
      <path class="mapa-casa-sombra" d="M62 258h966"/>
      <text x="162" y="282">INTERIOR</text><text x="548" y="282">TERRAZA</text><text x="830" y="282">JARDÍN</text>
    </svg>
    <div class="mapa-hogar__nota"><span>${icono('sol')} ${total} ${total === 1 ? 'ejemplar' : 'ejemplares'} en el mapa</span><small>Distribución según la ubicación de cada planta</small></div>
  </div>`;
}

function tarjetaMapa(planta, hoy) {
  const estado = estadoRiego(planta, hoy);
  const pendientes = necesitaRiego(planta, hoy);
  return html`<article class="mapa-planta${pendientes ? ' mapa-planta--pendiente' : ''}" draggable="true" data-planta-mapa="${planta.id}" aria-label="${planta.nombre}. Arrastra para cambiar su ubicación.">
    <span class="mapa-planta__arte" aria-hidden="true">${icono('hoja')}</span>
    <div class="mapa-planta__datos"><a href="#/plantas/${planta.id}" class="mapa-planta__nombre">${planta.nombre}</a><span>${planta.especie || planta.categoria}</span></div>
    <span class="mapa-planta__ritmo${pendientes ? ' mapa-planta__ritmo--pendiente' : ''}"><i></i>${pendientes ? estado.dias < 0 ? 'Atrasada' : 'Hoy' : 'Al día'}</span>
    <label class="mapa-planta__mover"><span class="solo-lector">Cambiar ubicación de ${planta.nombre}</span><select data-mover-planta="${planta.id}" data-foco="mover-${planta.id}" aria-label="Mover ${planta.nombre} a otra zona">${AMBIENTES.map((zona) => html`<option value="${zona.valor}" ${zona.valor === planta.ubicacion ? html`selected` : ''}>${zona.titulo}</option>`)}</select>${icono('flechaAbajo')}</label>
  </article>`;
}

function zona(ambiente, plantas, hoy) {
  const lista = plantas.filter((p) => p.ubicacion === ambiente.valor);
  const pendientes = lista.filter((p) => necesitaRiego(p, hoy)).length;
  const tituloId = `mapa-zona-${ambiente.clase}`;
  return html`<section class="mapa-zona mapa-zona--${ambiente.clase}" data-zona-drop="${ambiente.valor}" aria-labelledby="${tituloId}" aria-describedby="desc-${ambiente.clase}">
    <header class="mapa-zona__cabecera"><span class="mapa-zona__icono">${icono(ambiente.icono)}</span><div><p>${ambiente.escena}</p><h2 id="${tituloId}">${ambiente.titulo}</h2></div><span class="mapa-zona__cuenta">${String(lista.length).padStart(2, '0')} <small>${lista.length === 1 ? 'planta' : 'plantas'}</small></span></header>
    <p class="mapa-zona__descripcion" id="desc-${ambiente.clase}">${ambiente.texto} Puedes soltar aquí una planta para moverla.</p>
    <div class="mapa-zona__estado">${icono(pendientes ? 'reloj' : 'check')} ${pendientes ? `${pendientes} ${pendientes === 1 ? 'cuidado' : 'cuidados'} pendientes` : 'Ritmo en calma'}</div>
    <div class="mapa-zona__plantas" data-lista-zona="${ambiente.valor}">${lista.length ? lista.map((p) => tarjetaMapa(p, hoy)) : html`<div class="mapa-zona__vacia"><span>${icono('hoja')}</span><p>Esta zona está en calma.</p><small>Arrastra aquí una planta o cámbiala con su selector.</small></div>`}</div>
    <span class="mapa-zona__soltar" aria-hidden="true">${icono('mas')} Suelta para trasladar</span>
  </section>`;
}

function contenido() {
  const { plantas } = almacen.obtener();
  const hoy = hoyISO();
  if (!plantas.length) return html`<div class="vista-mapa">${estadoVacio({ icono: 'casa', titulo: 'Tu mapa espera sus primeras plantas', texto: 'Añade una planta a tu colección y aparecerá aquí, en su rincón de casa.', accion: html`<a class="boton boton--primario" href="#/plantas/nueva">${icono('mas')} Añadir planta</a>` })}</div>`;
  const pendientes = plantas.filter((p) => necesitaRiego(p, hoy)).length;
  return html`<div class="vista-mapa">
    <header class="mapa-portada"><div class="mapa-portada__texto"><p class="mapa-portada__sobrelinea">CLOROFILA · PLANO BOTÁNICO</p><h1 data-titulo-vista tabindex="-1">Cada planta,<br><em>su rincón.</em></h1><p>Un mapa vivo de tu hogar. Mueve las plantas entre espacios y descubre cómo está repartido tu jardín.</p><div class="mapa-portada__acciones"><span class="mapa-portada__resumen"><strong>${plantas.length}</strong> ${plantas.length === 1 ? 'planta' : 'plantas'} <i></i> <strong>${pendientes}</strong> ${pendientes === 1 ? 'pendiente' : 'pendientes'}</span><a href="#/plantas" class="mapa-portada__enlace">Ver colección ${icono('flechaDerecha')}</a></div></div><div class="mapa-portada__hoja" aria-hidden="true">${icono('hoja')}</div></header>
    ${ilustracionCasa(plantas)}
    <div class="mapa-instruccion"><span>${icono('mano')} Interacción</span><p>Arrastra una planta a otra zona o usa su selector para cambiarla de sitio. Pulsa su nombre para abrir la ficha.</p></div>
    <div class="mapa-zonas">${AMBIENTES.map((ambiente) => zona(ambiente, plantas, hoy))}</div>
  </div>`;
}

function moverPlanta(id, ubicacion) {
  const planta = almacen.plantaPorId(id);
  const destino = AMBIENTES.find((x) => x.valor === ubicacion);
  if (!planta || !destino || planta.ubicacion === ubicacion) return;
  almacen.cambiar(`Mover «${planta.nombre}» a ${destino.titulo.toLowerCase()}`, (estado) => {
    estado.plantas.find((p) => p.id === id).ubicacion = ubicacion;
  }, { reversible: true });
  avisar({ tipo: 'exito', mensaje: `«${planta.nombre}» ahora está en ${destino.titulo.toLowerCase()}.`, accion: { etiqueta: 'Deshacer', alPulsar: () => ejecutar('deshacer') } });
}

export const vistaMapa = {
  titulo: () => 'Mapa del hogar',
  montar(elemento) {
    raiz = elemento;
    pintar(raiz, contenido());
    raiz.addEventListener('change', (e) => {
      const selector = e.target.closest('[data-mover-planta]');
      if (selector) moverPlanta(selector.dataset.moverPlanta, selector.value);
    });
    raiz.addEventListener('dragstart', (e) => {
      const tarjeta = e.target.closest('[data-planta-mapa]');
      if (!tarjeta || !e.dataTransfer) return;
      e.dataTransfer.setData('text/plain', tarjeta.dataset.plantaMapa);
      e.dataTransfer.effectAllowed = 'move';
      tarjeta.classList.add('mapa-planta--arrastrando');
    });
    raiz.addEventListener('dragend', (e) => {
      e.target.closest('[data-planta-mapa]')?.classList.remove('mapa-planta--arrastrando');
      raiz.querySelectorAll('.mapa-zona--soltar').forEach((el) => el.classList.remove('mapa-zona--soltar'));
    });
    raiz.addEventListener('dragover', (e) => {
      const destino = e.target.closest('[data-zona-drop]');
      if (!destino) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      destino.classList.add('mapa-zona--soltar');
    });
    raiz.addEventListener('dragleave', (e) => {
      const destino = e.target.closest('[data-zona-drop]');
      if (destino && !destino.contains(e.relatedTarget)) destino.classList.remove('mapa-zona--soltar');
    });
    raiz.addEventListener('drop', (e) => {
      const destino = e.target.closest('[data-zona-drop]');
      if (!destino || !e.dataTransfer) return;
      e.preventDefault();
      destino.classList.remove('mapa-zona--soltar');
      moverPlanta(e.dataTransfer.getData('text/plain'), destino.dataset.zonaDrop);
    });
  },
  actualizar() { conservarFoco(raiz, () => pintar(raiz, contenido())); },
};
