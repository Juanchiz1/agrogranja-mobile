import { animalesEn, cuadrar } from '../src/datos/cuadre';

// Valores inventados, con la misma estructura de un libro real de ganado en compañía
let id = 0;
const m = (tipo, fecha, animales, valor, otros = {}) => ({ id: ++id, tipo, fecha, animales, valor, ...otros });

test('el costo de los que se mueren lo cargan los vivos', () => {
  const c = cuadrar([m('compra', '2026-01-10', 100, 200000000, { kilos: 25000 }), m('costo', '2026-01-10', null, 800000), m('costo', '2026-01-12', null, 3200000), m('muerte', '2026-02-01', 2)], 55);
  expect(c).toMatchObject({ animales: 98, costo: 204000000, costoPorAnimal: Math.round(204000000 / 98), pesoPromedio: 250 });
  expect(c.total.muertos).toBe(2);
});

test('plante, utilidad y reparto de una venta parcial', () => {
  const c = cuadrar([m('compra', '2026-01-01', 100, 200000000, { kilos: 25000 }), m('venta', '2026-07-02', 40, 120000000, { kilos: 16000 })], 55);
  const [{ cuadre }] = c.cuadres;
  expect(cuadre).toMatchObject({ plante: 80000000, utilidad: 40000000, socio: 22000000, capital: 18000000, dias: 182, pesoCompra: 250, pesoVenta: 400, ganancia: 150 });
  expect(cuadre.rentabilidad).toBeCloseTo(0.225);
  expect(cuadre.rentabilidadMes).toBeCloseTo(0.225 / (182 / (365 / 12)));
  expect(c).toMatchObject({ animales: 60, costo: 120000000, costoPorAnimal: 2000000 });
});

test('el plante se puede fijar cuando se vende un grupo que costó distinto', () => {
  const c = cuadrar([m('compra', '2026-01-01', 10, 20000000), m('compra', '2026-01-01', 10, 40000000), m('venta', '2026-03-01', 10, 50000000, { plante: 40000000 })], 50);
  expect(c.cuadres[0].cuadre).toMatchObject({ plante: 40000000, utilidad: 10000000 });
  expect(c).toMatchObject({ animales: 10, costo: 20000000 });
});

test('una pérdida la asume el capital', () => {
  const [{ cuadre }] = cuadrar([m('compra', '2026-01-01', 10, 20000000), m('venta', '2026-03-01', 10, 18000000)], 55).cuadres;
  expect(cuadre).toMatchObject({ utilidad: -2000000, socio: 0, capital: -2000000 });
});

test('al vender todo el costo queda en cero y se puede volver a empezar', () => {
  const lote = [m('compra', '2026-01-01', 3, 10000000), m('venta', '2026-02-01', 1, 5000000), m('venta', '2026-02-01', 2, 9000000)];
  expect(cuadrar(lote, 50)).toMatchObject({ animales: 0, costo: 0, costoPorAnimal: null });
  expect(cuadrar([...lote, m('compra', '2026-05-01', 5, 15000000), m('venta', '2026-06-01', 5, 20000000)], 50).cuadres[0].cuadre).toMatchObject({ plante: 15000000, dias: 31 });
});

test('el conteo muestra la diferencia y no cambia el lote', () => {
  const c = cuadrar([m('compra', '2026-01-01', 50, 1000000), m('conteo', '2026-02-01', 48)], 50);
  expect(c.movimientos[0]).toMatchObject({ tipo: 'conteo', diferencia: -2 });
  expect(c.animales).toBe(50);
});

test('los movimientos se cuadran por fecha aunque se anoten en desorden', () => {
  const compra = m('compra', '2026-01-01', 10, 10000000);
  const venta = m('venta', '2026-03-01', 5, 8000000);
  const flete = m('costo', '2026-01-02', null, 1000000);
  expect(cuadrar([venta, flete, compra], 50).cuadres[0].cuadre.plante).toBe(5500000);
  expect(animalesEn([venta, compra], '2026-02-01')).toBe(10);
});

test('los días cuentan desde que entró, en promedio, el ganado', () => {
  const c = cuadrar([m('compra', '2026-01-01', 10, 1000), m('compra', '2026-01-31', 10, 1000), m('venta', '2026-03-02', 20, 4000)], 50);
  expect(c.cuadres[0].cuadre.dias).toBe(45);
});
