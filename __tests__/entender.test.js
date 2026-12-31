import { continuar, entender } from '../src/flor/entender';
import { extraerFecha, extraerHora, extraerNumeros, extraerPeriodo, normalizar } from '../src/flor/texto';

// Miércoles 30 de diciembre de 2026
const ctx = {
  hoy: '2026-12-30', hora: 9,
  animales: [{ id: 1, especie: 'Ganado bovino', nombre_lote: 'Mariposa', cantidad: 1 }, { id: 2, especie: 'Ganado bovino', nombre_lote: 'Lucero', cantidad: 1 },
    { id: 3, especie: 'Gallinas', nombre_lote: 'Ponedoras', cantidad: 24 }],
  cultivos: [{ id: 10, nombre: 'Maíz amarillo, lote 1', tipo: 'Maíz' }, { id: 11, nombre: 'Yuca, lote 2', tipo: 'Yuca' }],
  inventario: [{ id: 20, nombre: 'Urea', unidad: 'kg', cantidad_actual: 150 }],
  personas: [{ id: 30, nombre: 'José Manuel', valor_jornal: 60000 }, { id: 31, nombre: 'Tienda Don Rubén' }],
  deudas: [{ id: 40, tipo: 'me_deben', persona: 'Carlos Pérez', saldo: 170000 }, { id: 41, tipo: 'debo', persona: 'Agroveterinaria', saldo: 80000 }],
  jornales: [], companias: [{ id: 50, nombre: 'Novillos de El Totumo' }],
  categorias: ['Fertilizantes', 'Mano de obra', 'Transporte', 'Otro'],
};
const leer = (t) => entender(t, ctx);

describe('números hablados y escritos', () => {
  test.each([
    ['85 mil', 85000], ['$85.000', 85000], ['ochenta y cinco mil pesos', 85000], ['ciento veinte mil', 120000], ['mil pesos', 1000],
    ['un millón doscientos', 1200000], ['1 millón 200 mil', 1200000], ['dos millones y medio', 2500000], ['millón y medio', null], ['treinta lucas', 30000],
    ['ochenta mil quinientos', 80500], ['doscientos cincuenta mil', 250000], ['1.250.000', 1250000], ['40k', 40000],
  ])('%s', (texto, valor) => expect(extraerNumeros(normalizar(texto))[0]?.valor ?? null).toBe(valor));

  test('cantidad con unidad y media', () => {
    expect(extraerNumeros('ocho litros y medio')[0]).toMatchObject({ valor: 8.5, unidad: 'litros' });
    expect(extraerNumeros('medio bulto')[0]).toMatchObject({ valor: 0.5, unidad: 'bulto' });
  });
});

describe('fechas', () => {
  test.each([
    ['ayer', false, '2026-12-29'], ['antier', false, '2026-12-28'], ['hace tres dias', false, '2026-12-27'], ['el lunes', false, '2026-12-28'], ['el lunes', true, '2027-01-04'],
    ['el miercoles', true, '2027-01-06'], ['manana', true, '2026-12-31'], ['pasado manana', true, '2027-01-01'], ['el 15', false, '2026-12-15'], ['el 15', true, '2027-01-15'],
    ['el 5 de enero', true, '2027-01-05'], ['20 de noviembre', false, '2026-11-20'], ['el 31 de febrero', true, null], ['en la manana', true, null],
  ])('%s (futuro: %s)', (texto, futuro, fecha) => expect(extraerFecha(texto, ctx.hoy, futuro)?.fecha ?? null).toBe(fecha));

  test.each([['a las 6', '06:00'], ['a las 3', '15:00'], ['a las 3 de la manana', '03:00'], ['a las seis y media de la tarde', '18:30'], ['a la 1:15', '13:15'], ['al mediodia', '12:00'], ['a las 8 pm', '20:00'], ['a las 45', null]])(
    '%s', (texto, hora) => expect(extraerHora(texto)?.hora ?? null).toBe(hora));

  test.each([
    ['este mes', '2026-12-01', '2026-12-30'], ['el mes pasado', '2026-11-01', '2026-11-30'], ['esta semana', '2026-12-28', '2026-12-30'], ['la semana pasada', '2026-12-21', '2026-12-27'],
    ['en marzo', '2026-03-01', '2026-03-31'], ['ultimos 3 meses', '2026-10-01', '2026-12-30'], ['este ano', '2026-01-01', '2026-12-30'], ['ayer', '2026-12-29', '2026-12-29'],
  ])('período: %s', (texto, desde, hasta) => expect(extraerPeriodo(texto, ctx.hoy)).toMatchObject({ desde, hasta }));
});

