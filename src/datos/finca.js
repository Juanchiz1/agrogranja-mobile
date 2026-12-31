// src/datos/finca.js
// La finca, lo que produce y lo que necesita atención hoy.
import { dbGet, dbQuery, dbRun, enTransaccion, insertRecord, updateRecord } from '../database/db';
import { partosEntre } from './animales';
import { listarInventario } from './inventario';
import { sumarLibro, ultimosMeses } from './finanzas';
import { tareasPendientes } from './tareas';
import { nowISO, primerDiaDelMes, sumarDias, todayISO } from '../utils/fechas';

const DIAS_AVISO_PARTO = 30;
const MESES_GRAFICA = 4;

export const leerFinca = (id) => dbGet('SELECT * FROM usuarios WHERE id=?', [id]);
export const listarFincas = () => dbQuery('SELECT id, nombre, nombre_finca FROM usuarios WHERE es_demo=0 ORDER BY actualizado_en DESC');
export const crearFinca = (datos) => insertRecord('usuarios', datos);
export const guardarFinca = (id, datos) => updateRecord('usuarios', id, { ...datos, actualizado_en: nowISO() });

// ─── Lo que produce ───────────────────────────────────────
export const lineasActivas = (uid) => dbQuery(`SELECT ul.id, ul.linea_codigo AS codigo, ul.cantidad_aprox, lp.nombre, lp.descripcion FROM usuario_lineas ul
  JOIN lineas_productivas lp ON lp.codigo=ul.linea_codigo WHERE ul.usuario_id=? AND ul.activa=1 ORDER BY lp.orden`, [uid]);

export const elegirLineas = (uid, codigos) => enTransaccion(async () => {
  for (const linea_codigo of codigos) await insertRecord('usuario_lineas', { usuario_id: uid, linea_codigo });
});

export const cambiarLinea = async (uid, codigo, activa) => {
  const { changes } = await dbRun('UPDATE usuario_lineas SET activa=?, actualizado_en=? WHERE usuario_id=? AND linea_codigo=?', [activa, nowISO(), uid, codigo]);
  if (activa && !changes) await insertRecord('usuario_lineas', { usuario_id: uid, linea_codigo: codigo });
};

// ─── Inicio ───────────────────────────────────────────────
export const resumenInicio = async (uid) => {
  const hoy = todayISO();
  const mes = [primerDiaDelMes(hoy), `${hoy.slice(0, 7)}-31`];
  const [gastos, ingresos, vencidas, bajos, tareas, partos, lineas, meses, conteos] = await Promise.all([
    sumarLibro('gastos', uid, ...mes), sumarLibro('ingresos', uid, ...mes),
    tareasPendientes(uid, '0000', sumarDias(hoy, -1)), listarInventario(uid, { soloBajos: true }), tareasPendientes(uid, hoy, hoy),
    partosEntre(uid, hoy, sumarDias(hoy, DIAS_AVISO_PARTO)), lineasActivas(uid), ultimosMeses(uid, hoy, MESES_GRAFICA),
    dbGet(`SELECT (SELECT COUNT(*) FROM cultivos WHERE usuario_id=? AND estado='activo') AS cultivos,
      (SELECT COALESCE(SUM(cantidad),0) FROM animales WHERE usuario_id=? AND estado='activo') AS animales`, [uid, uid]),
  ]);
  return { gastos, ingresos, vencidas: vencidas.length, porAgotarse: bajos.length, tareas, partos: partos.slice(0, 3), lineas, meses, ...conteos };
};

// ─── Lluvias ──────────────────────────────────────────────
export const listarLluvias = (uid, desde) => dbQuery('SELECT * FROM lluvias WHERE usuario_id=? AND fecha>=? ORDER BY fecha DESC, id DESC', [uid, desde]);
export const registrarLluvia = (uid, { mm, fecha }) => insertRecord('lluvias', { usuario_id: uid, mm, fecha, creado_en: nowISO() });
export const borrarLluvia = (id) => dbRun('DELETE FROM lluvias WHERE id=?', [id]);
