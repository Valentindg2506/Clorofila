// Cálculo de contraste según WCAG 2.2 (definición de luminancia relativa).
// Módulo puro: no toca el DOM, así que se prueba con `node --test`.

export const UMBRAL = Object.freeze({
  TEXTO: 4.5,        // 1.4.3 · texto normal, nivel AA
  TEXTO_GRANDE: 3,   // 1.4.3 · 18 pt, o 14 pt en negrita
  NO_TEXTO: 3,       // 1.4.11 · bordes de campos, iconos, indicador de foco
});

export function hexARgb(hex) {
  const limpio = String(hex).trim().replace(/^#/, '');
  const largo = limpio.length === 3 ? [...limpio].map((c) => c + c).join('') : limpio;
  if (!/^[0-9a-f]{6}$/i.test(largo)) throw new TypeError(`Color no válido: «${hex}». Usa el formato #RRGGBB.`);
  return [0, 2, 4].map((i) => parseInt(largo.slice(i, i + 2), 16));
}

export function rgbAHex([r, g, b]) {
  return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function luminancia(hex) {
  const [r, g, b] = hexARgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratioContraste(colorA, colorB) {
  const [clara, oscura] = [luminancia(colorA), luminancia(colorB)].sort((a, b) => b - a);
  return (clara + 0.05) / (oscura + 0.05);
}

// Se trunca en lugar de redondear: 4,499 se muestra como 4,49 y no como un engañoso 4,50.
export function formatearRatio(ratio) {
  const truncado = Math.floor(ratio * 100) / 100;
  return `${truncado.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}:1`;
}

export function mezclar(colorA, colorB, peso) {
  const a = hexARgb(colorA);
  const b = hexARgb(colorB);
  return rgbAHex(a.map((v, i) => v + (b[i] - v) * peso));
}

// Blanco o casi negro: el que más contraste dé sobre el color de fondo.
export function mejorTextoSobre(fondo, claro = '#FFFFFF', oscuro = '#111111') {
  return ratioContraste(claro, fondo) >= ratioContraste(oscuro, fondo) ? claro : oscuro;
}
