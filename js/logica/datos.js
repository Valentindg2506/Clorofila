// Modelo de datos de Clorofila: catálogos, fechas, cálculo de riegos y datos de ejemplo.
// Módulo puro (sin DOM).

export const CATEGORIAS = Object.freeze([
  'Aromática', 'Bonsái', 'Cactus', 'Carnívora', 'Frutal', 'Helecho', 'Hortaliza',
  'Orquídea', 'Palmera', 'Suculenta', 'Trepadora', 'Tropical de hoja',
]);

export const UBICACIONES = Object.freeze([
  { valor: 'interior', etiqueta: 'Interior', ayuda: 'Dentro de casa', icono: 'casa' },
  { valor: 'terraza', etiqueta: 'Terraza o balcón', ayuda: 'Al aire libre, pero protegida', icono: 'sol' },
  { valor: 'jardin', etiqueta: 'Jardín', ayuda: 'En el suelo, a la intemperie', icono: 'arbol' },
]);

export const CUIDADOS = Object.freeze([
  { valor: 'abonar', etiqueta: 'Abonar en primavera y verano', corta: 'Abono', icono: 'abono' },
  { valor: 'pulverizar', etiqueta: 'Pulverizar las hojas', corta: 'Pulverizar', icono: 'pulverizar' },
  { valor: 'rotar', etiqueta: 'Girar la maceta cada semana', corta: 'Girar', icono: 'rotar' },
]);

export const TIPOS_REGISTRO = Object.freeze({
  riego: { etiqueta: 'Riego', icono: 'gota' },
  abono: { etiqueta: 'Abonado', icono: 'abono' },
  alta: { etiqueta: 'Alta en la colección', icono: 'hoja' },
});

export function etiquetaLuz(valor) {
  const v = Number(valor);
  if (v < 34) return 'Sombra o semisombra';
  if (v < 67) return 'Luz indirecta';
  return 'Sol directo';
}

// ---------- Fechas (siempre en hora local, formato AAAA-MM-DD) ----------

