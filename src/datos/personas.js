// src/datos/personas.js
// Contactos, jornales y pagos.
import { dbGet, dbQuery, dbRun, deleteRecord, eliminarConHistorial, enTransaccion, insertRecord, updateRecord } from '../database/db';
import { HORAS_JORNAL } from './catalogos';
import { nowISO } from '../utils/fechas';

export const listarPersonas = (uid, { tipo, texto } = {}) => {
  let sql = 'SELECT * FROM personas WHERE usuario_id=?';
  const p = [uid];
  if (tipo) { sql += ' AND tipo=?'; p.push(tipo); }
  if (texto?.trim()) { sql += ' AND (nombre LIKE ? OR telefono LIKE ?)'; p.push(`%${texto.trim()}%`, `%${texto.trim()}%`); }
  return dbQuery(`${sql} ORDER BY favorito DESC, nombre`, p);
};

export const leerPersona = (id) => dbGet('SELECT * FROM personas WHERE id=?', [id]);

const SALDO = `COALESCE((SELECT SUM(total_pagar) FROM persona_labores WHERE persona_id=p.id),0) - COALESCE((SELECT SUM(valor) FROM persona_pagos WHERE persona_id=p.id),0)`;

export const fichaPersona = async (id) => {
  const [persona, labores, pagos, totales] = await Promise.all([
    leerPersona(id),
    dbQuery('SELECT * FROM persona_labores WHERE persona_id=? ORDER BY fecha DESC, id DESC LIMIT 50', [id]),
    dbQuery('SELECT * FROM persona_pagos WHERE persona_id=? ORDER BY fecha DESC, id DESC LIMIT 50', [id]),
    dbGet(`SELECT COALESCE((SELECT SUM(valor) FROM persona_pagos WHERE persona_id=p.id),0) AS pagado, ${SALDO} AS saldo FROM personas p WHERE p.id=?`, [id]),
  ]);
  return persona && { persona, labores, pagos, ...totales };
};

// Jornales trabajados que falta pagar
export const jornalesPendientes = (uid) => dbQuery(`SELECT * FROM (SELECT p.id, p.nombre, ${SALDO} AS saldo FROM personas p WHERE p.usuario_id=?) WHERE saldo>0 ORDER BY saldo DESC`, [uid]);

export const guardarPersona = (uid, id, datos) => (id
  ? updateRecord('personas', id, { ...datos, actualizado_en: nowISO() })
  : insertRecord('personas', { ...datos, usuario_id: uid, creado_en: nowISO(), actualizado_en: nowISO() }));

export const eliminarPersona = (id) => eliminarConHistorial('personas', id);

// Lo que vale una labor: jornal proporcional a las horas
export const valorLabor = (jornal, horas) => (jornal > 0 ? Math.round((jornal * (horas > 0 ? horas : HORAS_JORNAL)) / HORAS_JORNAL) : null);

export const registrarLabor = (uid, personaId, { descripcion, fecha, horas, jornal, total }) => insertRecord('persona_labores', {
  usuario_id: uid, persona_id: personaId, descripcion, fecha, horas: horas ?? null, valor_dia: jornal ?? null, total_pagar: total ?? valorLabor(jornal, horas), creado_en: nowISO(),
});
export const borrarLabor = (id) => deleteRecord('persona_labores', id);

export const registrarPago = async (uid, persona, { concepto, valor, fecha, metodo = 'efectivo' }) => {
  let id;
  await enTransaccion(async () => {
    const gasto_id = await insertRecord('gastos', {
      usuario_id: uid, persona_id: persona.id, categoria: 'Mano de obra', descripcion: `Pago a ${persona.nombre}: ${concepto}`, valor, fecha, proveedor: persona.nombre, creado_en: nowISO(),
    });
    id = await insertRecord('persona_pagos', { usuario_id: uid, persona_id: persona.id, concepto, valor, fecha, metodo_pago: metodo, gasto_id, creado_en: nowISO() });
  });
  return id;
};
export const borrarPago = (id) => enTransaccion(async () => {
  const p = await dbGet('SELECT gasto_id FROM persona_pagos WHERE id=?', [id]);
  await dbRun('DELETE FROM gastos WHERE id=?', [p?.gasto_id]);
  await deleteRecord('persona_pagos', id);
});
