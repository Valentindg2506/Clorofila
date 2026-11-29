import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ratioContraste, formatearRatio, hexARgb, mejorTextoSobre, UMBRAL } from '../js/logica/contraste.js';
import { TEMAS, TEMA_PASTEL, auditarTema, validarTema, derivarTema, ErrorContraste } from '../js/logica/temas.js';

const cerca = (real, esperado) => assert.ok(Math.abs(real - esperado) < 0.01, `${real} ≠ ${esperado}`);

test('reproduce los ratios de la unidad (valores calculados, no a ojo)', () => {
  cerca(ratioContraste('#FFFFFF', '#1565C0'), 5.75); // Guardar: cumple 1.4.3
  cerca(ratioContraste('#5A5F66', '#E3E6EA'), 5.14); // Deshabilitado: legible
  cerca(ratioContraste('#BDBDBD', '#FFFFFF'), 1.88); // Gris claro: no cumple
  cerca(ratioContraste('#FFB300', '#FFFFFF'), 1.79); // Foco ámbar: no cumple 1.4.11
  cerca(ratioContraste('#FFFFFF', '#0D47A1'), 8.63);
});

test('el ratio es simétrico y va de 1:1 a 21:1', () => {
  assert.equal(ratioContraste('#000', '#FFF'), 21);
  assert.equal(ratioContraste('#777777', '#777777'), 1);
  assert.equal(ratioContraste('#1565C0', '#FFFFFF'), ratioContraste('#FFFFFF', '#1565C0'));
});

test('formatearRatio trunca para no aprobar por redondeo', () => {
  assert.equal(formatearRatio(4.499), '4,49:1');
  assert.equal(formatearRatio(5.75), '5,75:1');
});

test('rechaza colores mal escritos', () => {
  assert.throws(() => hexARgb('verde'), TypeError);
  assert.deepEqual(hexARgb('#0f0'), [0, 255, 0]);
});

test('elige el texto que más contrasta sobre un fondo', () => {
  assert.equal(mejorTextoSobre('#1B6B3A'), '#FFFFFF');
  assert.equal(mejorTextoSobre('#FFE600'), '#111111');
});

for (const [id, tema] of Object.entries(TEMAS)) {
  test(`el tema «${tema.nombre}» cumple WCAG 2.2 AA en todas las combinaciones`, () => {
    const fallos = auditarTema(tema.colores).filter((r) => !r.cumple);
    assert.deepEqual(fallos.map((f) => f.uso), [], `fallan en ${id}`);
    assert.equal(validarTema(tema.colores), true);
  });
}

test('el texto usa 4,5:1 y los elementos no textuales 3:1', () => {
  const r = auditarTema(TEMAS.claro.colores);
  assert.ok(r.filter((x) => x.criterio === '1.4.3').every((x) => x.minimo === UMBRAL.TEXTO));
  assert.ok(r.filter((x) => x.criterio === '1.4.11').every((x) => x.minimo === UMBRAL.NO_TEXTO));
});

test('el tema «Pastel» se rechaza con un error que enumera los fallos', () => {
  const colores = derivarTema(TEMA_PASTEL);
  assert.throws(() => validarTema(colores), (error) => {
    assert.ok(error instanceof ErrorContraste);
    assert.ok(error.fallos.length > 0);
    assert.match(error.message, /no cumple WCAG 2\.2 AA/);
    return true;
  });
});

test('un tema derivado de colores accesibles se acepta', () => {
  assert.equal(validarTema(derivarTema({ base: 'claro', primario: '#1B6B3A', fondo: '#F4F7F3', texto: '#17211B' })), true);
});
