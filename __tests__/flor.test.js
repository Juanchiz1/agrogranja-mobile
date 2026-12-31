let db, demo, ctxDe, entender, registrar, responder, observar, deudas, hoy;

beforeEach(async () => {
  jest.resetModules();
  db = require('../src/database/db');
  demo = require('../src/database/demo');
  deudas = require('../src/datos/deudas');
  ctxDe = require('../src/flor/contexto').cargarContexto;
  entender = require('../src/flor/entender').entender;
  registrar = require('../src/flor/registrar');
  ({ responder, observar } = require('../src/flor/responder'));
  hoy = require('../src/utils/fechas').todayISO();
  await db.initDatabase();
});

const uno = (sql, p) => db.dbGet(sql, p);
const decir = async (uid, texto) => {
  const ctx = await ctxDe(uid);
  const r = entender(texto, ctx);
  return r.clase === 'consulta' ? responder(r, ctx) : registrar.registrar(uid, r);
};

test('cada pregunta se contesta sobre una finca vacía y sobre la de ejemplo', async () => {
  const vacia = await db.insertRecord('usuarios', { nombre: 'Ana' });
  const llena = await demo.crearFincaDemo();
  const preguntas = ['cuánto gasté este mes', 'cuánto gasté en abono', 'cuánto vendí de leche', 'cómo voy', 'qué cultivo deja más', 'cuánta leche dio esta semana', 'cuántos huevos van',
    'quién me debe', 'cuánto debo', 'qué tareas tengo', 'qué se está acabando', 'cuándo pare la vaca', 'qué vacunas tocan', 'cuántos animales tengo', 'cuánto ha llovido', 'va a llover', 'cómo está la luna', 'cuánto debo en jornales', 'cómo va la compañía'];
  for (const uid of [vacia, llena]) {
    for (const p of preguntas) {
      const r = await decir(uid, p);
      expect(r.texto).toBeTruthy();
      expect(JSON.stringify(r)).not.toMatch(/undefined|NaN|null(?!,"params")/);
    }
    expect(Array.isArray(await observar(await ctxDe(uid)))).toBe(true);
  }
});

test('registra y deshace sin dejar rastro', async () => {
  const uid = await demo.crearFincaDemo();
  const frases = [['gasté 85 mil en abono', 'gastos'], ['vendí 10 litros de leche a 2000', 'ingresos'], ['le fié 50 mil a Pedro', 'deudas'], ['Mariposa dio 8 litros', 'animal_ordenos'],
    ['recogí 21 huevos', 'avicola_postura'], ['llovió 20 mm', 'lluvias'], ['recuérdame regar mañana', 'tareas'], ['usé 20 kilos de urea', 'inventario_movimientos'], ['Carlos me abonó 70 mil', 'deuda_abonos']];
  for (const [frase, tabla] of frases) {
    const antes = (await uno(`SELECT COUNT(*) AS n FROM ${tabla}`)).n;
    const { texto, deshacer } = await decir(uid, frase);
    expect(texto).toBeTruthy();
    expect((await uno(`SELECT COUNT(*) AS n FROM ${tabla}`)).n).toBe(antes + 1);
    if (tabla === 'inventario_movimientos') expect((await uno("SELECT cantidad_actual AS c FROM inventario WHERE nombre='Urea'")).c).toBe(130);
    await deshacer();
    expect((await uno(`SELECT COUNT(*) AS n FROM ${tabla}`)).n).toBe(antes);
  }
  expect((await uno("SELECT cantidad_actual AS c FROM inventario WHERE nombre='Urea'")).c).toBe(150);
});

