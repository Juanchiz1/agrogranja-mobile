// src/datos/tareas.js
import { dbQuery, deleteRecord, insertRecord, updateRecord } from '../database/db';
import { nowISO } from '../utils/fechas';

// estado: 'pendiente', 'completada' o nada para todas
export const listarTareas = (uid, estado) => dbQuery(
  `SELECT * FROM tareas WHERE usuario_id=? ${estado ? `AND completada=${estado === 'completada' ? 1 : 0}` : ''} ORDER BY fecha ${estado === 'completada' ? 'DESC' : ''}, hora IS NULL, hora`, [uid]);

export const tareasPendientes = (uid, desde, hasta) =>
  dbQuery('SELECT * FROM tareas WHERE usuario_id=? AND completada=0 AND fecha BETWEEN ? AND ? ORDER BY fecha, hora IS NULL, hora', [uid, desde, hasta]);

export const guardarTarea = (uid, id, datos) => (id
  ? updateRecord('tareas', id, { ...datos, actualizado_en: nowISO() })
  : insertRecord('tareas', { prioridad: 'media', tipo: 'otro', ...datos, usuario_id: uid, completada: 0, creado_en: nowISO(), actualizado_en: nowISO() }));

export const marcarTarea = (id, hecha) => updateRecord('tareas', id, { completada: hecha, fecha_completada: hecha ? nowISO() : null, actualizado_en: nowISO() });

export const eliminarTarea = (id) => deleteRecord('tareas', id);
