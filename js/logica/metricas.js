// Métricas de experiencia de usuario ligadas a tareas concretas:
// tasa de éxito, tiempo de tarea, errores y satisfacción (cuestionario breve).
// El almacenamiento y el reloj se inyectan para poder probarlo sin navegador.

export const TAREAS = Object.freeze({
  alta: { nombre: 'Dar de alta una planta', tiempoAlto: 90 },
  edicion: { nombre: 'Editar una planta', tiempoAlto: 60 },
  eliminacion: { nombre: 'Eliminar una planta', tiempoAlto: 20 },
  riego: { nombre: 'Registrar un riego', instantanea: true },
  voz: { nombre: 'Dar una orden por voz', tiempoAlto: 15 },
});

export const PREGUNTAS = Object.freeze([
  'Me ha resultado fácil hacer lo que quería.',
  'He encontrado las opciones donde esperaba encontrarlas.',
  'Los mensajes me han dejado claro qué pasaba en cada momento.',
]);

const tareaVacia = () => ({ iniciadas: 0, completadas: 0, abandonadas: 0, errores: 0, tiempos: [] });
const datosVacios = () => ({
  sesiones: 0,
  tareas: Object.fromEntries(Object.keys(TAREAS).map((id) => [id, tareaVacia()])),
  satisfaccion: [],
});

function normalizar(guardado) {
  const vacio = datosVacios();
  if (!guardado || typeof guardado !== 'object') return vacio;
  return {
    sesiones: Number(guardado.sesiones) || 0,
    tareas: Object.fromEntries(Object.keys(TAREAS).map((id) => [id, { ...tareaVacia(), ...(guardado.tareas?.[id] ?? {}) }])),
    satisfaccion: Array.isArray(guardado.satisfaccion) ? guardado.satisfaccion : [],
  };
}

const media = (lista) => (lista.length ? lista.reduce((a, b) => a + b, 0) / lista.length : null);

export function interpretar(fila, tarea) {
  if (fila.finalizadas === 0) return { tono: 'neutro', texto: 'Sin datos todavía' };
  if (fila.tasaExito < 0.8) return { tono: 'error', texto: 'Tasa baja: revisar la navegación o los mensajes' };
  if (fila.erroresPorIntento > 1) return { tono: 'aviso', texto: 'Muchos errores: rediseñar el flujo' };
  if (!tarea.instantanea && fila.tiempoMedio > tarea.tiempoAlto * 1000) return { tono: 'aviso', texto: 'Tiempo alto: puede que sobren pasos' };
  return { tono: 'exito', texto: 'Dentro de lo esperado' };
}

export function crearMetricas({ leer, escribir }, reloj = () => Date.now()) {
  let datos = normalizar(leer());
  const enCurso = new Map();
  const guardar = () => escribir(datos);

  const api = {
    iniciarSesion() { datos.sesiones += 1; guardar(); },

    iniciar(tarea) {
      if (enCurso.has(tarea)) return;
      enCurso.set(tarea, reloj());
      datos.tareas[tarea].iniciadas += 1;
      guardar();
    },

    error(tarea, cantidad = 1) {
      if (!datos.tareas[tarea]) return;
      datos.tareas[tarea].errores += cantidad;
      guardar();
    },

    completar(tarea) {
      if (!enCurso.has(tarea)) api.iniciar(tarea);
      const t = datos.tareas[tarea];
      t.completadas += 1;
      t.tiempos = [...t.tiempos, reloj() - enCurso.get(tarea)].slice(-50);
      enCurso.delete(tarea);
      guardar();
    },

    abandonar(tarea) {
      if (!enCurso.has(tarea)) return;
      enCurso.delete(tarea);
      datos.tareas[tarea].abandonadas += 1;
      guardar();
    },

    enCurso: (tarea) => enCurso.has(tarea),

    registrarSatisfaccion(respuestas) {
      if (respuestas.length !== PREGUNTAS.length || respuestas.some((r) => !Number.isInteger(r) || r < 1 || r > 5)) {
        throw new RangeError('Cada respuesta debe ser un número del 1 al 5.');
      }
      datos.satisfaccion = [...datos.satisfaccion, { fecha: new Date(reloj()).toISOString(), respuestas }];
      guardar();
    },

    resumen() {
      return Object.entries(TAREAS).map(([id, tarea]) => {
        const t = datos.tareas[id];
        const finalizadas = t.completadas + t.abandonadas;
        const fila = {
          id,
          nombre: tarea.nombre,
          instantanea: Boolean(tarea.instantanea),
          iniciadas: t.iniciadas,
          completadas: t.completadas,
          abandonadas: t.abandonadas,
          finalizadas,
          errores: t.errores,
          tasaExito: finalizadas ? t.completadas / finalizadas : null,
          tiempoMedio: media(t.tiempos),
          erroresPorIntento: finalizadas ? t.errores / finalizadas : null,
        };
        return { ...fila, interpretacion: interpretar(fila, tarea) };
      });
    },

    totales() {
      const errores = Object.values(datos.tareas).reduce((s, t) => s + t.errores, 0);
      return { sesiones: datos.sesiones, errores, erroresPorSesion: datos.sesiones ? errores / datos.sesiones : 0 };
    },

    satisfaccion() {
      const respuestas = datos.satisfaccion;
      const porPregunta = PREGUNTAS.map((_, i) => media(respuestas.map((r) => r.respuestas[i])));
      return { total: respuestas.length, porPregunta, global: media(porPregunta.filter((v) => v !== null)) };
    },

    exportar: () => structuredClone(datos),

    reiniciar() { datos = datosVacios(); enCurso.clear(); guardar(); },
  };
  return api;
}
