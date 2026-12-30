// src/database/db.js
// Expo SQLite v14 (Expo SDK 51) - usa openDatabase sincrónico
import * as SQLite from 'expo-sqlite/legacy';

let _db = null;

export const getDB = () => {
  if (!_db) {
    _db = SQLite.openDatabase('agrogranja.db');
  }
  return _db;
};

// ─── Ejecutar SQL sin retorno ─────────────────────────────
export const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    const db = getDB();
    db.transaction(tx => {
      tx.executeSql(
        sql, params,
        (_, result) => resolve(result),
        (_, err) => { reject(err); return true; }
      );
    });
  });
};

// ─── Obtener múltiples filas ──────────────────────────────
export const dbQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    const db = getDB();
    db.transaction(tx => {
      tx.executeSql(
        sql, params,
        (_, result) => resolve(result.rows._array),
        (_, err) => { reject(err); return true; }
      );
    });
  });
};

// ─── Obtener una fila ─────────────────────────────────────
export const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    const db = getDB();
    db.transaction(tx => {
      tx.executeSql(
        sql, params,
        (_, result) => resolve(result.rows._array[0] || null),
        (_, err) => { reject(err); return true; }
      );
    });
  });
};

// ─── Insertar y retornar ID ───────────────────────────────
export const insertRecord = (table, data) => {
  return new Promise((resolve, reject) => {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map(() => '?').join(', ');
    const cols = keys.join(', ');
    const db = getDB();
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO ${table} (${cols}) VALUES (${placeholders})`,
        values,
        (_, result) => resolve(result.insertId),
        (_, err) => { reject(err); return true; }
      );
    });
  });
};

// ─── Actualizar ───────────────────────────────────────────
export const updateRecord = (table, id, data) => {
  const sets = Object.keys(data).map(k => `${k} = ?`).join(', ');
  const values = [...Object.values(data), id];
  return dbRun(`UPDATE ${table} SET ${sets} WHERE id = ?`, values);
};

// ─── Eliminar ─────────────────────────────────────────────
export const deleteRecord = (table, id) => {
  return dbRun(`DELETE FROM ${table} WHERE id = ?`, [id]);
};

// ─── Inicialización de todas las tablas ──────────────────
export const initDatabase = () => {
  return new Promise((resolve, reject) => {
    const db = getDB();
    db.transaction(
      tx => {
        // Configuración
        tx.executeSql('PRAGMA foreign_keys = ON;');

        // usuarios
        tx.executeSql(`CREATE TABLE IF NOT EXISTS usuarios (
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
          latitud REAL, longitud REAL,
          moneda TEXT DEFAULT 'COP',
          tema TEXT DEFAULT 'auto',
          onboarding_completado INTEGER DEFAULT 0,
          activo INTEGER DEFAULT 1,
          api_token TEXT,
          servidor_url TEXT DEFAULT 'http://192.168.1.100:8000',
          creado_en TEXT DEFAULT (datetime('now','localtime')),
          actualizado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // cultivos
        tx.executeSql(`CREATE TABLE IF NOT EXISTS cultivos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL,
          tipo TEXT NOT NULL,
          nombre TEXT NOT NULL,
          fecha_siembra TEXT NOT NULL,
          area REAL, unidad TEXT DEFAULT 'hectareas',
          estado TEXT DEFAULT 'activo',
          notas TEXT, imagen TEXT,
          pendiente_sync INTEGER DEFAULT 1,
          server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime')),
          actualizado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // persona_labores / persona_pagos
        tx.executeSql(`CREATE TABLE IF NOT EXISTS persona_labores (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          persona_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
          descripcion TEXT NOT NULL, fecha TEXT NOT NULL,
          horas REAL, valor_dia REAL, total_pagar REAL,
          observaciones TEXT, pendiente_sync INTEGER DEFAULT 1,
          creado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);
        tx.executeSql(`CREATE TABLE IF NOT EXISTS persona_pagos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          persona_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
          concepto TEXT NOT NULL, valor REAL NOT NULL,
          fecha TEXT NOT NULL, metodo_pago TEXT DEFAULT 'efectivo',
          observaciones TEXT, pendiente_sync INTEGER DEFAULT 1,
          creado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // cultivo_eventos
        tx.executeSql(`CREATE TABLE IF NOT EXISTS cultivo_eventos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          cultivo_id INTEGER NOT NULL,
          usuario_id INTEGER NOT NULL,
          tipo TEXT DEFAULT 'nota',
          titulo TEXT NOT NULL,
          descripcion TEXT, foto_ruta TEXT,
          fecha TEXT NOT NULL, persona_id INTEGER,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // animales
        tx.executeSql(`CREATE TABLE IF NOT EXISTS animales (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL,
          especie TEXT NOT NULL, nombre_lote TEXT,
          cantidad INTEGER DEFAULT 1, fecha_ingreso TEXT,
          estado TEXT DEFAULT 'activo',
          peso_promedio REAL, unidad_peso TEXT DEFAULT 'kg',
          notas TEXT, foto TEXT, ubicacion TEXT,
          fecha_nacimiento TEXT, fecha_venta TEXT,
          valor_venta REAL, precio_kilo REAL, precio_unidad REAL,
          vende_por_kilo INTEGER DEFAULT 1, propietario TEXT,
          favorito INTEGER DEFAULT 0,
          atencion_especial INTEGER DEFAULT 0, atencion_motivo TEXT,
          etapa_vida TEXT DEFAULT 'adulto', produccion TEXT,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime')),
          actualizado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // animal_eventos
        tx.executeSql(`CREATE TABLE IF NOT EXISTS animal_eventos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
          tipo TEXT DEFAULT 'nota', titulo TEXT NOT NULL,
          descripcion TEXT, foto_ruta TEXT,
          fecha TEXT NOT NULL, dosis TEXT, proxima_dosis TEXT,
          persona_id INTEGER,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // animal_pesos
        tx.executeSql(`CREATE TABLE IF NOT EXISTS animal_pesos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
          peso REAL NOT NULL, unidad TEXT DEFAULT 'kg',
          fecha TEXT NOT NULL, notas TEXT,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // cosechas
        tx.executeSql(`CREATE TABLE IF NOT EXISTS cosechas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL, cultivo_id INTEGER,
          producto TEXT NOT NULL, cantidad REAL NOT NULL,
          unidad TEXT NOT NULL, precio_unitario REAL, valor_estimado REAL,
          fecha_cosecha TEXT NOT NULL, calidad TEXT DEFAULT 'buena',
          destino TEXT, comprador TEXT, cliente_id INTEGER,
          ingreso_creado INTEGER DEFAULT 0, observaciones TEXT, foto TEXT,
          merma_porcentaje REAL, almacen_ubicacion TEXT, almacen_hasta TEXT,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime')),
          actualizado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // gastos
        tx.executeSql(`CREATE TABLE IF NOT EXISTS gastos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL, cultivo_id INTEGER,
          animal_id INTEGER, persona_id INTEGER, cosecha_id INTEGER,
          categoria TEXT NOT NULL, descripcion TEXT NOT NULL,
          cantidad REAL, unidad_cantidad TEXT,
          valor REAL NOT NULL, fecha TEXT NOT NULL,
          proveedor TEXT, factura_numero TEXT, notas TEXT,
          foto_factura TEXT, es_recurrente INTEGER DEFAULT 0,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // ingresos
        tx.executeSql(`CREATE TABLE IF NOT EXISTS ingresos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL, cultivo_id INTEGER,
          animal_id INTEGER, cosecha_id INTEGER,
          tipo TEXT DEFAULT 'venta', descripcion TEXT NOT NULL,
          cantidad REAL, unidad TEXT, precio_unitario REAL,
          valor_total REAL NOT NULL, fecha TEXT NOT NULL,
          comprador TEXT, cliente_id INTEGER, persona_id INTEGER,
          notas TEXT, foto_soporte TEXT,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // inventario
        tx.executeSql(`CREATE TABLE IF NOT EXISTS inventario (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL,
          nombre TEXT NOT NULL, categoria TEXT NOT NULL,
          cantidad_actual REAL NOT NULL DEFAULT 0,
          stock_minimo REAL NOT NULL DEFAULT 0,
          unidad TEXT NOT NULL, precio_unitario REAL,
          proveedor TEXT, fecha_vencimiento TEXT,
          notas TEXT, foto TEXT, ubicacion TEXT,
          uso_principal TEXT DEFAULT 'cultivo',
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime')),
          actualizado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // inventario_movimientos
        tx.executeSql(`CREATE TABLE IF NOT EXISTS inventario_movimientos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          inventario_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
          cultivo_id INTEGER, animal_id INTEGER, persona_id INTEGER,
          tipo TEXT NOT NULL, cantidad REAL NOT NULL,
          motivo TEXT, notas TEXT, fecha TEXT NOT NULL,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // personas
        tx.executeSql(`CREATE TABLE IF NOT EXISTS personas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL,
          tipo TEXT DEFAULT 'contacto', nombre TEXT NOT NULL,
          telefono TEXT, email TEXT, documento TEXT,
          direccion TEXT, foto TEXT, cargo TEXT,
          tipo_contrato TEXT, valor_jornal REAL, valor_mensual REAL,
          fecha_ingreso TEXT, labores TEXT,
          activo INTEGER DEFAULT 1, notas TEXT, favorito INTEGER DEFAULT 0,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime')),
          actualizado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);

        // tareas
        tx.executeSql(`CREATE TABLE IF NOT EXISTS tareas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL, cultivo_id INTEGER, animal_id INTEGER,
          titulo TEXT NOT NULL, tipo TEXT DEFAULT 'otro',
          fecha TEXT NOT NULL, hora TEXT,
          completada INTEGER DEFAULT 0, fecha_completada TEXT,
          notas TEXT, responsable TEXT, notas_completada TEXT,
          prioridad TEXT DEFAULT 'media', persona_completada_id INTEGER,
          pendiente_sync INTEGER DEFAULT 1, server_id INTEGER,
          creado_en TEXT DEFAULT (datetime('now','localtime')),
          actualizado_en TEXT DEFAULT (datetime('now','localtime'))
        )`);
      },
      (err) => {
        console.error('[DB] Error inicializando:', err);
        reject(err);
      },
      () => {
        console.log('[DB] Base de datos lista');
        resolve(true);
      }
    );
  });
};

// ─── Datos de muestra ─────────────────────────────────────
// Fecha relativa a hoy: así la cuenta demo siempre muestra un mes con movimiento
const dia = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const seedDemoData = () => {
  return new Promise((resolve, reject) => {
    const db = getDB();
    db.transaction(
      tx => {
        // Verificar si ya existen datos
        tx.executeSql(
          'SELECT COUNT(*) as cnt FROM usuarios WHERE email = ?',
          ['demo@demo.com'],
          (_, result) => {
            if (result.rows._array[0].cnt > 0) {
              // Ya existe, no hacer nada
              return;
            }

            // ── Usuario demo ──────────────────────────────
            tx.executeSql(`INSERT INTO usuarios (
              nombre, email, password_hash, nombre_finca,
              departamento, municipio, tipo_produccion,
              hectareas_total, moneda, tema, onboarding_completado, diagnostico_completado, activo,
              creado_en, actualizado_en
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime'), datetime('now','localtime'))`,
            ['Usuario Demo', 'demo@demo.com', 'demo',
             'Finca El Progreso', 'Córdoba', 'Montería',
             'Agrícola, Ganadera', 5.5, 'COP', 'auto', 1, 1, 1]);

            // ── Cultivos ──────────────────────────────────
            tx.executeSql(`INSERT INTO cultivos (usuario_id, tipo, nombre, fecha_siembra, area, unidad, estado, notas, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Maíz','Maíz Amarillo Lote 1','${dia(-28)}',2.00,'hectareas','activo','Sembrado en temporada de lluvias',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO cultivos (usuario_id, tipo, nombre, fecha_siembra, area, unidad, estado, notas, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Yuca','Yuca Lote 2','${dia(-58)}',1.50,'hectareas','activo','Variedad criolla',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO cultivos (usuario_id, tipo, nombre, fecha_siembra, area, unidad, estado, notas, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Plátano','Plátano Dominico Lote 3','${dia(-88)}',1.00,'hectareas','cosechado','Primera cosecha exitosa',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO cultivos (usuario_id, tipo, nombre, fecha_siembra, area, unidad, estado, notas, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Arroz','Arroz de cañuelar','${dia(-27)}',1.00,'hectareas','activo','Verificar que los pájaros no lo dañen',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO cultivos (usuario_id, tipo, nombre, fecha_siembra, area, unidad, estado, notas, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Cebolla','Cebolla 1','${dia(-14)}',200.00,'metros2','cosechado','Regar cada tarde',0,datetime('now','localtime'),datetime('now','localtime'))`);

            // ── Animales ──────────────────────────────────
            tx.executeSql(`INSERT INTO animales (usuario_id, especie, nombre_lote, cantidad, estado, peso_promedio, unidad_peso, notas, ubicacion, etapa_vida, produccion, favorito, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Ganado bovino','Flor del Campo',1,'activo',200.00,'kg','Verificar que estén sin gusanos','Finca Principal','adulto','Leche',1,0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO animales (usuario_id, especie, nombre_lote, cantidad, fecha_ingreso, estado, peso_promedio, unidad_peso, notas, ubicacion, etapa_vida, produccion, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Gallinas','Gallinas Ponedoras',10,'${dia(-11)}','activo',2.00,'kg','Alimentar cada día en la mañana con maíz','Casa','adulto','Huevos, Carne Pollo',0,datetime('now','localtime'),datetime('now','localtime'))`);

            // ── Gastos ────────────────────────────────────
            tx.executeSql(`INSERT INTO gastos (usuario_id, cultivo_id, categoria, descripcion, valor, fecha, pendiente_sync, creado_en)
              VALUES (1,1,'Semillas','Semillas de maíz híbrido',85000.00,'${dia(-28)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO gastos (usuario_id, categoria, descripcion, valor, fecha, pendiente_sync, creado_en)
              VALUES (1,'Fertilizantes','Abono orgánico compuesto',120000.00,'${dia(-35)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO gastos (usuario_id, categoria, descripcion, valor, fecha, pendiente_sync, creado_en)
              VALUES (1,'Mano de obra','Jornaleros siembra lote 1',200000.00,'${dia(-43)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO gastos (usuario_id, categoria, descripcion, valor, fecha, pendiente_sync, creado_en)
              VALUES (1,'Plaguicidas','Herbicida lote yuca',65000.00,'${dia(-48)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO gastos (usuario_id, categoria, descripcion, valor, fecha, pendiente_sync, creado_en)
              VALUES (1,'Veterinario','Visita para vacunación',20000.00,'${dia(-26)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO gastos (usuario_id, categoria, descripcion, valor, fecha, pendiente_sync, creado_en)
              VALUES (1,'Alimento animal','Bulto Alimento Puerco',30000.00,'${dia(-11)}',0,datetime('now','localtime'))`);

            // ── Ingresos ──────────────────────────────────
            tx.executeSql(`INSERT INTO ingresos (usuario_id, cultivo_id, tipo, descripcion, cantidad, unidad, precio_unitario, valor_total, fecha, comprador, pendiente_sync, creado_en)
              VALUES (1,3,'venta','Venta plátano dominico',500.00,'kg',1200.00,600000.00,'${dia(-33)}','Comerciante local',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO ingresos (usuario_id, tipo, descripcion, cantidad, unidad, precio_unitario, valor_total, fecha, comprador, pendiente_sync, creado_en)
              VALUES (1,'venta','Venta de huevos',12.00,'huevos',4000.00,48000.00,'${dia(-26)}','Liliana',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO ingresos (usuario_id, tipo, descripcion, valor_total, fecha, comprador, pendiente_sync, creado_en)
              VALUES (1,'venta','Venta de un cerdo',320000.00,'${dia(-11)}','Isaac Doria',0,datetime('now','localtime'))`);

            // ── Historial para las gráficas ───────────────
            [
              ['gastos', 'Alimento animal', 'Concentrado para gallinas', 145000, -2],
              ['gastos', 'Transporte', 'Flete a la plaza', 60000, -8],
              ['gastos', 'Mano de obra', 'Jornales limpieza de lotes', 180000, -52],
              ['gastos', 'Medicamentos animales', 'Vitaminas y desparasitante', 95000, -61],
              ['gastos', 'Fertilizantes', 'Bultos de urea', 230000, -84],
              ['ingresos', 'produccion_animal', 'Venta de leche de la semana', 210000, -1],
              ['ingresos', 'cosecha_propia', 'Venta de yuca', 380000, -6],
              ['ingresos', 'produccion_animal', 'Venta de leche', 420000, -45],
              ['ingresos', 'venta', 'Venta de cartones de huevos', 190000, -58],
              ['ingresos', 'cosecha_propia', 'Venta de maíz tierno', 510000, -80],
            ].forEach(([tabla, tipo, descripcion, valor, dias]) => tx.executeSql(
              tabla === 'gastos'
                ? 'INSERT INTO gastos (usuario_id, categoria, descripcion, valor, fecha, pendiente_sync) VALUES (1,?,?,?,?,0)'
                : 'INSERT INTO ingresos (usuario_id, tipo, descripcion, valor_total, fecha, pendiente_sync) VALUES (1,?,?,?,?,0)',
              [tipo, descripcion, valor, dia(dias)]
            ));

            // ── Cosechas ──────────────────────────────────
            tx.executeSql(`INSERT INTO cosechas (usuario_id, cultivo_id, producto, cantidad, unidad, precio_unitario, valor_estimado, fecha_cosecha, calidad, destino, comprador, observaciones, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,3,'Plátano Dominico',500.00,'kg',1200.00,600000.00,'${dia(-33)}','buena','venta','Comerciante local','Primera cosecha del lote 3',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO cosechas (usuario_id, cultivo_id, producto, cantidad, unidad, precio_unitario, valor_estimado, fecha_cosecha, calidad, destino, comprador, observaciones, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,5,'Cebolla',30.00,'bultos',15000.00,427500.00,'${dia(-4)}','buena','plaza_mercado','Don Rubén',NULL,0,datetime('now','localtime'),datetime('now','localtime'))`);

            // ── Inventario ────────────────────────────────
            tx.executeSql(`INSERT INTO inventario (usuario_id, nombre, categoria, cantidad_actual, stock_minimo, unidad, precio_unitario, proveedor, notas, uso_principal, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Semilla de Maíz Híbrido','Semillas',150.00,50.00,'kg',8500.00,'AgroSemillas SAS','Alta germinación','cultivo',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO inventario (usuario_id, nombre, categoria, cantidad_actual, stock_minimo, unidad, precio_unitario, proveedor, notas, uso_principal, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Fertilizante 15-15-15','Fertilizantes',350.00,100.00,'kg',3200.00,'Fertilizantes del Campo','Fertilizante balanceado','cultivo',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO inventario (usuario_id, nombre, categoria, cantidad_actual, stock_minimo, unidad, precio_unitario, proveedor, notas, uso_principal, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Glifosato','Plaguicidas',8.00,10.00,'litros',38000.00,'Agroproveedora','Herbicida sistémico','cultivo',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO inventario (usuario_id, nombre, categoria, cantidad_actual, stock_minimo, unidad, precio_unitario, proveedor, uso_principal, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Vacuna Fiebre Aftosa','Medicamentos veterinarios',45.00,20.00,'unidades',2500.00,'Veterinaria Central','animal',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO inventario (usuario_id, nombre, categoria, cantidad_actual, stock_minimo, unidad, precio_unitario, proveedor, notas, uso_principal, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Mochila Fumigadora','Herramientas',3.00,1.00,'unidades',85000.00,'Ferretería Agro','Capacidad 20 litros','cultivo',0,datetime('now','localtime'),datetime('now','localtime'))`);

            // ── Tareas ────────────────────────────────────
            tx.executeSql(`INSERT INTO tareas (usuario_id, cultivo_id, titulo, tipo, fecha, completada, prioridad, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,1,'Riego lote maíz','riego','${dia(-28)}',1,'alta',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO tareas (usuario_id, titulo, tipo, fecha, completada, prioridad, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Fertilización lote yuca','fertilizacion','${dia(-1)}',0,'media',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO tareas (usuario_id, titulo, tipo, fecha, completada, prioridad, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'Vacunación ganado','vacunacion','${dia(3)}',0,'alta',0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO tareas (usuario_id, animal_id, titulo, tipo, fecha, hora, notas, responsable, prioridad, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,2,'Alimentar gallinas','otro','${dia(0)}','06:30:00','Echar 5 kilos de alimento diario','Juan','alta',0,datetime('now','localtime'),datetime('now','localtime'))`);

            // ── Personas ──────────────────────────────────
            tx.executeSql(`INSERT INTO personas (usuario_id, tipo, nombre, telefono, documento, direccion, activo, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'trabajador','José Manuel','3216789282','12139202','Las Flores',1,0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO personas (usuario_id, tipo, nombre, telefono, direccion, activo, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'comprador','Isaac Doria','300568922','Las Flores',1,0,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO personas (usuario_id, tipo, nombre, telefono, email, direccion, notas, activo, pendiente_sync, creado_en, actualizado_en)
              VALUES (1,'proveedor','AgroVeterinaria DondeBeto','3116979198','beto@gmail.com','Montería','Se puede fiar. Fertilizantes, Semillas, Insumos',1,0,datetime('now','localtime'),datetime('now','localtime'))`);

            // ── Líneas productivas demo ───────────────────────────────
            tx.executeSql(`INSERT OR IGNORE INTO usuario_lineas (usuario_id,linea_codigo,cantidad_aprox,activa,creado_en,actualizado_en) VALUES (1,'cultivos',5,1,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT OR IGNORE INTO usuario_lineas (usuario_id,linea_codigo,cantidad_aprox,activa,creado_en,actualizado_en) VALUES (1,'bovino',1,1,datetime('now','localtime'),datetime('now','localtime'))`);
            tx.executeSql(`INSERT OR IGNORE INTO usuario_lineas (usuario_id,linea_codigo,cantidad_aprox,activa,creado_en,actualizado_en) VALUES (1,'avicola',10,1,datetime('now','localtime'),datetime('now','localtime'))`);

            // ── Ordeños demo ──────────────────────────────────────────
            tx.executeSql(`INSERT INTO animal_ordenos (animal_id,usuario_id,litros,sesion,fecha,pendiente_sync,creado_en) VALUES (1,1,8.5,'am','${dia(-2)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO animal_ordenos (animal_id,usuario_id,litros,sesion,fecha,pendiente_sync,creado_en) VALUES (1,1,6.0,'pm','${dia(-2)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO animal_ordenos (animal_id,usuario_id,litros,sesion,fecha,pendiente_sync,creado_en) VALUES (1,1,9.0,'am','${dia(-1)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO animal_ordenos (animal_id,usuario_id,litros,sesion,fecha,pendiente_sync,creado_en) VALUES (1,1,7.5,'pm','${dia(-1)}',0,datetime('now','localtime'))`);

            // ── Reproducción demo ─────────────────────────────────────
            tx.executeSql(`INSERT INTO animal_reproduccion (animal_id,usuario_id,tipo_servicio,fecha_servicio,resultado_diagnostico,fecha_probable_parto,pendiente_sync) VALUES (1,1,'monta_natural','${dia(-265)}','positivo','${dia(18)}',0)`);

            // ── Postura avícola demo ──────────────────────────────────
            tx.executeSql(`INSERT INTO avicola_postura (animal_id,usuario_id,fecha,huevos_total,huevos_rotos,aves_presentes,porcentaje_postura,alimento_kg,pendiente_sync,creado_en) VALUES (2,1,'${dia(-2)}',8,0,10,80.0,4.5,0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO avicola_postura (animal_id,usuario_id,fecha,huevos_total,huevos_rotos,aves_presentes,porcentaje_postura,alimento_kg,pendiente_sync,creado_en) VALUES (2,1,'${dia(-1)}',9,1,10,90.0,4.5,0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO avicola_postura (animal_id,usuario_id,fecha,huevos_total,huevos_rotos,aves_presentes,porcentaje_postura,alimento_kg,pendiente_sync,creado_en) VALUES (2,1,'${dia(0)}',7,0,10,70.0,4.5,0,datetime('now','localtime'))`);

            // ── Eventos cultivos demo ─────────────────────────────────
            tx.executeSql(`INSERT INTO cultivo_eventos (cultivo_id,usuario_id,tipo,titulo,descripcion,fecha,pendiente_sync,creado_en) VALUES (1,1,'fertilizacion','Aplicación fertilizante 15-15-15','50 kg/ha','${dia(-20)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO cultivo_eventos (cultivo_id,usuario_id,tipo,titulo,descripcion,fecha,pendiente_sync,creado_en) VALUES (1,1,'riego','Riego por gravedad','4 horas riego nocturno','${dia(-13)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO cultivo_eventos (cultivo_id,usuario_id,tipo,titulo,descripcion,fecha,pendiente_sync,creado_en) VALUES (1,1,'plaga','Gusano cogollero detectado','Plantas afectadas lote norte','${dia(-6)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO cultivo_eventos (cultivo_id,usuario_id,tipo,titulo,descripcion,fecha,pendiente_sync,creado_en) VALUES (2,1,'fumigacion','Fumigación hormiga','Cipermetrina + Clorpirifos','${dia(-11)}',0,datetime('now','localtime'))`);

            // ── Eventos animales demo ─────────────────────────────────
            tx.executeSql(`INSERT INTO animal_eventos (animal_id,usuario_id,tipo,titulo,descripcion,fecha,pendiente_sync,creado_en) VALUES (1,1,'vacunacion','Vacunación fiebre aftosa','Dosis 5ml subcutánea','${dia(-37)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO animal_eventos (animal_id,usuario_id,tipo,titulo,descripcion,fecha,pendiente_sync,creado_en) VALUES (1,1,'desparasitacion','Desparasitación interna','Ivermectina 1% - 10ml','${dia(-20)}',0,datetime('now','localtime'))`);
            tx.executeSql(`INSERT INTO animal_eventos (animal_id,usuario_id,tipo,titulo,descripcion,fecha,pendiente_sync,creado_en) VALUES (2,1,'tratamiento','Vitaminas lote gallinas','Complejo B en el agua','${dia(-16)}',0,datetime('now','localtime'))`);

          },
          (_, err) => { console.log('Demo ya existe o error:', err?.message); }
        );
      },
      (err) => {
        console.log('[Seed] Error:', err);
        resolve(); // no bloquear
      },
      () => {
        console.log('[Seed] Datos demo insertados');
        resolve();
      }
    );
  });
};

// ─── Tablas nuevas v2 ─────────────────────────────────────
export const initDatabaseV2 = () => {
  return new Promise((resolve) => {
    const db = getDB();
    db.transaction(tx => {
      tx.executeSql(`CREATE TABLE IF NOT EXISTS lineas_productivas (
        codigo TEXT PRIMARY KEY, nombre TEXT NOT NULL,
        emoji TEXT, descripcion TEXT, orden INTEGER DEFAULT 0, activo INTEGER DEFAULT 1
      )`);
      tx.executeSql(`CREATE TABLE IF NOT EXISTS usuario_lineas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL, linea_codigo TEXT NOT NULL,
        cantidad_aprox INTEGER, escala TEXT DEFAULT 'pequena',
        metadata TEXT, notas TEXT, activa INTEGER DEFAULT 1,
        creado_en TEXT DEFAULT (datetime('now','localtime')),
        actualizado_en TEXT DEFAULT (datetime('now','localtime'))
      )`);
      tx.executeSql(`CREATE TABLE IF NOT EXISTS animal_ordenos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
        lactancia_id INTEGER, fecha TEXT NOT NULL,
        sesion TEXT NOT NULL DEFAULT 'am', litros REAL NOT NULL,
        temperatura_leche REAL, observaciones TEXT,
        pendiente_sync INTEGER DEFAULT 1,
        creado_en TEXT DEFAULT (datetime('now','localtime'))
      )`);
      tx.executeSql(`CREATE TABLE IF NOT EXISTS animal_lactancia (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
        numero_lactancia INTEGER DEFAULT 1, fecha_inicio TEXT NOT NULL,
        fecha_secado TEXT, produccion_acumulada_litros REAL DEFAULT 0,
        observaciones TEXT, pendiente_sync INTEGER DEFAULT 1,
        creado_en TEXT DEFAULT (datetime('now','localtime')),
        actualizado_en TEXT DEFAULT (datetime('now','localtime'))
      )`);
      tx.executeSql(`CREATE TABLE IF NOT EXISTS animal_reproduccion (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
        tipo_servicio TEXT NOT NULL DEFAULT 'monta_natural',
        fecha_servicio TEXT NOT NULL, macho_descripcion TEXT,
        fecha_diagnostico_prenez TEXT,
        resultado_diagnostico TEXT DEFAULT 'pendiente',
        fecha_probable_parto TEXT, fecha_parto_real TEXT,
        num_crias_nacidas INTEGER, num_crias_vivas INTEGER,
        sexo_cria TEXT, peso_cria_kg REAL, observaciones TEXT,
        pendiente_sync INTEGER DEFAULT 1,
        creado_en TEXT DEFAULT (datetime('now','localtime')),
        actualizado_en TEXT DEFAULT (datetime('now','localtime'))
      )`);
      tx.executeSql(`CREATE TABLE IF NOT EXISTS avicola_postura (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
        fecha TEXT NOT NULL, huevos_total INTEGER NOT NULL,
        huevos_rotos INTEGER DEFAULT 0, huevos_sucios INTEGER DEFAULT 0,
        aves_presentes INTEGER, porcentaje_postura REAL,
        alimento_kg REAL, observaciones TEXT,
        pendiente_sync INTEGER DEFAULT 1,
        creado_en TEXT DEFAULT (datetime('now','localtime'))
      )`);
      tx.executeSql(`CREATE TABLE IF NOT EXISTS porcicola_camadas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cerda_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
        numero_camada INTEGER DEFAULT 1, fecha_servicio TEXT,
        tipo_servicio TEXT DEFAULT 'monta_natural',
        verraco_descripcion TEXT, fecha_probable_parto TEXT,
        fecha_parto_real TEXT, lechones_nacidos_vivos INTEGER,
        lechones_nacidos_muertos INTEGER DEFAULT 0,
        lechones_destetados INTEGER, peso_camada_nacer_kg REAL,
        fecha_destete TEXT, observaciones TEXT,
        pendiente_sync INTEGER DEFAULT 1,
        creado_en TEXT DEFAULT (datetime('now','localtime'))
      )`);
      // Columnas nuevas en usuarios (ignorar si ya existen)
      tx.executeSql(`ALTER TABLE usuarios ADD COLUMN diagnostico_completado INTEGER DEFAULT 0`,[],()=>{},()=>{});
      tx.executeSql(`ALTER TABLE animales ADD COLUMN raza TEXT`,[],()=>{},()=>{});
      tx.executeSql(`ALTER TABLE animales ADD COLUMN categoria_bovino TEXT`,[],()=>{},()=>{});
      tx.executeSql(`ALTER TABLE animales ADD COLUMN tipo_ave TEXT`,[],()=>{},()=>{});
      tx.executeSql(`ALTER TABLE animales ADD COLUMN linea_ave TEXT`,[],()=>{},()=>{});
      tx.executeSql(`ALTER TABLE animales ADD COLUMN categoria_porcina TEXT`,[],()=>{},()=>{});
      tx.executeSql(`ALTER TABLE animales ADD COLUMN num_partos INTEGER DEFAULT 0`,[],()=>{},()=>{});
      tx.executeSql(`ALTER TABLE animales ADD COLUMN peso_entrada_kg REAL`,[],()=>{},()=>{});
      tx.executeSql(`ALTER TABLE animales ADD COLUMN peso_meta_kg REAL`,[],()=>{},()=>{});
      // Poblar lineas_productivas
      const lineas = [
        ['cultivos','Cultivos','🌱','Maíz, yuca, plátano, hortalizas',1],
        ['bovino','Vacuno (carne / leche)','🐄','Ganado bovino para leche y carne',2],
        ['porcino','Porcícola','🐷','Cerdos para engorde y reproducción',3],
        ['avicola','Avícola','🐔','Gallinas ponedoras y pollos de engorde',4],
        ['piscicola','Piscícola','🐟','Tilapia, cachama, bocachico en estanques',5],
        ['caprino_ovino','Cabras y ovejas','🐐','Caprinos y ovinos',6],
        ['apicola','Apícola','🐝','Producción de miel y derivados',7],
        ['equino','Equinos','🐴','Caballos y mulas',8],
        ['cunicola','Cunícola','🐰','Conejos para carne',9],
      ];
      lineas.forEach(([c,n,e,d,o]) => {
        tx.executeSql(
          `INSERT OR IGNORE INTO lineas_productivas (codigo,nombre,emoji,descripcion,orden) VALUES (?,?,?,?,?)`,
          [c,n,e,d,o]
        );
      });
    },
    (err) => { console.log('[DB v2] Error:', err?.message); resolve(); },
    () => { console.log('[DB v2] OK'); resolve(); }
    );
  });
};
