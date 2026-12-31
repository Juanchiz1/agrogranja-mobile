let db, armarAvisos, uid;
const HOY = '2026-12-30';

beforeEach(async () => {
  jest.resetModules();
  db = require('../src/database/db');
  ({ armarAvisos } = require('../src/utils/avisosAgenda'));
  await db.initDatabase();
  uid = await db.insertRecord('usuarios', { nombre: 'Ana' });
});
const tarea = (titulo, fecha, hora = null, completada = 0) => db.insertRecord('tareas', { usuario_id: uid, titulo, fecha, hora, completada });
const avisos = (h = 9) => armarAvisos(uid, HOY, new Date(2026, 11, 30, h), '06:00');

test('las tareas con hora suenan a su hora y las demás van en el resumen del día', async () => {
  await tarea('Vacunar', '2026-12-31', '08:00');
  await tarea('Regar', '2026-12-31');
  await tarea('Podar', '2026-12-31');
  const lista = await avisos();
  expect(lista.map(a => [a.fecha.getDate(), a.fecha.getHours(), a.titulo])).toEqual([[31, 6, 'Hoy hay 2 cosas en la finca'], [31, 8, 'Vacunar']]);
  expect(lista[0].cuerpo).toBe('Regar · Podar');
});

test('no avisa de lo que ya pasó, lo hecho ni lo muy lejano', async () => {
  await tarea('Pasó', HOY, '07:00');
  await tarea('Hecha', '2026-12-31', '07:00', 1);
  await tarea('Lejana', '2027-03-01', '07:00');
  expect(await avisos()).toHaveLength(0);
});

test('un fiado pagado deja de avisar', async () => {
  const deuda = await db.insertRecord('deudas', { usuario_id: uid, tipo: 'me_deben', persona: 'Pedro', valor: 50000, fecha: HOY, fecha_limite: '2027-01-02' });
  expect((await avisos())[0].cuerpo).toBe('Pedro te paga $50.000');
  await db.insertRecord('deuda_abonos', { usuario_id: uid, deuda_id: deuda, valor: 50000, fecha: HOY });
  expect(await avisos()).toHaveLength(0);
});
