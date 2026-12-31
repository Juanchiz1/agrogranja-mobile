let db, respaldo, demo;

beforeEach(async () => {
  jest.resetModules();
  db = require('../src/database/db');
  respaldo = require('../src/database/respaldo');
  demo = require('../src/database/demo');
});

const contar = async (tabla, donde = '1=1') => (await db.dbGet(`SELECT COUNT(*) AS n FROM ${tabla} WHERE ${donde}`)).n;

describe('migraciones', () => {
  test('crear dos veces no cambia nada', async () => {
    await db.initDatabase();
    await db.initDatabase();
    expect(await contar('lineas_productivas')).toBe(9);
    expect((await db.dbGet('PRAGMA user_version')).user_version).toBe(4);
  });

  test('una base vieja pierde correos y contraseñas, pero conserva las fincas', async () => {
    const vieja = db.getDB();
    await vieja.execAsync(`
      CREATE TABLE usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
        nombre_finca TEXT, departamento TEXT, municipio TEXT, telefono TEXT, foto_perfil TEXT, hectareas_total REAL,
        tipo_produccion TEXT, onboarding_completado INTEGER DEFAULT 0, creado_en TEXT, actualizado_en TEXT);
      INSERT INTO usuarios (id, nombre, email, password_hash, nombre_finca) VALUES
        (1, 'Demo', 'demo@demo.com', '123456', 'Finca demo'), (7, 'Ana', 'ana@correo.com', 'secreto', 'La Esperanza');
    `);
    await db.initDatabase();
    const columnas = (await db.dbQuery('PRAGMA table_info(usuarios)')).map(c => c.name);
    expect(columnas).not.toContain('email');
    expect(columnas).not.toContain('password_hash');
    expect(await db.dbQuery('SELECT id, nombre_finca, es_demo FROM usuarios ORDER BY id')).toEqual([
      { id: 1, nombre_finca: 'Finca demo', es_demo: 1 }, { id: 7, nombre_finca: 'La Esperanza', es_demo: 0 },
    ]);
  });
});

describe('borrar con historial', () => {
  test('se va el historial del animal y queda la plata', async () => {
    await db.initDatabase();
    const u = await db.insertRecord('usuarios', { nombre: 'Ana' });
    const vaca = await db.insertRecord('animales', { usuario_id: u, especie: 'Ganado bovino', nombre_lote: 'Mona' });
    await db.insertRecord('animal_ordenos', { usuario_id: u, animal_id: vaca, fecha: '2026-12-01', litros: 8 });
    await db.insertRecord('gastos', { usuario_id: u, animal_id: vaca, categoria: 'Veterinario', descripcion: 'Vacuna', valor: 50000, fecha: '2026-12-01' });
    await db.eliminarConHistorial('animales', vaca);
    expect(await contar('animales')).toBe(0);
    expect(await contar('animal_ordenos')).toBe(0);
    expect(await db.dbQuery('SELECT valor, animal_id FROM gastos')).toEqual([{ valor: 50000, animal_id: null }]);
  });

  test('si algo falla no queda nada a medias', async () => {
    await db.initDatabase();
    await expect(db.enTransaccion(async () => {
      await db.insertRecord('usuarios', { nombre: 'Ana' });
      throw new Error('falla');
    })).rejects.toThrow('falla');
    expect(await contar('usuarios')).toBe(0);
  });
});

describe('copia local', () => {
  const prepararFinca = async () => {
    await db.initDatabase();
    await demo.crearFincaDemo();
    const finca = await db.dbGet('SELECT * FROM usuarios');
    await db.dbRun("UPDATE animales SET foto = 'file:///fotos/vaca.jpg' WHERE id = (SELECT MIN(id) FROM animales)");
    return finca;
  };

  test('restaurar crea la misma finca con ids nuevos y relaciones correctas', async () => {
    const finca = await prepararFinca();
    const leer = async (uri) => ({ nombre: uri.split('/').pop(), base64: 'Zm90bw==' });
    // Pasa por JSON porque así viaja en el archivo
    const copia = JSON.parse(JSON.stringify(await respaldo.armarRespaldo(finca.id, leer)));
    const antes = respaldo.validarRespaldo(copia).registros;
    expect(antes).toBeGreaterThan(50);

    const nuevo = await respaldo.restaurarRespaldo(copia, async (nombre) => `file:///nuevas/${nombre}`);
    expect(nuevo).not.toBe(finca.id);
    expect(respaldo.validarRespaldo(await respaldo.armarRespaldo(nuevo)).registros).toBe(antes);
    expect(await contar('animales', `usuario_id = ${nuevo} AND foto = 'file:///nuevas/vaca.jpg'`)).toBe(1);

    // Cada abono restaurado apunta a la deuda y al ingreso de la finca nueva
    expect(await contar('deuda_abonos', `usuario_id = ${nuevo}`)).toBe(2);
    expect((await db.dbGet(`SELECT COUNT(*) AS n FROM deuda_abonos b JOIN deudas d ON d.id = b.deuda_id AND d.usuario_id = b.usuario_id
      JOIN ingresos i ON i.id = b.ingreso_id AND i.usuario_id = b.usuario_id WHERE b.usuario_id = ${nuevo}`)).n).toBe(1);

    const cruzados = await db.dbGet(`SELECT COUNT(*) AS n FROM animal_ordenos o
      LEFT JOIN animales a ON a.id = o.animal_id AND a.usuario_id = o.usuario_id WHERE a.id IS NULL`);
    expect(cruzados.n).toBe(0);
  });

  test('borrar una finca no toca las demás', async () => {
    const finca = await prepararFinca();
    const otra = await respaldo.restaurarRespaldo(await respaldo.armarRespaldo(finca.id));
    await respaldo.borrarFinca(finca.id);
    expect(await contar('usuarios')).toBe(1);
    expect(await contar('gastos', `usuario_id = ${finca.id}`)).toBe(0);
    expect(await contar('gastos', `usuario_id = ${otra}`)).toBeGreaterThan(0);
  });

  test('ignora columnas desconocidas y rechaza archivos ajenos o más nuevos', async () => {
    const finca = await prepararFinca();
    const copia = await respaldo.armarRespaldo(finca.id);
    copia.datos.gastos[0]['valor) VALUES (1); DROP TABLE gastos; --'] = 1;
    await respaldo.restaurarRespaldo(copia);
    expect(await contar('gastos')).toBeGreaterThan(0);
    await expect(respaldo.restaurarRespaldo({ a: 1 })).rejects.toThrow('no es una copia');
    expect(() => respaldo.validarRespaldo({ ...copia, formato: 99 })).toThrow('más nueva');
  });

  test('un archivo dañado no deja una finca a medias', async () => {
    const finca = await prepararFinca();
    const copia = await respaldo.armarRespaldo(finca.id);
    copia.datos.gastos[0].valor = null;
    await expect(respaldo.restaurarRespaldo(copia)).rejects.toThrow();
    expect(await contar('usuarios')).toBe(1);
  });
});
