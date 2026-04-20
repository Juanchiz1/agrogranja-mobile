// src/database/db.js
import * as SQLite from 'expo-sqlite';

let _db = null;

export const getDB = async () => {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('agrogranja.db');
  await _db.execAsync('PRAGMA journal_mode = WAL;');
  await _db.execAsync('PRAGMA foreign_keys = ON;');
  return _db;
};

// ─── Inicialización completa ──────────────────────────────
export const initDatabase = async () => {
  const db = await getDB();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      nombre_finca TEXT,
      departamento TEXT,
      municipio TEXT,
      telefono TEXT,
      foto_perfil TEXT,
      foto_finca TEXT,
      hectareas_total REAL,
      tipo_produccion TEXT,
      descripcion_finca TEXT,
      latitud REAL,
      longitud REAL,
      moneda TEXT DEFAULT 'COP',
      tema TEXT DEFAULT 'auto',
      onboarding_completado INTEGER DEFAULT 0,
      activo INTEGER DEFAULT 1,
      api_token TEXT,
      servidor_url TEXT DEFAULT 'http://192.168.1.100:8000',
      creado_en TEXT DEFAULT (datetime('now','localtime')),
      actualizado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS cultivos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      tipo TEXT NOT NULL,
      nombre TEXT NOT NULL,
      fecha_siembra TEXT NOT NULL,
      area REAL,
      unidad TEXT DEFAULT 'hectareas',
      estado TEXT DEFAULT 'activo',
      notas TEXT,
      imagen TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime')),
      actualizado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS cultivo_eventos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cultivo_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      tipo TEXT DEFAULT 'nota',
      titulo TEXT NOT NULL,
      descripcion TEXT,
      foto_ruta TEXT,
      fecha TEXT NOT NULL,
      persona_id INTEGER,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS cultivo_fotos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cultivo_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      ruta TEXT NOT NULL,
      titulo TEXT,
      descripcion TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS animales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      especie TEXT NOT NULL,
      nombre_lote TEXT,
      cantidad INTEGER DEFAULT 1,
      fecha_ingreso TEXT,
      estado TEXT DEFAULT 'activo',
      peso_promedio REAL,
      unidad_peso TEXT DEFAULT 'kg',
      notas TEXT,
      foto TEXT,
      ubicacion TEXT,
      fecha_nacimiento TEXT,
      fecha_sacrificio TEXT,
      fecha_venta TEXT,
      valor_venta REAL,
      precio_kilo REAL,
      precio_unidad REAL,
      vende_por_kilo INTEGER DEFAULT 1,
      propietario TEXT,
      favorito INTEGER DEFAULT 0,
      atencion_especial INTEGER DEFAULT 0,
      atencion_motivo TEXT,
      etapa_vida TEXT DEFAULT 'adulto',
      produccion TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime')),
      actualizado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS animal_eventos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      animal_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      tipo TEXT DEFAULT 'nota',
      titulo TEXT NOT NULL,
      descripcion TEXT,
      foto_ruta TEXT,
      fecha TEXT NOT NULL,
      dosis TEXT,
      proxima_dosis TEXT,
      persona_id INTEGER,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS animal_fotos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      animal_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      ruta TEXT NOT NULL,
      titulo TEXT,
      descripcion TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS animal_pesos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      animal_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      peso REAL NOT NULL,
      unidad TEXT DEFAULT 'kg',
      fecha TEXT NOT NULL,
      notas TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS animal_produccion (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      animal_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      fecha TEXT NOT NULL,
      tipo_produccion TEXT NOT NULL,
      cantidad REAL NOT NULL,
      unidad TEXT NOT NULL,
      precio_unitario REAL,
      valor_total REAL,
      vendido INTEGER DEFAULT 0,
      comprador TEXT,
      notas TEXT,
      ingreso_creado INTEGER DEFAULT 0,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS cosechas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      cultivo_id INTEGER,
      producto TEXT NOT NULL,
      cantidad REAL NOT NULL,
      unidad TEXT NOT NULL,
      precio_unitario REAL,
      valor_estimado REAL,
      fecha_cosecha TEXT NOT NULL,
      calidad TEXT DEFAULT 'buena',
      destino TEXT,
      comprador TEXT,
      cliente_id INTEGER,
      ingreso_creado INTEGER DEFAULT 0,
      observaciones TEXT,
      foto TEXT,
      merma_porcentaje REAL,
      almacen_ubicacion TEXT,
      almacen_hasta TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime')),
      actualizado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS gastos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      cultivo_id INTEGER,
      animal_id INTEGER,
      persona_id INTEGER,
      cosecha_id INTEGER,
      tarea_id INTEGER,
      categoria TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      cantidad REAL,
      unidad_cantidad TEXT,
      valor REAL NOT NULL,
      fecha TEXT NOT NULL,
      proveedor TEXT,
      proveedor_id INTEGER,
      factura_numero TEXT,
      notas TEXT,
      foto_factura TEXT,
      es_recurrente INTEGER DEFAULT 0,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS gastos_recurrentes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      categoria TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      valor REAL NOT NULL,
      proveedor TEXT,
      cultivo_id INTEGER,
      animal_id INTEGER,
      frecuencia TEXT DEFAULT 'mensual',
      dia_del_mes INTEGER DEFAULT 1,
      activo INTEGER DEFAULT 1,
      ultimo_generado TEXT,
      proximo_vencimiento TEXT,
      notas TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime')),
      actualizado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS ingresos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      cultivo_id INTEGER,
      animal_id INTEGER,
      cosecha_id INTEGER,
      tipo TEXT DEFAULT 'venta',
      descripcion TEXT NOT NULL,
      cantidad REAL,
      unidad TEXT,
      precio_unitario REAL,
      valor_total REAL NOT NULL,
      fecha TEXT NOT NULL,
      comprador TEXT,
      cliente_id INTEGER,
      persona_id INTEGER,
      notas TEXT,
      foto_soporte TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS inventario (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      nombre TEXT NOT NULL,
      categoria TEXT NOT NULL,
      cantidad_actual REAL NOT NULL DEFAULT 0,
      stock_minimo REAL NOT NULL DEFAULT 0,
      unidad TEXT NOT NULL,
      precio_unitario REAL,
      proveedor TEXT,
      fecha_vencimiento TEXT,
      notas TEXT,
      foto TEXT,
      ubicacion TEXT,
      uso_principal TEXT DEFAULT 'cultivo',
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime')),
      actualizado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS inventario_movimientos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inventario_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      cultivo_id INTEGER,
      animal_id INTEGER,
      persona_id INTEGER,
      tipo TEXT NOT NULL,
      cantidad REAL NOT NULL,
      motivo TEXT,
      notas TEXT,
      fecha TEXT NOT NULL,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS personas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      tipo TEXT DEFAULT 'contacto',
      nombre TEXT NOT NULL,
      telefono TEXT,
      email TEXT,
      documento TEXT,
      direccion TEXT,
      foto TEXT,
      cargo TEXT,
      tipo_contrato TEXT,
      valor_jornal REAL,
      valor_mensual REAL,
      fecha_ingreso TEXT,
      labores TEXT,
      activo INTEGER DEFAULT 1,
      notas TEXT,
      favorito INTEGER DEFAULT 0,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime')),
      actualizado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS persona_labores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      persona_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      fecha TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      cultivo_id INTEGER,
      animal_id INTEGER,
      horas REAL,
      insumos_usados TEXT,
      notas TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS persona_pagos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      persona_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      tipo_pago TEXT DEFAULT 'jornal',
      dias REAL,
      valor REAL NOT NULL,
      fecha TEXT NOT NULL,
      cultivo_id INTEGER,
      animal_id INTEGER,
      concepto TEXT,
      notas TEXT,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      cultivo_id INTEGER,
      animal_id INTEGER,
      titulo TEXT NOT NULL,
      tipo TEXT DEFAULT 'otro',
      fecha TEXT NOT NULL,
      hora TEXT,
      completada INTEGER DEFAULT 0,
      fecha_completada TEXT,
      notas TEXT,
      responsable TEXT,
      notas_completada TEXT,
      prioridad TEXT DEFAULT 'media',
      persona_completada_id INTEGER,
      pendiente_sync INTEGER DEFAULT 1,
      server_id INTEGER,
      creado_en TEXT DEFAULT (datetime('now','localtime')),
      actualizado_en TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS sync_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tabla TEXT NOT NULL,
      registro_id INTEGER NOT NULL,
      operacion TEXT NOT NULL,
      intentos INTEGER DEFAULT 0,
      ultimo_intento TEXT,
      error TEXT,
      completado INTEGER DEFAULT 0,
      creado_en TEXT DEFAULT (datetime('now','localtime'))
    );
  `);

  console.log('[DB] Base de datos inicializada correctamente');
  return db;
};

// ─── Helpers genéricos ────────────────────────────────────
export const dbQuery = async (sql, params = []) => {
  const db = await getDB();
  return await db.getAllAsync(sql, params);
};

export const dbRun = async (sql, params = []) => {
  const db = await getDB();
  return await db.runAsync(sql, params);
};

export const dbGet = async (sql, params = []) => {
  const db = await getDB();
  return await db.getFirstAsync(sql, params);
};

// ─── CRUD genérico por tabla ──────────────────────────────
export const insertRecord = async (table, data) => {
  const keys = Object.keys(data);
  const values = Object.values(data);
  const placeholders = keys.map(() => '?').join(', ');
  const cols = keys.join(', ');
  const result = await dbRun(
    `INSERT INTO ${table} (${cols}) VALUES (${placeholders})`,
    values
  );
  return result.lastInsertRowId;
};

export const updateRecord = async (table, id, data) => {
  const sets = Object.keys(data).map(k => `${k} = ?`).join(', ');
  const values = [...Object.values(data), id];
  return await dbRun(`UPDATE ${table} SET ${sets} WHERE id = ?`, values);
};

export const deleteRecord = async (table, id) => {
  return await dbRun(`DELETE FROM ${table} WHERE id = ?`, [id]);
};
