import { lunaDe, proximasFases } from '../src/utils/luna';

// Eclipses: ocurren justo en luna nueva o llena, por eso sirven de referencia
test.each([['2024-04-08T18:21Z', 0], ['2025-09-07T18:09Z', 2], ['2026-03-03T11:38Z', 2], ['2026-08-12T17:37Z', 0]])('fase del %s', (momento, fase) => {
  const esperada = new Date(momento.replace('Z', ':00Z'));
  const encontrada = proximasFases(new Date(esperada.getTime() - 3 * 86400000), 1)[0];
  expect(encontrada.fase).toBe(fase);
  expect(Math.abs(encontrada.fecha - esperada)).toBeLessThan(10 * 60000);
});

test('creciente y menguante', () => {
  expect(lunaDe(new Date(2026, 7, 16))).toMatchObject({ creciente: true, nombre: 'Luna creciente' });
  expect(lunaDe(new Date(2026, 8, 1))).toMatchObject({ creciente: false, nombre: 'Luna menguante' });
});
