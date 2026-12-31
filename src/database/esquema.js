// src/database/esquema.js
// Tablas de la app y migraciones. PRAGMA user_version guarda la versión del celular.

export const TABLAS = {
  usuarios: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    nombre_finca TEXT, departamento TEXT, municipio TEXT, telefono TEXT,
    foto_perfil TEXT, hectareas_total REAL, tipo_produccion TEXT,
    es_demo INTEGER DEFAULT 0,
    onboarding_completado INTEGER DEFAULT 0,
    ultima_copia TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  cultivos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    tipo TEXT NOT NULL,
    nombre TEXT NOT NULL,
    fecha_siembra TEXT NOT NULL,
    area REAL, unidad TEXT DEFAULT 'hectareas',
    estado TEXT DEFAULT 'activo',
    notas TEXT, imagen TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  persona_labores: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    persona_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    descripcion TEXT NOT NULL, fecha TEXT NOT NULL,
    horas REAL, valor_dia REAL, total_pagar REAL,
    observaciones TEXT, creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  persona_pagos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    persona_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    concepto TEXT NOT NULL, valor REAL NOT NULL,
    fecha TEXT NOT NULL, metodo_pago TEXT DEFAULT 'efectivo',
    observaciones TEXT, gasto_id INTEGER, creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  cultivo_eventos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cultivo_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL,
    tipo TEXT DEFAULT 'nota',
    titulo TEXT NOT NULL,
    descripcion TEXT, foto_ruta TEXT,
    fecha TEXT NOT NULL, persona_id INTEGER, gasto_id INTEGER,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  animales: `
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
    raza TEXT, categoria_bovino TEXT, tipo_ave TEXT, linea_ave TEXT, categoria_porcina TEXT,
    num_partos INTEGER DEFAULT 0, peso_entrada_kg REAL, peso_meta_kg REAL,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  animal_eventos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    tipo TEXT DEFAULT 'nota', titulo TEXT NOT NULL,
    descripcion TEXT, foto_ruta TEXT,
    fecha TEXT NOT NULL, dosis TEXT, proxima_dosis TEXT,
    persona_id INTEGER, gasto_id INTEGER, ingreso_id INTEGER,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  animal_pesos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    peso REAL NOT NULL, unidad TEXT DEFAULT 'kg',
    fecha TEXT NOT NULL, notas TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  cosechas: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL, cultivo_id INTEGER,
    producto TEXT NOT NULL, cantidad REAL NOT NULL,
    unidad TEXT NOT NULL, precio_unitario REAL, valor_estimado REAL,
    fecha_cosecha TEXT NOT NULL, calidad TEXT DEFAULT 'buena',
    destino TEXT, comprador TEXT, ingreso_creado INTEGER DEFAULT 0, observaciones TEXT, foto TEXT,
    merma_porcentaje REAL, almacen_ubicacion TEXT, almacen_hasta TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  gastos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL, cultivo_id INTEGER,
    animal_id INTEGER, persona_id INTEGER, cosecha_id INTEGER,
    categoria TEXT NOT NULL, descripcion TEXT NOT NULL,
    cantidad REAL, unidad_cantidad TEXT,
    valor REAL NOT NULL, fecha TEXT NOT NULL,
    proveedor TEXT, factura_numero TEXT, notas TEXT,
    foto_factura TEXT, es_recurrente INTEGER DEFAULT 0,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  ingresos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL, cultivo_id INTEGER,
    animal_id INTEGER, cosecha_id INTEGER,
    tipo TEXT DEFAULT 'venta', descripcion TEXT NOT NULL,
    cantidad REAL, unidad TEXT, precio_unitario REAL,
    valor_total REAL NOT NULL, fecha TEXT NOT NULL,
    comprador TEXT, persona_id INTEGER,
    notas TEXT, foto_soporte TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  inventario: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    nombre TEXT NOT NULL, categoria TEXT NOT NULL,
    cantidad_actual REAL NOT NULL DEFAULT 0,
    stock_minimo REAL NOT NULL DEFAULT 0,
    unidad TEXT NOT NULL, precio_unitario REAL,
    proveedor TEXT, fecha_vencimiento TEXT,
    notas TEXT, foto TEXT, ubicacion TEXT,
    uso_principal TEXT DEFAULT 'cultivo',
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  inventario_movimientos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    inventario_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    cultivo_id INTEGER, animal_id INTEGER, persona_id INTEGER,
    tipo TEXT NOT NULL, cantidad REAL NOT NULL,
    motivo TEXT, notas TEXT, fecha TEXT NOT NULL,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  deudas: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    tipo TEXT NOT NULL DEFAULT 'me_deben',
    persona TEXT NOT NULL, persona_id INTEGER,
    concepto TEXT, categoria TEXT, valor REAL NOT NULL,
    fecha TEXT NOT NULL, fecha_limite TEXT, notas TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  deuda_abonos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    deuda_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    valor REAL NOT NULL, fecha TEXT NOT NULL,
    ingreso_id INTEGER, gasto_id INTEGER,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  lluvias: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    fecha TEXT NOT NULL, mm REAL NOT NULL, notas TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  // Ganado en compañía: uno pone la plata, otro la finca, y al vender se reparte la utilidad
  companias: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    nombre TEXT NOT NULL, ubicacion TEXT,
    socio TEXT, socio_telefono TEXT,
    rol TEXT DEFAULT 'capital', socio_pct REAL NOT NULL DEFAULT 50,
    cerrada INTEGER DEFAULT 0, notas TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  // plante: solo si el dueño lo fijó a mano en una venta. parte_de: el 4 por mil de una compra o la entrada de un traslado. Se borran con su movimiento
  compania_movimientos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    compania_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    tipo TEXT NOT NULL, fecha TEXT NOT NULL,
    animales INTEGER, kilos REAL, precio_kilo REAL, valor REAL, plante REAL,
    detalle TEXT, otra_compania_id INTEGER, ingreso_id INTEGER, parte_de INTEGER,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  personas: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    tipo TEXT DEFAULT 'contacto', nombre TEXT NOT NULL,
    telefono TEXT, email TEXT, documento TEXT,
    direccion TEXT, foto TEXT, cargo TEXT,
    tipo_contrato TEXT, valor_jornal REAL, valor_mensual REAL,
    fecha_ingreso TEXT, labores TEXT,
    activo INTEGER DEFAULT 1, notas TEXT, favorito INTEGER DEFAULT 0,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  tareas: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL, cultivo_id INTEGER, animal_id INTEGER,
    titulo TEXT NOT NULL, tipo TEXT DEFAULT 'otro',
    fecha TEXT NOT NULL, hora TEXT,
    completada INTEGER DEFAULT 0, fecha_completada TEXT,
    notas TEXT, responsable TEXT, notas_completada TEXT,
    prioridad TEXT DEFAULT 'media', persona_completada_id INTEGER,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  lineas_productivas: `
    codigo TEXT PRIMARY KEY, nombre TEXT NOT NULL,
    descripcion TEXT, orden INTEGER DEFAULT 0, activo INTEGER DEFAULT 1`,
  usuario_lineas: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL, linea_codigo TEXT NOT NULL,
    cantidad_aprox INTEGER, escala TEXT DEFAULT 'pequena',
    metadata TEXT, notas TEXT, activa INTEGER DEFAULT 1,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  animal_ordenos: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    lactancia_id INTEGER, fecha TEXT NOT NULL,
    sesion TEXT NOT NULL DEFAULT 'am', litros REAL NOT NULL,
    temperatura_leche REAL, observaciones TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  animal_lactancia: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    numero_lactancia INTEGER DEFAULT 1, fecha_inicio TEXT NOT NULL,
    fecha_secado TEXT, produccion_acumulada_litros REAL DEFAULT 0,
    observaciones TEXT, creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  animal_reproduccion: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    tipo_servicio TEXT NOT NULL DEFAULT 'monta_natural',
    fecha_servicio TEXT NOT NULL, macho_descripcion TEXT,
    fecha_diagnostico_prenez TEXT,
    resultado_diagnostico TEXT DEFAULT 'pendiente',
    fecha_probable_parto TEXT, fecha_parto_real TEXT,
    num_crias_nacidas INTEGER, num_crias_vivas INTEGER,
    sexo_cria TEXT, peso_cria_kg REAL, observaciones TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime')),
    actualizado_en TEXT DEFAULT (datetime('now','localtime'))`,
  avicola_postura: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    fecha TEXT NOT NULL, huevos_total INTEGER NOT NULL,
    huevos_rotos INTEGER DEFAULT 0, huevos_sucios INTEGER DEFAULT 0,
    aves_presentes INTEGER, porcentaje_postura REAL,
    alimento_kg REAL, observaciones TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
  porcicola_camadas: `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cerda_id INTEGER NOT NULL, usuario_id INTEGER NOT NULL,
    numero_camada INTEGER DEFAULT 1, fecha_servicio TEXT,
    tipo_servicio TEXT DEFAULT 'monta_natural',
    verraco_descripcion TEXT, fecha_probable_parto TEXT,
    fecha_parto_real TEXT, lechones_nacidos_vivos INTEGER,
    lechones_nacidos_muertos INTEGER DEFAULT 0,
    lechones_destetados INTEGER, peso_camada_nacer_kg REAL,
    fecha_destete TEXT, observaciones TEXT,
    creado_en TEXT DEFAULT (datetime('now','localtime'))`,
};