test('un fiado solo entra a las cuentas cuando lo pagan', async () => {
  const uid = await db.insertRecord('usuarios', { nombre: 'Ana' });
  await decir(uid, 'le fié 50 mil a Pedro por dos bultos de yuca');
  const total = async () => (await uno('SELECT COALESCE(SUM(valor_total),0) AS t FROM ingresos')).t;
  expect(await total()).toBe(0);
  await decir(uid, 'Pedro me pagó 20 mil');
  expect(await total()).toBe(20000);
  const [deuda] = await deudas.listarDeudas(uid);
  expect(deuda.saldo).toBe(30000);
  await deudas.borrarAbono((await deudas.listarAbonos(deuda.id))[0].id);
  expect(await total()).toBe(0);
});

test('no deja sacar más de lo que hay ni pagar de más', async () => {
  const uid = await demo.crearFincaDemo();
  const ctx = await ctxDe(uid);
  expect(registrar.revisar(entender('usé 500 kilos de urea', ctx))).toMatch('Solo quedan 150 kg');
  expect(registrar.revisar(entender('usé 2 bultos de urea', ctx))).toMatch('está en kg');
  expect(registrar.revisar(entender('usé 20 kilos de urea', ctx))).toBeNull();
  expect(registrar.revisar(entender('Carlos me abonó 900 mil', ctx))).toMatch('menos de lo que me dices');
});

test('avisa cuando una vaca baja la leche y calla si no hay historia', async () => {
  const { sumarDias } = require('../src/utils/fechas');
  const uid = await db.insertRecord('usuarios', { nombre: 'Ana' });
  const vaca = await db.insertRecord('animales', { usuario_id: uid, especie: 'Ganado bovino', nombre_lote: 'Mona' });
  const ordenar = (dias, litros) => db.insertRecord('animal_ordenos', { usuario_id: uid, animal_id: vaca, fecha: sumarDias(hoy, -dias), litros });
  await ordenar(1, 5); await ordenar(2, 5);
  const deLeche = async () => (await observar(await ctxDe(uid))).filter(a => a.icono === 'leche');
  expect(await deLeche()).toHaveLength(0);
  for (const d of [5, 6, 7, 8, 9]) await ordenar(d, 10);
  expect((await deLeche())[0].texto).toMatch('Mona está dando menos leche: 5 L por día, antes 10');
});

test('jornales, ventas, muertes y partos: cambian los animales y se pueden deshacer', async () => {
  const uid = await demo.crearFincaDemo();
  const foto = async () => JSON.stringify([
    await db.dbQuery('SELECT nombre_lote, estado, cantidad, COALESCE(num_partos,0) AS p FROM animales ORDER BY id'), await db.dbQuery('SELECT id, fecha_parto_real FROM animal_reproduccion ORDER BY id'),
    (await uno('SELECT COUNT(*) AS n FROM animal_eventos')).n, (await uno('SELECT COUNT(*) AS n FROM ingresos')).n, (await uno('SELECT COUNT(*) AS n FROM gastos')).n,
    await require('../src/datos/personas').jornalesPendientes(uid),
  ]);
  const antes = await foto();
  for (const [frase, sql, valor] of [
    ['José Manuel trabajó 2 días', 'SELECT SUM(total_pagar) AS v FROM persona_labores', 360000],
    ['le pagué 50 mil a José Manuel', 'SELECT SUM(valor) AS v FROM persona_pagos', 170000],
    ['vendí a Canela en 2 millones', "SELECT estado AS v FROM animales WHERE nombre_lote='Canela'", 'vendido'],
    ['se murieron 3 gallinas', "SELECT cantidad AS v FROM animales WHERE nombre_lote='Ponedoras'", 21],
    ['parió Mariposa', "SELECT COUNT(*) AS v FROM animales WHERE nombre_lote='Cría de Mariposa'", 1],
  ]) {
    const { deshacer } = await decir(uid, frase);
    expect((await uno(sql)).v).toBe(valor);
    await deshacer();
    expect(await foto()).toBe(antes);
  }
});

test('lo que se debe incluye los jornales sin pagar', async () => {
  const uid = await demo.crearFincaDemo();
  const { filas } = await decir(uid, 'cuánto debo');
  expect(filas).toContainEqual(['A José Manuel, jornales', '$120.000']);
});