export function hoyISO(fecha = new Date()) {
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const dd = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mm}-${dd}`;
}

export function esFechaISO(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto ?? '')) return false;
  const f = aFecha(texto);
  return hoyISO(f) === texto;
}

export function aFecha(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function sumarDias(iso, dias) {
  const f = aFecha(iso);
  f.setDate(f.getDate() + dias);
  return hoyISO(f);
}

export function diferenciaDias(desde, hasta) {
  return Math.round((aFecha(hasta) - aFecha(desde)) / 86_400_000);
}

export function formatearFecha(iso) {
  if (!esFechaISO(iso)) return iso ?? '';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

export function formatearFechaLarga(iso) {
  return aFecha(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatearFechaCorta(iso) {
  return aFecha(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
}

// ---------- Riego ----------

export const proximoRiego = (planta) => sumarDias(planta.ultimoRiego, planta.frecuencia);

export function estadoRiego(planta, hoy = hoyISO()) {
  const dias = diferenciaDias(hoy, proximoRiego(planta));
  const plural = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
  if (dias < 0) return { tipo: 'atrasada', dias, texto: `Con ${plural(-dias)} de retraso` };
  if (dias === 0) return { tipo: 'hoy', dias, texto: 'Toca regar hoy' };
  if (dias === 1) return { tipo: 'pronto', dias, texto: 'Regar mañana' };
  if (dias <= 3) return { tipo: 'pronto', dias, texto: `Regar dentro de ${plural(dias)}` };
  return { tipo: 'aldia', dias, texto: `Al día · próximo en ${plural(dias)}` };
}

export const necesitaRiego = (planta, hoy = hoyISO()) => estadoRiego(planta, hoy).dias <= 0;

// ---------- Búsqueda y filtros ----------

export const normalizar = (texto) => String(texto ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export const FILTROS_VACIOS = Object.freeze({ texto: '', categoria: '', ubicacion: '', soloPendientes: false, orden: 'riego' });

export function hayFiltros(f) {
  return Boolean(f.texto.trim() || f.categoria || f.ubicacion || f.soloPendientes);
}

export function filtrarPlantas(plantas, filtros, hoy = hoyISO()) {
  const texto = normalizar(filtros.texto);
  const resultado = plantas.filter((p) =>
    (!texto || normalizar(`${p.nombre} ${p.especie}`).includes(texto))
    && (!filtros.categoria || p.categoria === filtros.categoria)
    && (!filtros.ubicacion || p.ubicacion === filtros.ubicacion)
    && (!filtros.soloPendientes || necesitaRiego(p, hoy)));
  const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
  const ordenes = {
    riego: (a, b) => diferenciaDias(proximoRiego(b), proximoRiego(a)) || porNombre(a, b),
    nombre: porNombre,
    reciente: (a, b) => (b.creada ?? '').localeCompare(a.creada ?? '') || porNombre(a, b),
  };
  return resultado.sort(ordenes[filtros.orden] ?? ordenes.riego);
}

// ---------- Utilidades ----------

export function crearId() {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function aCSV(plantas) {
  const columnas = ['nombre', 'especie', 'categoria', 'ubicacion', 'luz', 'frecuencia', 'ultimoRiego', 'adquisicion', 'cuidados', 'notas'];
  const celda = (v) => {
    const t = Array.isArray(v) ? v.join(' | ') : String(v ?? '');
    return /[";\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
  };
  // Punto y coma: es el separador que espera una hoja de cálculo configurada en español.
  return [columnas.join(';'), ...plantas.map((p) => columnas.map((c) => celda(p[c])).join(';'))].join('\n');
}

export function validarCopia(objeto) {
  if (!objeto || typeof objeto !== 'object') throw new Error('el archivo no contiene datos de Clorofila.');
  if (!Array.isArray(objeto.plantas)) throw new Error('falta la lista de plantas.');
  if (!Array.isArray(objeto.diario)) throw new Error('falta el diario de cuidados.');
  objeto.plantas.forEach((p, i) => {
    const ok = p && typeof p.id === 'string' && typeof p.nombre === 'string'
      && esFechaISO(p.ultimoRiego) && Number.isInteger(p.frecuencia) && p.frecuencia > 0;
    if (!ok) throw new Error(`la planta número ${i + 1} está incompleta o tiene fechas no válidas.`);
  });
  return { plantas: objeto.plantas, diario: objeto.diario };
}

// ---------- Datos de ejemplo (fechas relativas a hoy, para que siempre haya algo pendiente) ----------

export function crearDatosEjemplo(hoy = hoyISO()) {
  const base = [
    ['Monstera del salón', 'Monstera deliciosa', 'Tropical de hoja', 'interior', 50, 7, 7, 420, ['pulverizar', 'abonar', 'rotar'], 'Le salen raíces aéreas: guiarlas hacia el tutor de fibra.'],
    ['Pothos de la estantería', 'Epipremnum aureum', 'Trepadora', 'interior', 35, 6, 8, 300, ['abonar'], ''],
    ['Lengua de suegra', 'Dracaena trifasciata', 'Suculenta', 'interior', 40, 21, 5, 700, [], 'Muy poca agua en invierno.'],
    ['Aloe vera', 'Aloe barbadensis', 'Suculenta', 'terraza', 85, 14, 14, 500, [], ''],
    ['Albahaca', 'Ocimum basilicum', 'Aromática', 'terraza', 90, 2, 1, 40, ['abonar'], 'Despuntar las flores para que no se espigue.'],
    ['Echeveria', 'Echeveria elegans', 'Suculenta', 'terraza', 80, 12, 3, 210, [], ''],
    ['Helecho del baño', 'Nephrolepis exaltata', 'Helecho', 'interior', 25, 3, 4, 150, ['pulverizar'], 'Le gusta la humedad de la ducha.'],
    ['Orquídea blanca', 'Phalaenopsis amabilis', 'Orquídea', 'interior', 45, 8, 2, 90, ['pulverizar', 'abonar'], 'Regar por inmersión durante 10 minutos.'],
    ['Limonero', 'Citrus × limon', 'Frutal', 'jardin', 95, 4, 2, 900, ['abonar'], ''],
  ];
  const plantas = base.map(([nombre, especie, categoria, ubicacion, luz, frecuencia, haceDias, adquiridaHace, cuidados, notas], i) => ({
    id: `ejemplo-${i + 1}`,
    nombre, especie, categoria, ubicacion, luz, frecuencia, cuidados, notas,
    ultimoRiego: sumarDias(hoy, -haceDias),
    adquisicion: sumarDias(hoy, -adquiridaHace),
    creada: sumarDias(hoy, -adquiridaHace),
  }));
  const diario = [];
  for (const p of plantas) {
    for (let k = 0; k < 4; k += 1) {
      const fecha = sumarDias(p.ultimoRiego, -k * p.frecuencia);
      if (fecha >= p.adquisicion) diario.push({ id: `${p.id}-r${k}`, fecha, plantaId: p.id, nombre: p.nombre, tipo: 'riego' });
    }
    if (p.cuidados.includes('abonar')) {
      diario.push({ id: `${p.id}-a`, fecha: sumarDias(p.ultimoRiego, -1), plantaId: p.id, nombre: p.nombre, tipo: 'abono' });
    }
    if (diferenciaDias(p.adquisicion, hoy) <= 120) {
      diario.push({ id: `${p.id}-alta`, fecha: p.adquisicion, plantaId: p.id, nombre: p.nombre, tipo: 'alta' });
    }
  }
  diario.sort((a, b) => b.fecha.localeCompare(a.fecha));
  return { plantas, diario };
}
