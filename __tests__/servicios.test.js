// Los servicios de src/datos contra una base de datos de verdad. Los valores son inventados.
let db, animales, personas, inventario, finanzas, cultivos, companias, finca, tareas, respaldo, demo, hoy, sumarDias, uid;

beforeEach(async () => {
  jest.resetModules();
  db = require('../src/database/db');
  animales = require('../src/datos/animales');
  personas = require('../src/datos/personas');
  inventario = require('../src/datos/inventario');
  finanzas = require('../src/datos/finanzas');
  cultivos = require('../src/datos/cultivos');
  companias = require('../src/datos/companias');
  finca = require('../src/datos/finca');
  tareas = require('../src/datos/tareas');
  respaldo = require('../src/database/respaldo');
  demo = require('../src/database/demo');
  const fechas = require('../src/utils/fechas');
  hoy = fechas.todayISO(); sumarDias = fechas.sumarDias;
  await db.initDatabase();
  uid = await finca.crearFinca({ nombre: 'Ana' });
});

const total = async (tabla, campo) => (await db.dbGet(`SELECT COALESCE(SUM(${campo}),0) AS t FROM ${tabla}`)).t;
const contar = async (tabla) => (await db.dbGet(`SELECT COUNT(*) AS n FROM ${tabla}`)).n;
const nuevoAnimal = async (datos) => animales.leerAnimal(await animales.guardarAnimal(uid, null, { especie: 'Ganado bovino', nombre_lote: 'Mona', cantidad: 1, ...datos }));

describe('animales', () => {
  test('monta, preñez y parto: la fecha se calcula y la cría queda en la finca', async () => {
    const vaca = await nuevoAnimal();
    const servicio = await animales.registrarServicio(uid, vaca, { fecha: sumarDias(hoy, -280) });
    expect(await animales.partosEntre(uid, hoy, sumarDias(hoy, 30))).toMatchObject([{ nombre_lote: 'Mona', fecha: sumarDias(hoy, 3) }]);
    await animales.confirmarPrenez(servicio, true);
    expect((await animales.resumenLeche(uid)).gestantes).toBe(1);
    await animales.registrarParto(uid, vaca, await animales.gestacionAbierta(vaca), { fecha: hoy, vivas: 1 });
    expect(await animales.partosEntre(uid, hoy, sumarDias(hoy, 30))).toEqual([]);
    expect((await animales.animalesActivos(uid)).map(a => a.nombre_lote).sort()).toEqual(['Cría de Mona', 'Mona']);
    expect((await animales.leerAnimal(vaca.id)).num_partos).toBe(1);
  });

  test('si no quedó preñada no se avisa el parto', async () => {
    const vaca = await nuevoAnimal();
    await animales.confirmarPrenez(await animales.registrarServicio(uid, vaca, { fecha: sumarDias(hoy, -280) }), false);
    expect(await animales.partosEntre(uid, hoy, sumarDias(hoy, 30))).toEqual([]);
  });

  test('vender parte del lote baja la cantidad y vender el resto lo cierra', async () => {
    let lote = await nuevoAnimal({ especie: 'Gallinas', nombre_lote: 'Rojas', cantidad: 10 });
    await animales.registrarSalida(uid, lote, { motivo: 'venta', cantidad: 4, fecha: hoy, valor: 100000 });
    lote = await animales.leerAnimal(lote.id);
    expect(lote).toMatchObject({ cantidad: 6, estado: 'activo' });
    await animales.registrarSalida(uid, lote, { motivo: 'muerte', cantidad: 6, fecha: hoy });
    expect(await animales.leerAnimal(lote.id)).toMatchObject({ estado: 'muerte' });
    expect(await total('ingresos', 'valor_total')).toBe(100000);
  });

  test('una vacuna puesta otra vez reemplaza el recordatorio anterior', async () => {
    const vaca = await nuevoAnimal();
    const vacunar = (fecha, proxima) => animales.registrarEvento(uid, vaca, { tipo: 'vacunacion', titulo: 'Aftosa', fecha, proxima_dosis: proxima });
    await vacunar(sumarDias(hoy, -180), sumarDias(hoy, 2));
    expect(await animales.dosisEntre(uid, hoy, sumarDias(hoy, 10))).toHaveLength(1);
    await vacunar(hoy, sumarDias(hoy, 180));
    expect(await animales.dosisEntre(uid, hoy, sumarDias(hoy, 10))).toHaveLength(0);
  });

  test('borrar un evento con costo borra su gasto, y borrar un peso devuelve el anterior', async () => {
    const vaca = await nuevoAnimal();
    const evento = await animales.registrarEvento(uid, vaca, { tipo: 'tratamiento', titulo: 'Purga', fecha: hoy }, { valor: 30000 });
    expect(await total('gastos', 'valor')).toBe(30000);
    await animales.borrarEvento(evento);
    expect(await contar('gastos')).toBe(0);
    await animales.registrarPeso(uid, vaca.id, { peso: 300, fecha: sumarDias(hoy, -30) });
    const malo = await animales.registrarPeso(uid, vaca.id, { peso: 3200, fecha: hoy });
    await animales.borrarPeso(malo, vaca.id);
    expect((await animales.leerAnimal(vaca.id)).peso_promedio).toBe(300);
  });
});