export const LINEAS = [
  ['cultivos', 'Cultivos', 'Maíz, yuca, plátano, hortalizas'],
  ['bovino', 'Ganado bovino', 'Leche, carne y cría'],
  ['porcino', 'Cerdos', 'Camadas, levante y engorde'],
  ['avicola', 'Gallinas y pollos', 'Huevos y engorde'],
  ['piscicola', 'Peces', 'Tilapia, cachama, bocachico'],
  ['caprino_ovino', 'Cabras y ovejas', 'Leche, carne y cría'],
  ['apicola', 'Abejas', 'Miel y derivados'],
  ['equino', 'Caballos y mulas', 'Trabajo y cría'],
  ['cunicola', 'Conejos', 'Carne y cría'],
];

const INDICES = [
  ['gastos', 'usuario_id, fecha'], ['ingresos', 'usuario_id, fecha'], ['cosechas', 'usuario_id, fecha_cosecha'],
  ['tareas', 'usuario_id, fecha'], ['animal_ordenos', 'animal_id, fecha'], ['avicola_postura', 'animal_id, fecha'],
  ['animal_eventos', 'animal_id'], ['cultivo_eventos', 'cultivo_id'], ['inventario_movimientos', 'inventario_id'],
  ['deudas', 'usuario_id'], ['deuda_abonos', 'deuda_id'], ['lluvias', 'usuario_id, fecha'],
  ['compania_movimientos', 'compania_id, fecha'],
];

