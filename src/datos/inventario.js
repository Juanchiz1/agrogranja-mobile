// src/datos/inventario.js
import { dbGet, dbQuery, dbRun, deleteRecord, eliminarConHistorial, enTransaccion, insertRecord, updateRecord } from '../database/db';
import { nowISO } from '../utils/fechas';

export const porAgotarse = (item) => item.stock_minimo > 0 && item.cantidad_actual <= item.stock_minimo;

export const listarInventario = (uid, { texto, soloBajos } = {}) => {
  let sql = 'SELECT * FROM inventario WHERE usuario_id=?';
  const p = [uid];
  if (texto?.trim()) { sql += ' AND (nombre LIKE ? OR categoria LIKE ?)'; p.push(`%${texto.trim()}%`, `%${texto.trim()}%`); }
  if (soloBajos) sql += ' AND cantidad_actual<=stock_minimo AND stock_minimo>0';
  return dbQuery(`${sql} ORDER BY categoria, nombre`, p);
};

export const leerProducto = (id) => dbGet('SELECT * FROM inventario WHERE id=?', [id]);
export const movimientosDe = (id) => dbQuery('SELECT * FROM inventario_movimientos WHERE inventario_id=? ORDER BY fecha DESC, id DESC LIMIT 30', [id]);

export const guardarProducto = (uid, id, datos) => (id
  ? updateRecord('inventario', id, { ...datos, actualizado_en: nowISO() })
  : insertRecord('inventario', { ...datos, usuario_id: uid, creado_en: nowISO(), actualizado_en: nowISO() }));

export const eliminarProducto = (id) => eliminarConHistorial('inventario', id);

// Un ajuste fija lo que se contó; entrada y salida suman o restan.
// Se puede llamar dentro de otra transacción: no abre una propia.
export const moverProducto = async (uid, id, { tipo, cantidad, motivo, fecha, precio }) => {
  const cambio = tipo === 'ajuste' ? 'cantidad_actual = ?' : 'cantidad_actual = cantidad_actual + ?';
  await dbRun(`UPDATE inventario SET ${cambio}, precio_unitario = COALESCE(?, precio_unitario), actualizado_en = ? WHERE id = ?`,
    [tipo === 'salida' ? -cantidad : cantidad, precio ?? null, nowISO(), id]);
  return insertRecord('inventario_movimientos', { usuario_id: uid, inventario_id: id, tipo, cantidad, motivo: motivo || null, fecha, creado_en: nowISO() });
};

export const registrarMovimiento = async (uid, id, datos) => {
  let movimientoId;
  await enTransaccion(async () => { movimientoId = await moverProducto(uid, id, datos); });
  return movimientoId;
};

// Deshace una entrada o salida devolviendo la cantidad. Un ajuste no se puede deshacer: no se sabe cuánto había
export const borrarMovimiento = (id) => enTransaccion(async () => {
  const m = await dbGet('SELECT * FROM inventario_movimientos WHERE id=?', [id]);
  if (!m || m.tipo === 'ajuste') return;
  await dbRun('UPDATE inventario SET cantidad_actual = cantidad_actual + ?, actualizado_en = ? WHERE id = ?', [m.tipo === 'salida' ? m.cantidad : -m.cantidad, nowISO(), m.inventario_id]);
  await deleteRecord('inventario_movimientos', id);
});