describe('registrar hablando', () => {
  test.each([
    ['Gasté 85 mil en abono', 'gasto', { valor: 85000, categoria: 'Fertilizantes', descripcion: 'Abono', fecha: '2026-12-30' }],
    ['compré 2 bultos de urea por 236.000 para el maíz', 'gasto', { valor: 236000, categoria: 'Fertilizantes', cantidad: 2, unidad: 'bultos', cultivo_id: 10 }],
    ['Compré tres bultos de concentrado a 95 mil cada uno', 'gasto', { valor: 285000, cantidad: 3, categoria: 'Alimento animal' }],
    ['ayer pagué 120 mil a José Manuel por la limpieza', 'gasto', { valor: 120000, categoria: 'Mano de obra', fecha: '2026-12-29' }],
    ['pagué la luz, 74.500', 'gasto', { valor: 74500, categoria: 'Servicios' }],
    ['gasté 30 en gasolina', 'gasto', { valor: 30000, categoria: 'Combustible' }],
    ['60 mil de flete', 'gasto', { valor: 60000, categoria: 'Transporte' }],
    ['compré medicina para la vaca enferma, 45 mil', 'gasto', { valor: 45000, categoria: 'Medicamentos animales' }],
    ['Vendí 10 litros de leche a 2.000', 'ingreso', { valor: 20000, cantidad: 10, tipo: 'produccion_animal', descripcion: '10 litros de leche' }],
    ['vendí un ternero en un millón doscientos mil', 'ingreso', { valor: 1200000, tipo: 'animal' }],
    ['vendí 350 kilos de yuca a 1200 el kilo a la Tienda Don Rubén', 'ingreso', { valor: 420000, tipo: 'cosecha_propia', cultivo_id: 11, comprador: 'Tienda Don Rubén' }],
    ['Le fié 50 mil a Carlos por dos bultos de yuca', 'deuda', { tipo: 'me_deben', persona: 'Carlos', valor: 50000, concepto: 'Dos bultos de yuca' }],
    ['Doña Rosa me debe 36 mil de huevos', 'deuda', { tipo: 'me_deben', persona: 'Doña Rosa', valor: 36000, concepto: 'Huevos' }],
    ['le vendí 2 bultos de yuca fiados a Pedro por 80 mil', 'deuda', { tipo: 'me_deben', persona: 'Pedro', valor: 80000, concepto: '2 bultos de yuca' }],
    ['Pedro me pagó 50 mil', 'ingreso', { valor: 50000, descripcion: 'Pago de Pedro' }],
    ['hoy recogimos 18 huevos y se rompieron 2', 'huevos', { huevos: 18, rotos: 2 }],
    ['9 litros Mariposa', 'ordeno', { animal_id: 1, litros: 9 }],
    ['le debo 80 mil a la ferretería', 'deuda', { tipo: 'debo', persona: 'Ferretería', valor: 80000 }],
    ['Carlos me abonó 70 mil', 'abono', { deuda_id: 40, valor: 70000 }],
    ['le pagué 80 mil a la agroveterinaria', 'abono', { deuda_id: 41, valor: 80000 }],
    ['Mariposa dio 8 litros y medio', 'ordeno', { animal_id: 1, litros: 8.5, sesion: 'am' }],
    ['ordeñé 7,5 litros de Lucero en la tarde', 'ordeno', { animal_id: 2, litros: 7.5, sesion: 'pm' }],
    ['recogí 21 huevos', 'huevos', { huevos: 21, animal_id: 3 }],
    ['recogí dos cubetas', 'huevos', { huevos: 60 }],
    ['Mariposa pesó 410 kilos', 'peso', { animal_id: 1, peso: 410 }],
    ['llovió 20 milímetros anoche', 'lluvia', { mm: 20, fecha: '2026-12-29' }],
    ['usé 20 kilos de urea', 'uso', { inventario_id: 20, cantidad: 20 }],
    ['gasté 20 kilos de urea', 'uso', { inventario_id: 20, cantidad: 20 }],
    ['Recuérdame vacunar el ganado mañana a las 6 de la mañana', 'tarea', { titulo: 'Vacunar el ganado', fecha: '2026-12-31', hora: '06:00', tipo: 'vacunacion' }],
    ['tengo que regar el maíz el viernes', 'tarea', { titulo: 'Regar el maíz', fecha: '2027-01-01', tipo: 'riego', cultivo_id: 10 }],
  ])('%s', (texto, clase, datos) => {
    const r = leer(texto);
    expect(r.clase).toBe(clase);
    expect(r.datos).toMatchObject(datos);
    expect(r.falta || null).toBeNull();
  });

  test.each([
    ['compré abono', 'gasto', 'valor'], ['gasté 40 mil', 'gasto', 'categoria'], ['vendí una vaca', 'ingreso', 'valor'], ['ordeñé 8 litros', 'ordeno', 'animal'], ['ordeñé 12 litros de Mariposa y Lucero', 'ordeno', 'animal'],
    ['Carlos me pagó', 'abono', 'valor'], ['llovió', 'lluvia', 'mm'], ['fié 20 mil', 'deuda', 'persona'],
  ])('pregunta lo que falta: %s', (texto, clase, falta) => expect(leer(texto)).toMatchObject({ clase, falta }));
});

