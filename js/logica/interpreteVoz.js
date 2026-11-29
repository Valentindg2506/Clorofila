// Intérprete de órdenes de voz: convierte el texto transcrito en una intención.
// No sabe nada del micrófono ni de la pantalla (separación interfaz / lógica),
// así que se prueba con frases escritas.
//
// Resultado: { intencion, texto, confianza, plantaId?, nombrePlanta?, candidatos?, destino?, tema?, busqueda? }
// La confianza final = confianza del reconocedor × calidad de la coincidencia con la planta.

import { normalizar } from './datos.js';

export const UMBRAL_CONFIANZA = 0.8;

export const INTENCIONES = Object.freeze({
  REGAR: 'REGAR',
  REGAR_TODAS: 'REGAR_TODAS',
  ABONAR: 'ABONAR',
  EDITAR: 'EDITAR',
  ELIMINAR: 'ELIMINAR',
  NUEVA: 'NUEVA',
  BUSCAR: 'BUSCAR',
  CONSULTAR_HOY: 'CONSULTAR_HOY',
  DESHACER: 'DESHACER',
  GUARDAR: 'GUARDAR',
  IR: 'IR',
  TEMA: 'TEMA',
  AYUDA: 'AYUDA',
  CONFIRMAR: 'CONFIRMAR',
  NEGAR: 'NEGAR',
  DESCONOCIDA: 'DESCONOCIDA',
});

const I = INTENCIONES;

// Las que actúan sobre una planta concreta.
export const REQUIEREN_PLANTA = new Set([I.REGAR, I.ABONAR, I.EDITAR, I.ELIMINAR]);

// Las irreversibles: se confirman siempre en pantalla, aunque la confianza sea alta.
export const SENSIBLES = new Set([I.ELIMINAR]);

export const EJEMPLOS = Object.freeze([
  ['«Riega la monstera»', 'Anota el riego de esa planta'],
  ['«He regado el helecho»', 'Lo mismo, dicho de otra forma'],
  ['«Riega todas»', 'Riega todas las que tocan hoy'],
  ['«¿Qué toca regar hoy?»', 'Te dice cuáles son y abre Hoy'],
  ['«Abona la orquídea»', 'Anota el abonado en el diario'],
  ['«Busca albahaca»', 'Filtra Mis plantas por ese texto'],
  ['«Edita el limonero»', 'Abre su formulario'],
  ['«Nueva planta»', 'Abre el formulario de alta'],
  ['«Guarda»', 'Guarda el formulario abierto'],
  ['«Elimina el aloe»', 'Pide confirmación en pantalla antes de borrar'],
  ['«Deshaz»', 'Deshace la última acción reversible'],
  ['«Ve al diario» · «Abre el informe»', 'Cambia de sección'],
  ['«Tema oscuro» · «Modo alto contraste»', 'Cambia el tema'],
  ['«Sí» / «No»', 'Responde cuando se pide confirmación'],
  ['«Ayuda»', 'Muestra esta lista'],
]);

const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'lo', 'mi', 'mis', 'a', 'al', 'en', 'y', 'un', 'una', 'que', 'por', 'favor', 'porfa', 'ya', 'he', 'me', 'se', 'le', 'planta', 'plantas', 'con', 'para']);

const DESTINOS = [
  [/ mis plantas | coleccion /, '#/plantas', 'Mis plantas'],
  [/ diario | historial /, '#/diario', 'el diario'],
  [/ informe | usabilidad | metricas /, '#/informe', 'el informe'],
  [/ guia de estilos | estilos /, '#/estilos', 'la guía de estilos'],
  [/ hoy | inicio | portada /, '#/hoy', 'Hoy'],
];

const TEMAS = [
  [/ alto contraste /, 'altoContraste', 'alto contraste'],
  [/ oscuro | noche /, 'oscuro', 'oscuro'],
  [/ claro | dia /, 'claro', 'claro'],
];

const VERBOS_PLANTA = [
  [I.ELIMINAR, / (elimina|eliminar|eliminala|borra|borrar|borrala|quita|quitar) /],
  [I.ABONAR, / (abona|abonar|abonala|abonado|abonada|abone|abono) /],
  [I.REGAR, / (riega|riegala|regar|regado|regada|regue|riego|regadas?|agua) /],
  [I.EDITAR, / (edita|editar|editala|modifica|modificar|cambia|cambiar|abre|abrir|abreme) /],
];

export const palabras = (texto) => normalizar(texto).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const significativas = (texto) => palabras(texto).filter((p) => p.length > 2 && !VACIAS.has(p));

export function distancia(a, b) {
  const fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = fila[0];
    fila[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const arriba = fila[j];
      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = arriba;
    }
  }
  return fila[b.length];
}

// Parecido entre una palabra de la planta y una de la frase: tolera errores de transcripción.
function parecido(palabraPlanta, palabrasFrase) {
  let mejor = 0;
  for (const p of palabrasFrase) {
    if (p === palabraPlanta) return 1;
    const d = distancia(p, palabraPlanta);
    if (d === 1 && palabraPlanta.length >= 5) mejor = Math.max(mejor, 0.85);
    else if (d === 2 && palabraPlanta.length >= 7) mejor = Math.max(mejor, 0.7);
  }
  return mejor;
}

function puntuar(claves, frase) {
  if (!claves.length) return 0;
  const sims = claves.map((c) => parecido(c, frase));
  const max = Math.max(...sims);
  const proporcion = sims.filter((s) => s > 0).length / claves.length;
  return max * (0.85 + 0.15 * proporcion);
}

