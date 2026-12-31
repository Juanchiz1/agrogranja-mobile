// src/datos/cultivos.js
import { dbGet, dbQuery, dbRun, deleteRecord, eliminarConHistorial, enTransaccion, insertRecord, updateRecord } from '../database/db';
import { GASTO_DE_EVENTO } from './catalogos';
import { nowISO } from '../utils/fechas';

export const listarCultivos = (uid, { estado, texto } = {}) => {
  let sql = 'SELECT * FROM cultivos WHERE usuario_id=?';
  const p = [uid];
  if (estado) { sql += ' AND estado=?'; p.push(estado); }
  if (texto?.trim()) { sql += ' AND (nombre LIKE ? OR tipo LIKE ?)'; p.push(`%${texto.trim()}%`, `%${texto.trim()}%`); }
  return dbQuery(`${sql} ORDER BY creado_en DESC, id DESC`, p);
};

export const cultivosActivos = (uid) => dbQuery("SELECT id, nombre, tipo FROM cultivos WHERE usuario_id=? AND estado='activo' ORDER BY nombre", [uid]);

export const leerCultivo = (id) => dbGet('SELECT * FROM cultivos WHERE id=?', [id]);

// Ficha completa: el cultivo, sus cuentas y su historial
export const fichaCultivo = async (id) => {
  const [cultivo, eventos, cuentas] = await Promise.all([
    leerCultivo(id),
    dbQuery('SELECT * FROM cultivo_eventos WHERE cultivo_id=? ORDER BY fecha DESC, id DESC LIMIT 50', [id]),
    dbGet(`SELECT COALESCE((SELECT SUM(valor) FROM gastos WHERE cultivo_id=?),0) AS gastos,
      COALESCE((SELECT SUM(valor_total) FROM ingresos WHERE cultivo_id=?),0) AS ingresos`, [id, id]),
  ]);
  return cultivo && { cultivo, eventos, ...cuentas };
};

export const guardarCultivo = (uid, id, datos) => (id
  ? updateRecord('cultivos', id, { ...datos, actualizado_en: nowISO() })
  : insertRecord('cultivos', { ...datos, usuario_id: uid, creado_en: nowISO(), actualizado_en: nowISO() }));

export const eliminarCultivo = (id) => eliminarConHistorial('cultivos', id);

// gasto: { valor, proveedor } si costó plata
export const registrarEventoCultivo = (uid, cultivo, { tipo, titulo, descripcion, fecha }, gasto) => enTransaccion(async () => {
  const gasto_id = gasto ? await insertRecord('gastos', {
    usuario_id: uid, cultivo_id: cultivo.id, categoria: GASTO_DE_EVENTO[tipo] || 'Otro', descripcion: `${titulo}, ${cultivo.nombre}`,
    valor: gasto.valor, fecha, proveedor: gasto.proveedor || null, creado_en: nowISO(),
  }) : null;
  await insertRecord('cultivo_eventos', { usuario_id: uid, cultivo_id: cultivo.id, tipo, titulo, descripcion: descripcion || null, fecha, gasto_id, creado_en: nowISO() });
});

export const borrarEventoCultivo = (id) => enTransaccion(async () => {
  const e = await dbGet('SELECT gasto_id FROM cultivo_eventos WHERE id=?', [id]);
  await dbRun('DELETE FROM gastos WHERE id=?', [e?.gasto_id]);
  await deleteRecord('cultivo_eventos', id);
});

// ─── Cosechas ─────────────────────────────────────────────
export const listarCosechas = (uid) => dbQuery('SELECT * FROM cosechas WHERE usuario_id=? ORDER BY fecha_cosecha DESC, id DESC', [uid]);

// comoIngreso: al vender la cosecha, la plata queda anotada de una vez
export const guardarCosecha = (uid, id, datos, comoIngreso) => enTransaccion(async () => {
  const cosechaId = id ?? await insertRecord('cosechas', { ...datos, usuario_id: uid, creado_en: nowISO() });
  if (id) await updateRecord('cosechas', id, { ...datos, actualizado_en: nowISO() });
  if (!comoIngreso) return;
  await insertRecord('ingresos', {
    usuario_id: uid, tipo: 'cosecha_propia', descripcion: datos.producto, valor_total: datos.valor_estimado, cantidad: datos.cantidad, unidad: datos.unidad,
    precio_unitario: datos.precio_unitario, fecha: datos.fecha_cosecha, comprador: datos.comprador, cultivo_id: datos.cultivo_id, cosecha_id: cosechaId, creado_en: nowISO(),
  });
  await updateRecord('cosechas', cosechaId, { ingreso_creado: 1 });
});

export const eliminarCosecha = (id) => enTransaccion(async () => {
  await dbRun('DELETE FROM ingresos WHERE cosecha_id=?', [id]);
  await deleteRecord('cosechas', id);
});
