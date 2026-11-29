import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarPlanta, validarCampo, soloDigitos } from '../js/logica/validacion.js';
import { CATEGORIAS } from '../js/logica/datos.js';

const HOY = '2026-11-27';
const ctx = { hoy: HOY, categorias: CATEGORIAS, otrosNombres: ['Monstera del salón'] };
const valida = {
  nombre: 'Ficus de la entrada', especie: 'Ficus lyrata', categoria: 'Tropical de hoja', ubicacion: 'interior',
  luz: 50, frecuencia: '7', adquisicion: '2026-01-10', ultimoRiego: '2026-11-25', cuidados: [], notas: '',
};

test('una planta completa es válida', () => {
  assert.deepEqual(validarPlanta(valida, ctx), { valido: true, errores: {} });
});

test('un formulario vacío marca los cuatro obligatorios', () => {
  const vacia = { ...valida, nombre: '', categoria: '', ubicacion: '', frecuencia: '', ultimoRiego: '' };
  const { valido, errores } = validarPlanta(vacia, ctx);
  assert.equal(valido, false);
  assert.deepEqual(Object.keys(errores).sort(), ['categoria', 'frecuencia', 'nombre', 'ubicacion', 'ultimoRiego']);
});

test('los mensajes dicen qué falla y cómo corregirlo', () => {
  assert.match(validarCampo('frecuencia', { ...valida, frecuencia: '0' }, ctx), /entre 1 y 60/);
  assert.match(validarCampo('frecuencia', { ...valida, frecuencia: '2.5' }, ctx), /número entero/);
  assert.match(validarCampo('nombre', { ...valida, nombre: 'monstera del salon' }, ctx), /Ya tienes una planta/);
});

test('las fechas no pueden ser futuras ni incoherentes entre sí', () => {
  assert.match(validarCampo('ultimoRiego', { ...valida, ultimoRiego: '2026-11-28' }, ctx), /posterior a hoy \(27\/11\/2026\)/);
  assert.match(validarCampo('ultimoRiego', { ...valida, adquisicion: '2026-11-26', ultimoRiego: '2026-11-20' }, ctx), /anterior al día en que la conseguiste/);
  assert.match(validarCampo('adquisicion', { ...valida, adquisicion: '2027-01-01' }, ctx), /posterior a hoy/);
  assert.match(validarCampo('ultimoRiego', { ...valida, ultimoRiego: '2026-02-30' }, ctx), /fecha válida/);
});

test('las notas tienen un máximo y se dice cuánto sobra', () => {
  assert.match(validarCampo('notas', { ...valida, notas: 'x'.repeat(285) }, ctx), /Sobran 5/);
});

test('el campo numérico descarta lo que no son dígitos', () => {
  assert.equal(soloDigitos('1a5 días'), '15');
  assert.equal(soloDigitos(''), '');
});
