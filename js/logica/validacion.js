// Reglas de validación del formulario de planta.
// Cada mensaje dice qué falla y cómo corregirlo (WCAG 3.3.1 y 3.3.3).

import { esFechaISO, formatearFecha, normalizar } from './datos.js';

export const LIMITES = Object.freeze({
  nombreMin: 2, nombreMax: 40, especieMax: 60, frecuenciaMin: 1, frecuenciaMax: 60, notasMax: 280,
});

export const CAMPOS = Object.freeze(['nombre', 'especie', 'categoria', 'ubicacion', 'frecuencia', 'adquisicion', 'ultimoRiego', 'notas']);

const REGLAS = {
  nombre(d, ctx) {
    const v = d.nombre.trim();
    if (!v) return 'Escribe un nombre para la planta, por ejemplo «Monstera del salón».';
    if (v.length < LIMITES.nombreMin) return `El nombre debe tener al menos ${LIMITES.nombreMin} caracteres.`;
    if (v.length > LIMITES.nombreMax) return `El nombre no puede pasar de ${LIMITES.nombreMax} caracteres (ahora tiene ${v.length}).`;
    if ((ctx.otrosNombres ?? []).some((n) => normalizar(n) === normalizar(v))) {
      return `Ya tienes una planta llamada «${v}». Añade algo que las distinga, como el sitio donde está.`;
    }
    return null;
  },
  especie(d) {
    return d.especie.trim().length > LIMITES.especieMax ? `La especie no puede pasar de ${LIMITES.especieMax} caracteres.` : null;
  },
  categoria(d, ctx) {
    if (!d.categoria) return 'Elige una categoría de la lista.';
    if (ctx.categorias && !ctx.categorias.includes(d.categoria)) return 'Esa categoría no existe. Elige una de la lista.';
    return null;
  },
  ubicacion(d) {
    return d.ubicacion ? null : 'Indica dónde está la planta: interior, terraza o jardín.';
  },
  frecuencia(d) {
    const v = String(d.frecuencia).trim();
    if (!v) return `Indica cada cuántos días hay que regarla (entre ${LIMITES.frecuenciaMin} y ${LIMITES.frecuenciaMax}).`;
    if (!/^\d+$/.test(v)) return 'Escribe solo un número entero de días, sin letras ni decimales.';
    const n = Number(v);
    if (n < LIMITES.frecuenciaMin || n > LIMITES.frecuenciaMax) {
      return `La frecuencia debe estar entre ${LIMITES.frecuenciaMin} y ${LIMITES.frecuenciaMax} días. Si la riegas menos a menudo, pon ${LIMITES.frecuenciaMax}.`;
    }
    return null;
  },
  adquisicion(d, ctx) {
    if (!d.adquisicion) return null;
    if (!esFechaISO(d.adquisicion)) return 'Escribe una fecha válida (día, mes y año).';
    if (d.adquisicion > ctx.hoy) return `La fecha en que la conseguiste no puede ser posterior a hoy (${formatearFecha(ctx.hoy)}).`;
    return null;
  },
  ultimoRiego(d, ctx) {
    if (!d.ultimoRiego) return 'Indica cuándo la regaste por última vez. Si no lo recuerdas, pulsa «Hoy».';
    if (!esFechaISO(d.ultimoRiego)) return 'Escribe una fecha válida (día, mes y año).';
    if (d.ultimoRiego > ctx.hoy) return `El último riego no puede ser posterior a hoy (${formatearFecha(ctx.hoy)}).`;
    if (esFechaISO(d.adquisicion) && d.ultimoRiego < d.adquisicion) {
      return `El último riego no puede ser anterior al día en que la conseguiste (${formatearFecha(d.adquisicion)}).`;
    }
    return null;
  },
  notas(d) {
    const sobran = d.notas.length - LIMITES.notasMax;
    return sobran > 0 ? `Las notas no pueden pasar de ${LIMITES.notasMax} caracteres. Sobran ${sobran}.` : null;
  },
};

export function validarCampo(campo, datos, contexto) {
  const regla = REGLAS[campo];
  return regla ? regla(datos, contexto) : null;
}

export function validarPlanta(datos, contexto) {
  const errores = {};
  for (const campo of CAMPOS) {
    const mensaje = validarCampo(campo, datos, contexto);
    if (mensaje) errores[campo] = mensaje;
  }
  return { valido: Object.keys(errores).length === 0, errores };
}

// Prevención: el campo de frecuencia solo deja pasar dígitos.
export const soloDigitos = (texto) => String(texto ?? '').replace(/\D+/g, '');