describe('preguntas', () => {
  test.each([
    ['¿Cuánto gasté este mes?', 'gastos'], ['cuanto he gastado en abono', 'gastos'], ['¿En qué gasto más?', 'gastos'], ['cuánto me queda', 'balance'], ['¿Cómo voy?', 'balance'],
    ['cuánto gané en noviembre', 'balance'], ['¿Cuánto vendí de leche?', 'ingresos'], ['cuánta leche dio Mariposa esta semana', 'leche'], ['cuántos huevos van', 'huevos'],
    ['¿Quién me debe?', 'deudas'], ['cuánto debo', 'deudas'], ['qué tareas tengo hoy', 'tareas'], ['qué tengo que hacer hoy', 'tareas'], ['tareas de hoy', 'tareas'], ['cuánta urea queda', 'inventario'],
    ['qué se está acabando', 'inventario'], ['¿Qué cultivo deja más?', 'cultivos'], ['cuándo pare Mariposa', 'partos'], ['cuántas vacas tengo', 'animales'], ['¿cómo está la luna?', 'luna'],
    ['¿va a llover mañana?', 'pronostico'], ['cuánto ha llovido', 'lluvia'], ['qué vacunas tocan', 'vacunas'],
  ])('%s', (texto, tema) => expect(leer(texto)).toMatchObject({ clase: 'consulta', tema }));

  test('no da dosis ni diagnósticos', () => {
    for (const t of ['¿Qué dosis de ivermectina le pongo?', 'la vaca está enferma', 'Mariposa no quiere comer', 'cuánta ivermectina le doy a la vaca']) expect(leer(t).clase).toBe('salud');
  });

  test('una muerte o un nacimiento no se responde con un conteo', () => {
    expect(leer('murió una gallina')).toMatchObject({ clase: 'muerte', datos: { animal_id: 3, cuantos: 1 } });
    expect(leer('se me murió un caballo')).toMatchObject({ clase: 'suceso', que: 'muerte' });
    expect(leer('nació un ternero')).toMatchObject({ clase: 'suceso', que: 'nacimiento' });
    expect(leer('elimina el último gasto').clase).toBe('editar');
    expect(leer('precio del ganado').clase).toBe('nada');
    expect(leer('cuánto me debe Carlos')).toMatchObject({ tema: 'deudas', persona: 'Carlos Pérez' });
  });

  test('admite que no entendió', () => {
    for (const t of ['asdfgh', '¿quién ganó el partido?', '']) expect(leer(t).clase).toBe('nada');
    expect(leer('hola flor').clase).toBe('saludo');
  });
});

