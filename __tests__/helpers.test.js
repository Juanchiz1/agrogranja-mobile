import { diasEntre, primerDiaDelMes, sumarDias } from '../src/utils/fechas';
import { conMiles, conUnidad, formatCurrency, numeroATexto, parseNumero } from '../src/utils/numeros';

describe('números como se escriben en Colombia', () => {
  test.each([
    ['85.000', 85000], ['1.250.000', 1250000], ['2,5', 2.5], ['1.250,75', 1250.75], ['8.5', 8.5],
    ['0.500', 0.5], ['$ 45.000', 45000], ['', null], ['abc', null], ['1,2,3', null], [null, null],
  ])('parseNumero(%p) es %p', (texto, valor) => expect(parseNumero(texto)).toBe(valor));

  test.each([['85000', '85.000'], ['0085', '85'], ['1250000,5', '1.250.000,5'], ['12abc', '12'], ['', '']])(
    'conMiles(%p) es %p', (texto, esperado) => expect(conMiles(texto)).toBe(esperado));

  test('un valor guardado se lee igual al editarlo', () => {
    for (const n of [0.5, 2.5, 1234.5, 85000]) expect(parseNumero(numeroATexto(n))).toBe(n);
  });

  test('moneda y unidades', () => {
    expect(formatCurrency(1246000)).toBe('$1.246.000');
    expect(formatCurrency(-500)).toBe('-$500');
    expect(formatCurrency(null)).toBe('$0');
    expect(conUnidad(1, 'unidades')).toBe('1 unidad');
  });
});

describe('fechas locales', () => {
  test('cruzan meses, años y bisiestos', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(primerDiaDelMes('2026-01-31', -1)).toBe('2025-12-01');
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3);
  });
});