// Columnas que se agregaron a tablas que ya existían en algún celular
const COLUMNAS_NUEVAS = {
  animales: ['raza TEXT', 'categoria_bovino TEXT', 'tipo_ave TEXT', 'linea_ave TEXT', 'categoria_porcina TEXT',
    'num_partos INTEGER DEFAULT 0', 'peso_entrada_kg REAL', 'peso_meta_kg REAL'],
  animal_eventos: ['gasto_id INTEGER', 'ingreso_id INTEGER'],
  cultivo_eventos: ['gasto_id INTEGER'],
  persona_pagos: ['gasto_id INTEGER'],
};

const columnasDe = async (db, tabla) =>
  (await db.getAllAsync(`PRAGMA table_info(${tabla})`)).map(c => c.name);

// v1: crea lo que falte. Sirve para celulares nuevos y para completar tablas viejas.
const crearTablas = async (db) => {
  for (const [tabla, columnas] of Object.entries(TABLAS)) {
    await db.execAsync(`CREATE TABLE IF NOT EXISTS ${tabla} (${columnas})`);
  }
  for (const [tabla, columnas] of Object.entries(COLUMNAS_NUEVAS)) {
    const actuales = await columnasDe(db, tabla);
    for (const c of columnas) {
      if (!actuales.includes(c.split(' ')[0])) await db.execAsync(`ALTER TABLE ${tabla} ADD COLUMN ${c}`);
    }
  }
  for (const [tabla, columnas] of INDICES) {
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_${tabla} ON ${tabla} (${columnas})`);
  }
};

// v2: las primeras versiones guardaban correo y contraseña en texto plano.
// La tabla se rehace sin esas columnas y se conservan las fincas.
const quitarContrasenas = async (db) => {
  const viejas = await columnasDe(db, 'usuarios');
  if (!viejas.includes('password_hash')) return;
  const comunes = ['id', 'nombre', 'nombre_finca', 'departamento', 'municipio', 'telefono', 'foto_perfil',
    'hectareas_total', 'tipo_produccion', 'onboarding_completado', 'creado_en', 'actualizado_en'].join(', ');
  await db.execAsync(`
    CREATE TABLE usuarios_nueva (${TABLAS.usuarios});
    INSERT INTO usuarios_nueva (${comunes}, es_demo)
      SELECT ${comunes}, email = 'demo@demo.com' FROM usuarios;
    DROP TABLE usuarios;
    ALTER TABLE usuarios_nueva RENAME TO usuarios;
  `);
};

const guardarLineas = async (db) => {
  for (const [orden, [codigo, nombre, descripcion]] of LINEAS.entries()) {
    await db.runAsync(
      `INSERT INTO lineas_productivas (codigo, nombre, descripcion, orden) VALUES (?, ?, ?, ?)
       ON CONFLICT(codigo) DO UPDATE SET nombre = excluded.nombre, descripcion = excluded.descripcion, orden = excluded.orden`,
      [codigo, nombre, descripcion, orden + 1]
    );
  }
};

// Los ordeños registrados desde la ficha del animal creaban un ingreso de $0 que ensuciaba las cuentas
const quitarIngresosEnCero = (db) => db.execAsync("DELETE FROM ingresos WHERE valor_total = 0 AND tipo = 'produccion_animal' AND descripcion LIKE 'Ordeño %'");

// Cada posición es una versión. Nunca se edita ni se reordena un paso publicado: se agrega otro al final.
// Para tablas o columnas nuevas basta declararlas arriba y agregar crearTablas otra vez.
const MIGRACIONES = [
  crearTablas,          // 1
  quitarContrasenas,    // 2
  guardarLineas,        // 3
  crearTablas,          // 4: deudas, deuda_abonos, lluvias
  crearTablas,          // 5: companias, compania_movimientos, gasto_id e ingreso_id en los historiales
  quitarIngresosEnCero, // 6
];

export const migrar = async (db) => {
  const { user_version: actual } = await db.getFirstAsync('PRAGMA user_version');
  if (actual >= MIGRACIONES.length) return;
  await db.withTransactionAsync(async () => {
    for (const paso of MIGRACIONES.slice(actual)) await paso(db);
    await db.execAsync(`PRAGMA user_version = ${MIGRACIONES.length}`);
  });
  // Borra del archivo los restos de lo eliminado (contraseñas viejas)
  if (actual < 2) await db.execAsync('VACUUM');
};
