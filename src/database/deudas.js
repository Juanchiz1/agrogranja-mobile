// src/database/deudas.js
// Fiados: lo que le deben a la finca y lo que la finca debe.
// Fiar no mueve plata. El ingreso o el gasto se anota cuando se paga, para que las cuentas del mes sean las reales.
import { dbGet, dbQuery, dbRun, deleteRecord, enTransaccion, insertRecord } from './db';
import { nowISO } from '../utils/helpers';

const CON_SALDO = `SELECT d.*, d.valor - COALESCE((SELECT SUM(valor) FROM deuda_abonos WHERE deuda_id = d.id), 0) AS saldo FROM deudas d`;

export const listarDeudas = (uid) =>
  dbQuery(`${CON_SALDO} WHERE d.usuario_id = ? ORDER BY COALESCE(d.fecha_limite, '9999'), d.fecha DESC`, [uid]);

export const leerDeuda = (id) => dbGet(`${CON_SALDO} WHERE d.id = ?`, [id]);

export const listarAbonos = (deudaId) => dbQuery('SELECT * FROM deuda_abonos WHERE deuda_id = ? ORDER BY fecha DESC, id DESC', [deudaId]);

export const guardarAbono = async (deuda, { valor, fecha, enCuentas = true }) => {
  let id;
  await enTransaccion(async () => {
    const enlace = {};
    const detalle = deuda.concepto ? `: ${deuda.concepto}` : '';
    if (enCuentas && deuda.tipo === 'me_deben') {
      enlace.ingreso_id = await insertRecord('ingresos', {
        usuario_id: deuda.usuario_id, tipo: 'venta', descripcion: `Pago de ${deuda.persona}${detalle}`, valor_total: valor, fecha, comprador: deuda.persona, creado_en: nowISO(),
      });
    } else if (enCuentas) {
      enlace.gasto_id = await insertRecord('gastos', {
        usuario_id: deuda.usuario_id, categoria: deuda.categoria || 'Otro', descripcion: `Pago a ${deuda.persona}${detalle}`, valor, fecha, proveedor: deuda.persona, creado_en: nowISO(),
      });
    }
    id = await insertRecord('deuda_abonos', { deuda_id: deuda.id, usuario_id: deuda.usuario_id, valor, fecha, ...enlace });
  });
  return id;
};

export const borrarAbono = (id) => enTransaccion(async () => {
  const abono = await dbGet('SELECT * FROM deuda_abonos WHERE id = ?', [id]);
  if (!abono) return;
  await dbRun('DELETE FROM ingresos WHERE id = ?', [abono.ingreso_id]);
  await dbRun('DELETE FROM gastos WHERE id = ?', [abono.gasto_id]);
  await deleteRecord('deuda_abonos', id);
});