// Busca la planta nombrada. Devuelve la mejor, o los candidatos si hay empate.
export function buscarPlanta(texto, plantas) {
  const frase = significativas(texto);
  const puntuadas = plantas
    .map((p) => ({ p, puntos: Math.max(puntuar(significativas(p.nombre), frase), 0.95 * puntuar(significativas(p.especie ?? ''), frase)) }))
    .filter((x) => x.puntos >= 0.6)
    .sort((a, b) => b.puntos - a.puntos);
  if (!puntuadas.length) return { planta: null, coincidencia: 0, candidatos: [] };
  const empatadas = puntuadas.filter((x) => puntuadas[0].puntos - x.puntos < 0.05);
  if (empatadas.length > 1) return { planta: null, coincidencia: 0.5, candidatos: empatadas.map((x) => x.p) };
  return { planta: puntuadas[0].p, coincidencia: puntuadas[0].puntos, candidatos: [] };
}

export function interpretar(texto, { plantas = [], confianza = 1 } = {}) {
  const t = ` ${palabras(texto).join(' ')} `;
  const resultado = (intencion, extra = {}) => {
    const { coincidencia = 1, ...resto } = extra;
    return { intencion, texto, ...resto, confianza: Math.round(confianza * coincidencia * 100) / 100 };
  };

  if (t.trim() === '') return resultado(I.DESCONOCIDA, { coincidencia: 0 });
  if (/^ (si|vale|confirmo|confirma|adelante|de acuerdo|hazlo|correcto|claro que si|si por favor) $/.test(t)) return resultado(I.CONFIRMAR);
  if (/^ (no|cancela|cancelar|para|dejalo|olvidalo|nada|no gracias) $/.test(t)) return resultado(I.NEGAR);
  if (/ (deshaz|deshacer|deshace|anula|anular) /.test(t)) return resultado(I.DESHACER);
  if (/ (ayuda|que puedo decir|que se puede decir|que puedo pedir|comandos|ordenes) /.test(t)) return resultado(I.AYUDA);

  if (/ (tema|modo|colores?) /.test(t)) {
    const tema = TEMAS.find(([re]) => re.test(t));
    if (tema) return resultado(I.TEMA, { tema: tema[1], nombreTema: tema[2] });
  }

  if (/ (que|cuales|cuantas|hay) .*(regar|riego|agua)/.test(t) || / pendientes /.test(t)) return resultado(I.CONSULTAR_HOY);
  if (/ (guarda|guardar|guardala) /.test(t)) return resultado(I.GUARDAR);
  if (/ (nueva|nuevo|anade|anadir|agrega|agregar|crea|crear) .*planta/.test(t) || / dar de alta /.test(t)) return resultado(I.NUEVA);

  const busqueda = t.match(/ (busca|buscar|buscame|encuentra|encontrar|donde esta) (.+) $/);
  if (busqueda) {
    const termino = palabras(busqueda[2]).filter((p) => !VACIAS.has(p)).join(' ');
    if (termino) return resultado(I.BUSCAR, { busqueda: termino });
  }

  if (/ (riega|regar|regad|riegues?|regado) .*(todas|todo) /.test(t)) return resultado(I.REGAR_TODAS);

  const destino = DESTINOS.find(([re]) => re.test(t));
  const plantaNombrada = buscarPlanta(texto, plantas);
  if (destino && !plantaNombrada.planta && / (ve|ir|vete|vamos|abre|abrir|muestra|muestrame|ensename|llevame|pasa|pon) /.test(t)) {
    return resultado(I.IR, { destino: destino[1], nombreDestino: destino[2] });
  }

  for (const [intencion, verbo] of VERBOS_PLANTA) {
    if (!verbo.test(t)) continue;
    const { planta, coincidencia, candidatos } = plantaNombrada;
    if (planta) return resultado(intencion, { plantaId: planta.id, nombrePlanta: planta.nombre, coincidencia });
    return resultado(intencion, { coincidencia: candidatos.length ? 0.5 : 0, candidatos: candidatos.map((p) => p.nombre) });
  }

  if (destino) return resultado(I.IR, { destino: destino[1], nombreDestino: destino[2] });
  return resultado(I.DESCONOCIDA, { coincidencia: 0 });
}

// Texto para preguntar o confirmar: «¿Quieres regar «Albahaca»?»
export function describir(r) {
  const p = `«${r.nombrePlanta}»`;
  switch (r.intencion) {
    case I.REGAR: return `regar ${p}`;
    case I.ABONAR: return `anotar el abonado de ${p}`;
    case I.EDITAR: return `editar ${p}`;
    case I.ELIMINAR: return `eliminar ${p}`;
    case I.REGAR_TODAS: return 'regar todas las plantas pendientes';
    case I.NUEVA: return 'añadir una planta nueva';
    case I.BUSCAR: return `buscar «${r.busqueda}»`;
    case I.CONSULTAR_HOY: return 'saber qué toca regar hoy';
    case I.DESHACER: return 'deshacer la última acción';
    case I.GUARDAR: return 'guardar el formulario';
    case I.IR: return `ir a ${r.nombreDestino}`;
    case I.TEMA: return `poner el tema ${r.nombreTema}`;
    case I.AYUDA: return 'ver qué puedes decir';
    default: return 'hacer eso';
  }
}
