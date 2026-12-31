// src/database/db.js
// Conexión a SQLite y funciones de consulta. Todo se guarda en el celular.
import * as SQLite from 'expo-sqlite';
import { migrar } from './esquema';

let _db = null;

export const getDB = () => {
  if (!_db) _db = SQLite.openDatabaseSync('agrogranja.db');
  return _db;
};

// SQLite no acepta undefined ni booleanos
const limpiar = (valores) => valores.map(v => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v));

export const dbRun = (sql, params = []) => getDB().runAsync(sql, limpiar(params));

export const dbQuery = (sql, params = []) => getDB().getAllAsync(sql, limpiar(params));

export const dbGet = (sql, params = []) => getDB().getFirstAsync(sql, limpiar(params));

export const insertRecord = async (tabla, datos) => {
  const columnas = Object.keys(datos);
  const { lastInsertRowId } = await dbRun(
    `INSERT INTO ${tabla} (${columnas.join(', ')}) VALUES (${columnas.map(() => '?').join(', ')})`,
    Object.values(datos)
  );
  return lastInsertRowId;
};

export const updateRecord = (tabla, id, datos) =>
  dbRun(
    `UPDATE ${tabla} SET ${Object.keys(datos).map(k => `${k} = ?`).join(', ')} WHERE id = ?`,
    [...Object.values(datos), id]
  );

export const deleteRecord = (tabla, id) => dbRun(`DELETE FROM ${tabla} WHERE id = ?`, [id]);

// Al borrar un animal, cultivo, persona o producto se va también su historial.
// Los gastos, ingresos y cosechas se conservan sin la relación: son plata que sí se movió.
const DEPENDIENTES = {
  cultivos: { borrar: [['cultivo_eventos', 'cultivo_id']], soltar: [['gastos', 'cultivo_id'], ['ingresos', 'cultivo_id'], ['cosechas', 'cultivo_id'], ['tareas', 'cultivo_id']] },
  animales: {
    borrar: [['animal_eventos', 'animal_id'], ['animal_pesos', 'animal_id'], ['animal_ordenos', 'animal_id'], ['animal_lactancia', 'animal_id'],
      ['animal_reproduccion', 'animal_id'], ['avicola_postura', 'animal_id'], ['porcicola_camadas', 'cerda_id']],
    soltar: [['gastos', 'animal_id'], ['ingresos', 'animal_id'], ['tareas', 'animal_id']],
  },
  personas: { borrar: [['persona_labores', 'persona_id'], ['persona_pagos', 'persona_id']], soltar: [['gastos', 'persona_id'], ['ingresos', 'persona_id'], ['deudas', 'persona_id']] },
  inventario: { borrar: [['inventario_movimientos', 'inventario_id']], soltar: [] },
  deudas: { borrar: [['deuda_abonos', 'deuda_id']], soltar: [] },
  companias: { borrar: [['compania_movimientos', 'compania_id']], soltar: [['compania_movimientos', 'otra_compania_id']] },
};

export const eliminarConHistorial = (tabla, id) => enTransaccion(async () => {
  const { borrar, soltar } = DEPENDIENTES[tabla];
  for (const [hija, columna] of borrar) await dbRun(`DELETE FROM ${hija} WHERE ${columna} = ?`, [id]);
  for (const [hija, columna] of soltar) await dbRun(`UPDATE ${hija} SET ${columna} = NULL WHERE ${columna} = ?`, [id]);
  await deleteRecord(tabla, id);
});

// Si algo falla adentro, no queda nada a medias
export const enTransaccion = (tarea) => getDB().withTransactionAsync(tarea);

export const initDatabase = () => migrar(getDB());