describe('seguir la conversación', () => {
  const seguir = (texto, p) => continuar(texto, p, ctx);
  test('completa lo que faltaba', () => {
    expect(seguir('45 mil', leer('compré abono')).pendiente).toMatchObject({ falta: null, datos: { valor: 45000 } });
    expect(seguir('transporte', leer('gasté 40 mil')).pendiente.datos.categoria).toBe('Transporte');
    expect(seguir('Mariposa', leer('ordeñé 8 litros')).pendiente).toMatchObject({ falta: null, datos: { animal_id: 1, litros: 8 } });
    expect(seguir('a pedro gómez', { clase: 'deuda', datos: { valor: 20000 }, falta: 'persona' }).pendiente.datos.persona).toBe('Pedro Gómez');
  });
  test('corrige, confirma y cancela', () => {
    const p = leer('gasté 85 mil en abono');
    expect(seguir('no, fueron 90 mil', p).pendiente.datos.valor).toBe(90000);
    expect(seguir('fue ayer', p).pendiente.datos.fecha).toBe('2026-12-29');
    expect(seguir('sí', p).confirmar).toBe(true);
    expect(seguir('no', p).cancelar).toBe(true);
  });
  test('un tema nuevo no se mezcla con lo pendiente', () => {
    const p = leer('compré abono');
    expect(seguir('¿cuánto me queda?', p)).toBeNull();
    expect(seguir('vendí leche por 30 mil', p)).toBeNull();
  });
});

describe('jornales, ventas de animales y partos', () => {
  test.each([
    ['José Manuel trabajó 3 días a 70 mil limpiando el potrero', 'labor', { persona_id: 30, dias: 3, jornal: 70000, descripcion: 'Limpiando el potrero', fecha: '2026-12-30' }],
    ['ayer José Manuel trabajó medio día', 'labor', { dias: 0.5, jornal: 60000, fecha: '2026-12-29' }],
    ['José trabajó hoy', 'labor', { dias: 1, jornal: 60000 }],
    ['vendí a Mariposa en 3 millones', 'venta', { animal_id: 1, cuantos: 1, valor: 3000000 }],
    ['vendí 5 Ponedoras a 30 mil cada una', 'venta', { animal_id: 3, cuantos: 5, cantidad: 24, valor: 150000 }],
    ['vendí un ternero de Mariposa en 900 mil', 'ingreso', { tipo: 'animal', valor: 900000 }],
    ['vendí 10 litros de leche de Mariposa a 2000', 'ingreso', { tipo: 'produccion_animal' }],
    ['se murieron 2 gallinas', 'muerte', { animal_id: 3, cuantos: 2 }],
    ['se me murió Lucero', 'muerte', { animal_id: 2, cuantos: 1 }],
    ['parió Mariposa', 'parto', { animal_id: 1, vivas: 1 }],
    ['ayer Lucero parió 2 terneros', 'parto', { animal_id: 2, vivas: 2, fecha: '2026-12-29' }],
  ])('%s', (texto, clase, datos) => expect(leer(texto)).toMatchObject({ clase, datos }));

  test('con jornales pendientes, pagarle al trabajador los descuenta', () => {
    const conDeuda = { ...ctx, jornales: [{ id: 30, nombre: 'José Manuel', saldo: 180000 }] };
    expect(entender('le pagué 100 mil a José Manuel', conDeuda)).toMatchObject({ clase: 'pago', datos: { persona_id: 30, valor: 100000, saldo: 180000 } });
    expect(entender('le pagué a José Manuel', conDeuda)).toMatchObject({ clase: 'pago', datos: { valor: 180000 } });
    expect(entender('cuánto le debo a José Manuel', conDeuda)).toMatchObject({ clase: 'consulta', tema: 'deudas', persona: 'José Manuel' });
  });

  test('pregunta cuántas crías parió la cerda', () => {
    const conCerda = { ...ctx, animales: [{ id: 9, especie: 'Cerdos', nombre_lote: 'Pancha', cantidad: 1 }] };
    const r = entender('parió la Pancha', conCerda);
    expect(r).toMatchObject({ clase: 'parto', falta: 'vivas' });
    expect(continuar('nueve', r, conCerda).pendiente).toMatchObject({ falta: null, datos: { vivas: 9 } });
  });

  test('compañías', () => {
    expect(leer('cómo va la compañía con Ramiro')).toMatchObject({ tema: 'companias', compania: null });
    expect(leer('cuántos animales hay en El Totumo')).toMatchObject({ tema: 'companias', compania: { id: 50 } });
  });
});
