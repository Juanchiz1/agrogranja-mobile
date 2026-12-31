// SQLite real de Node con la misma forma que usa la app, para probar consultas y migraciones
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

const adaptar = (db) => ({
  execAsync: async (sql) => { db.exec(sql); },
  runAsync: async (sql, params = []) => {
    const r = db.prepare(sql).run(...params);
    return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
  },
  getAllAsync: async (sql, params = []) => db.prepare(sql).all(...params).map(f => ({ ...f })),
  getFirstAsync: async (sql, params = []) => {
    const fila = db.prepare(sql).get(...params);
    return fila ? { ...fila } : null;
  },
  withTransactionAsync: async (tarea) => {
    db.exec('BEGIN');
    try { await tarea(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
  },
});

module.exports = { openDatabaseSync: () => adaptar(new DatabaseSync(':memory:')) };
