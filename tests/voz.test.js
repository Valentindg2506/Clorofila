import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpretar, describir, buscarPlanta, distancia, INTENCIONES as I, UMBRAL_CONFIANZA } from '../js/logica/interpreteVoz.js';
import { crearDatosEjemplo } from '../js/logica/datos.js';

const { plantas } = crearDatosEjemplo('2026-11-27');
const oye = (texto, confianza = 0.95) => interpretar(texto, { plantas, confianza });

test('reconoce la planta aunque se diga de muchas formas', () => {
  for (const frase of ['riega la monstera', 'Riega la Monstera del salón', 'he regado la monstera', 'dale agua a la monstera']) {
    const r = oye(frase);
    assert.equal(r.intencion, I.REGAR, frase);
    assert.equal(r.nombrePlanta, 'Monstera del salón', frase);
  }
  assert.equal(oye('abona la orquídea').nombrePlanta, 'Orquídea blanca');
  assert.equal(oye('edita el limonero').intencion, I.EDITAR);
  assert.equal(oye('borra el aloe').intencion, I.ELIMINAR);
});

test('también la encuentra por la especie', () => {
  assert.equal(oye('riega el ocimum basilicum').nombrePlanta, 'Albahaca');
});

test('tolera errores de transcripción, pero baja la confianza', () => {
  const r = oye('riega la monstra', 0.95);
  assert.equal(r.nombrePlanta, 'Monstera del salón');
  assert.ok(r.confianza < UMBRAL_CONFIANZA, `confianza ${r.confianza}`);
  assert.equal(distancia('monstra', 'monstera'), 1);
});

test('una transcripción insegura del reconocedor exige confirmación', () => {
  assert.ok(oye('riega la albahaca', 0.6).confianza < UMBRAL_CONFIANZA);
  assert.ok(oye('riega la albahaca', 0.95).confianza >= UMBRAL_CONFIANZA);
});

test('si varias plantas encajan, no elige al azar', () => {
  const dos = [...plantas, { id: 'x', nombre: 'Monstera de la terraza', especie: '' }];
  const r = interpretar('riega la monstera', { plantas: dos, confianza: 1 });
  assert.equal(r.plantaId, undefined);
  assert.deepEqual(r.candidatos.sort(), ['Monstera de la terraza', 'Monstera del salón']);
  assert.ok(r.confianza < UMBRAL_CONFIANZA);
});

test('sin planta reconocible no hay planta en el resultado', () => {
  const r = oye('riega el baobab');
  assert.equal(r.intencion, I.REGAR);
  assert.equal(r.plantaId, undefined);
  assert.equal(r.confianza, 0);
  assert.equal(buscarPlanta('baobab', plantas).planta, null);
});

test('órdenes generales', () => {
  assert.equal(oye('¿Qué toca regar hoy?').intencion, I.CONSULTAR_HOY);
  assert.equal(oye('riega todas').intencion, I.REGAR_TODAS);
  assert.equal(oye('añade una planta nueva').intencion, I.NUEVA);
  assert.equal(oye('guarda').intencion, I.GUARDAR);
  assert.equal(oye('deshaz eso').intencion, I.DESHACER);
  assert.equal(oye('¿qué puedo decir?').intencion, I.AYUDA);
  assert.deepEqual([oye('busca albahaca').intencion, oye('busca albahaca').busqueda], [I.BUSCAR, 'albahaca']);
  assert.deepEqual([oye('ve al diario').intencion, oye('ve al diario').destino], [I.IR, '#/diario']);
  assert.equal(oye('abre mis plantas').destino, '#/plantas');
  assert.equal(oye('pon el modo alto contraste').tema, 'altoContraste');
  assert.equal(oye('tema oscuro').tema, 'oscuro');
});

test('«abre» con una planta edita; con una sección, navega', () => {
  assert.equal(oye('abre el helecho').intencion, I.EDITAR);
  assert.equal(oye('abre el informe').intencion, I.IR);
});

test('sí y no solo cuentan como respuesta si es lo único que se dice', () => {
  assert.equal(oye('sí').intencion, I.CONFIRMAR);
  assert.equal(oye('vale').intencion, I.CONFIRMAR);
  assert.equal(oye('no').intencion, I.NEGAR);
  assert.notEqual(oye('no riegues la albahaca').intencion, I.CONFIRMAR);
});

test('lo que no entiende se marca como desconocido, sin inventar', () => {
  const r = oye('cuéntame un chiste');
  assert.equal(r.intencion, I.DESCONOCIDA);
  assert.equal(r.confianza, 0);
  assert.equal(oye('').intencion, I.DESCONOCIDA);
});

test('describe la intención para pedir confirmación', () => {
  assert.equal(describir(oye('riega la albahaca')), 'regar «Albahaca»');
  assert.equal(describir(oye('elimina el limonero')), 'eliminar «Limonero»');
});