test('jornales: lo trabajado menos lo pagado, y el pago queda en gastos', async () => {
  const persona = await personas.leerPersona(await personas.guardarPersona(uid, null, { nombre: 'Luis', tipo: 'trabajador', valor_jornal: 60000 }));
  await personas.registrarLabor(uid, persona.id, { descripcion: 'Cerca', fecha: hoy, horas: 8, jornal: 60000 });
  await personas.registrarLabor(uid, persona.id, { descripcion: 'Riego', fecha: hoy, horas: 4, jornal: 60000 });
  expect(await personas.jornalesPendientes(uid)).toMatchObject([{ nombre: 'Luis', saldo: 90000 }]);
  const pago = await personas.registrarPago(uid, persona, { concepto: 'Jornales', valor: 90000, fecha: hoy });
  expect(await personas.jornalesPendientes(uid)).toEqual([]);
  expect(await total('gastos', 'valor')).toBe(90000);
  await personas.borrarPago(pago);
  expect(await contar('gastos')).toBe(0);
});

test('comprar suma a la bodega, y borrar una salida la devuelve', async () => {
  await finanzas.guardarGasto(uid, null, { categoria: 'Fertilizantes', descripcion: 'Urea', valor: 200000, cantidad: 100, unidad_cantidad: 'kg', fecha: hoy, proveedor: null }, { nombre: 'Urea' });
  const [urea] = await inventario.listarInventario(uid);
  expect(urea).toMatchObject({ cantidad_actual: 100, precio_unitario: 2000, categoria: 'Fertilizantes' });
  const salida = await inventario.registrarMovimiento(uid, urea.id, { tipo: 'salida', cantidad: 30, fecha: hoy });
  expect((await inventario.leerProducto(urea.id)).cantidad_actual).toBe(70);
  await inventario.borrarMovimiento(salida);
  expect((await inventario.leerProducto(urea.id)).cantidad_actual).toBe(100);
});

test('una cosecha vendida queda en las cuentas del cultivo y al borrarla sale de ellas', async () => {
  const cultivo = await cultivos.guardarCultivo(uid, null, { tipo: 'Yuca', nombre: 'Yuca', fecha_siembra: sumarDias(hoy, -200) });
  await cultivos.guardarCosecha(uid, null, { producto: 'Yuca', cantidad: 10, unidad: 'bultos', precio_unitario: 40000, valor_estimado: 400000, fecha_cosecha: hoy, destino: 'venta', cultivo_id: cultivo }, true);
  expect((await cultivos.fichaCultivo(cultivo)).ingresos).toBe(400000);
  await cultivos.eliminarCosecha((await cultivos.listarCosechas(uid))[0].id);
  expect(await contar('ingresos')).toBe(0);
});

