import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoRiego, sumarDias, filtrarPlantas, crearDatosEjemplo, validarCopia, aCSV, FILTROS_VACIOS } from '../js/logica/datos.js';
import { EstadoFormulario, presentacion } from '../js/logica/estadoFormulario.js';
import { crearMetricas, PREGUNTAS } from '../js/logica/metricas.js';

const HOY = '2026-11-27';

test('el estado de riego se calcula a partir del último riego y la frecuencia', () => {
  const p = (hace, frecuencia) => ({ ultimoRiego: sumarDias(HOY, -hace), frecuencia });
  assert.equal(estadoRiego(p(9, 7), HOY).tipo, 'atrasada');
  assert.equal(estadoRiego(p(9, 7), HOY).texto, 'Con 2 días de retraso');
  assert.equal(estadoRiego(p(7, 7), HOY).tipo, 'hoy');
  assert.equal(estadoRiego(p(6, 7), HOY).texto, 'Regar mañana');
  assert.equal(estadoRiego(p(1, 7), HOY).tipo, 'aldia');
});

test('sumarDias cruza meses y años', () => {
  assert.equal(sumarDias('2026-12-30', 3), '2027-01-02');
  assert.equal(sumarDias('2026-03-01', -1), '2026-02-28');
});

test('los filtros buscan sin tildes ni mayúsculas y se combinan', () => {
  const { plantas } = crearDatosEjemplo(HOY);
  assert.equal(filtrarPlantas(plantas, { ...FILTROS_VACIOS, texto: 'BANO' }, HOY)[0].nombre, 'Helecho del baño');
  const suculentasTerraza = filtrarPlantas(plantas, { ...FILTROS_VACIOS, categoria: 'Suculenta', ubicacion: 'terraza' }, HOY);
  assert.deepEqual(suculentasTerraza.map((p) => p.nombre).sort(), ['Aloe vera', 'Echeveria']);
  const pendientes = filtrarPlantas(plantas, { ...FILTROS_VACIOS, soloPendientes: true }, HOY);
  assert.ok(pendientes.every((p) => estadoRiego(p, HOY).dias <= 0));
  assert.equal(pendientes[0].nombre, 'Pothos de la estantería'); // el más atrasado primero
});

test('la copia importada se valida antes de sustituir nada', () => {
  assert.throws(() => validarCopia({ diario: [] }), /falta la lista de plantas/);
  assert.throws(() => validarCopia({ plantas: [{ id: 'x', nombre: 'A', ultimoRiego: 'ayer', frecuencia: 3 }], diario: [] }), /planta número 1/);
  const datos = crearDatosEjemplo(HOY);
  assert.equal(validarCopia(datos).plantas.length, 9);
});

test('el CSV usa punto y coma y escapa las comillas', () => {
  const csv = aCSV([{ nombre: 'Planta "rara"', especie: 'A; B', cuidados: ['abonar', 'rotar'] }]);
  assert.match(csv, /^nombre;especie/);
  assert.match(csv, /"Planta ""rara""";"A; B"/);
  assert.match(csv, /abonar \| rotar/);
});

test('cada estado del formulario tiene su presentación y bloquea el doble envío', () => {
  for (const estado of Object.values(EstadoFormulario)) assert.ok(presentacion(estado).mensaje);
  assert.equal(presentacion(EstadoFormulario.GUARDANDO).bloqueado, true);
  assert.equal(presentacion(EstadoFormulario.GUARDANDO).ocupado, true);
  assert.equal(presentacion(EstadoFormulario.ERROR, { motivo: 'guardado' }).textoBoton, 'Reintentar');
  assert.equal(presentacion(EstadoFormulario.ERROR, { numErrores: 2 }).mensaje, 'Revisa los 2 campos marcados.');
  assert.equal(presentacion(EstadoFormulario.EDITANDO, { nueva: false }).textoBoton, 'Guardar cambios');
  assert.throws(() => presentacion('otro'), /desconocido/);
});

test('las métricas calculan éxito, tiempo y errores por tarea', () => {
  let guardado = null;
  let ahora = 0;
  const m = crearMetricas({ leer: () => guardado, escribir: (d) => { guardado = structuredClone(d); } }, () => ahora);
  m.iniciarSesion();
  m.iniciar('alta'); m.error('alta', 2); ahora = 30_000; m.completar('alta');
  m.iniciar('alta'); ahora = 40_000; m.abandonar('alta');
  const alta = m.resumen().find((f) => f.id === 'alta');
  assert.equal(alta.tasaExito, 0.5);
  assert.equal(alta.tiempoMedio, 30_000);
  assert.equal(alta.erroresPorIntento, 1);
  assert.equal(alta.interpretacion.tono, 'error'); // tasa < 80 %
  assert.equal(m.totales().erroresPorSesion, 2);
  // Persiste: una instancia nueva lee lo guardado.
  assert.equal(crearMetricas({ leer: () => guardado, escribir: () => {} }).resumen().find((f) => f.id === 'alta').completadas, 1);
});

test('el cuestionario solo acepta respuestas del 1 al 5', () => {
  const m = crearMetricas({ leer: () => null, escribir: () => {} });
  assert.throws(() => m.registrarSatisfaccion([5, 6, 1]), RangeError);
  m.registrarSatisfaccion(PREGUNTAS.map(() => 4));
  assert.equal(m.satisfaccion().global, 4);
});