describe('ganado en compañía', () => {
  const crear = async (datos) => companias.leerCompania(await companias.guardarCompania(uid, null, { nombre: 'Lote A', socio: 'Pedro', rol: 'capital', socio_pct: 50, ...datos }));
  const mover = async (c, datos, opciones) => companias.registrarMovimientoCompania(uid, await companias.leerCompania(c.id), { fecha: hoy, ...datos }, opciones);

  test('compra con 4 por mil, venta cuadrada y mi parte en ingresos', async () => {
    const c = await crear();
    await mover(c, { tipo: 'compra', animales: 10, kilos: 1500, precio_kilo: 8000, valor: 12000000 }, { cuatroPorMil: true });
    expect((await companias.leerCompania(c.id)).cuentas).toMatchObject({ animales: 10, costo: 12048000, costoPorAnimal: 1204800 });
    const venta = await mover(c, { tipo: 'venta', animales: 4, valor: 7000000 }, { comoIngreso: true });
    const { cuentas } = await companias.leerCompania(c.id);
    expect(cuentas.cuadres[0].cuadre).toMatchObject({ plante: 4819200, utilidad: 2180800, socio: 1090400, capital: 1090400 });
    expect(await total('ingresos', 'valor_total')).toBe(1090400);
    await companias.borrarMovimientoCompania(venta);
    expect((await companias.leerCompania(c.id)).cuentas.animales).toBe(10);
    expect(await contar('ingresos')).toBe(0);
  });

  test('un traslado mueve animales con su costo y se deshace desde cualquier lado', async () => {
    const [a, b] = [await crear(), await crear({ nombre: 'Lote B' })];
    await mover(a, { tipo: 'compra', animales: 10, valor: 10000000 });
    await mover(a, { tipo: 'traslado_sale', animales: 3 }, { otraCompania: b });
    expect((await companias.leerCompania(a.id)).cuentas).toMatchObject({ animales: 7, costo: 7000000 });
    const enB = (await companias.leerCompania(b.id)).cuentas;
    expect(enB).toMatchObject({ animales: 3, costo: 3000000 });
    await companias.borrarMovimientoCompania(enB.movimientos[0].id);
    expect((await companias.leerCompania(a.id)).cuentas.animales).toBe(10);
    expect((await companias.leerCompania(b.id)).cuentas.animales).toBe(0);
  });

  test('en un conteo se pueden descontar los que faltan', async () => {
    const c = await crear();
    await mover(c, { tipo: 'compra', animales: 10, valor: 10000000 });
    const conteo = await mover(c, { tipo: 'conteo', animales: 9 }, { faltantes: 1 });
    expect((await companias.leerCompania(c.id)).cuentas).toMatchObject({ animales: 9, costoPorAnimal: 1111111 });
    await companias.borrarMovimientoCompania(conteo);
    expect((await companias.leerCompania(c.id)).cuentas.animales).toBe(10);
  });
});

test('la finca de ejemplo se copia y se restaura con las mismas cuentas', async () => {
  const id = await demo.crearFincaDemo();
  const copia = JSON.parse(JSON.stringify(await respaldo.armarRespaldo(id, async () => null)));
  const nueva = await respaldo.restaurarRespaldo(copia, async () => null);
  const resumen = async (u) => {
    const r = await finca.resumenInicio(u);
    const [c] = await companias.listarCompanias(u);
    return { gastos: r.gastos, ingresos: r.ingresos, animales: r.animales, cuentas: { ...c.cuentas, movimientos: c.cuentas.movimientos.length, cuadres: c.cuentas.cuadres.map(x => x.cuadre) }, jornales: (await personas.jornalesPendientes(u)).map(j => j.saldo) };
  };
  expect(nueva).not.toBe(id);
  expect(await resumen(nueva)).toEqual(await resumen(id));
});

test('el inicio y los reportes cargan con una finca vacía', async () => {
  expect(await finca.resumenInicio(uid)).toMatchObject({ gastos: 0, ingresos: 0, animales: 0, cultivos: 0, tareas: [], meses: [] });
  expect(await finanzas.datosReporte(uid, '0000')).toMatchObject({ ingresos: 0, gastos: 0, porCategoria: [] });
  const id = await tareas.guardarTarea(uid, null, { titulo: 'Regar', fecha: hoy });
  await tareas.marcarTarea(id, 1);
  expect(await tareas.listarTareas(uid, 'completada')).toHaveLength(1);
});
