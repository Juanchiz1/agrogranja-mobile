// src/database/respaldo.js
// Convierte una finca completa en un objeto y la vuelve a crear desde él.
// La lectura y escritura de archivos está en utils/archivos.js.
import { dbGet, dbQuery, dbRun, insertRecord, enTransaccion } from './db';
import { nowISO } from '../utils/fechas';

// 2: fiados y lluvias. 3: ganado en compañía. Las copias de formatos anteriores se siguen leyendo
export const FORMATO = 3;

// Los padres van antes que los hijos: al restaurar, cada hijo ya encuentra el id nuevo de su padre
const TABLAS_FINCA = [
  'usuario_lineas', 'cultivos', 'animales', 'personas', 'inventario', 'cosechas', 'animal_lactancia',
  'gastos', 'ingresos', 'tareas', 'cultivo_eventos', 'animal_eventos', 'animal_pesos', 'animal_ordenos',
  'animal_reproduccion', 'avicola_postura', 'porcicola_camadas', 'persona_labores', 'persona_pagos', 'inventario_movimientos',
  'deudas', 'deuda_abonos', 'lluvias', 'companias', 'compania_movimientos',
];

const REFERENCIAS = {
  cultivo_id: 'cultivos', animal_id: 'animales', cerda_id: 'animales', persona_id: 'personas',
  persona_completada_id: 'personas', cosecha_id: 'cosechas', inventario_id: 'inventario', lactancia_id: 'animal_lactancia',
  deuda_id: 'deudas', ingreso_id: 'ingresos', gasto_id: 'gastos',
  compania_id: 'companias', otra_compania_id: 'companias', parte_de: 'compania_movimientos',
};

const COLUMNAS_FOTO = ['foto', 'imagen', 'foto_factura', 'foto_perfil', 'foto_ruta', 'foto_soporte'];

const columnasDe = async (tabla) => (await dbQuery(`PRAGMA table_info(${tabla})`)).map(c => c.name);

// leerFoto(uri) devuelve { nombre, base64 } o null si el archivo ya no existe
export const armarRespaldo = async (usuarioId, leerFoto = async () => null) => {
  const finca = await dbGet('SELECT * FROM usuarios WHERE id = ?', [usuarioId]);
  if (!finca) throw new Error('No encontramos la finca.');
  const fotos = {};

  const conFotos = async (fila) => {
    const copia = { ...fila };
    for (const columna of COLUMNAS_FOTO) {
      if (!copia[columna]) continue;
      const foto = await leerFoto(copia[columna]);
      if (foto) fotos[foto.nombre] = foto.base64;
      copia[columna] = foto ? foto.nombre : null;
    }
    delete copia.usuario_id;
    return copia;
  };

  const datos = {};
  for (const tabla of TABLAS_FINCA) {
    const filas = await dbQuery(`SELECT * FROM ${tabla} WHERE usuario_id = ? ORDER BY id`, [usuarioId]);
    datos[tabla] = [];
    for (const fila of filas) datos[tabla].push(await conFotos(fila));
  }
  return { app: 'AgroGranja', formato: FORMATO, creado_en: nowISO(), finca: await conFotos(finca), datos, fotos };
};

export const validarRespaldo = (respaldo) => {
  if (respaldo?.app !== 'AgroGranja' || !respaldo.finca?.nombre || !respaldo.datos) {
    throw new Error('Este archivo no es una copia de AgroGranja.');
  }
  if (respaldo.formato > FORMATO) {
    throw new Error('La copia es de una versión más nueva. Actualiza la app e inténtalo otra vez.');
  }
  return {
    finca: respaldo.finca.nombre_finca || respaldo.finca.nombre,
    fecha: respaldo.creado_en,
    registros: TABLAS_FINCA.reduce((n, t) => n + (respaldo.datos[t]?.length || 0), 0),
  };
};

// guardarFoto(nombre, base64) escribe el archivo y devuelve su nueva ubicación
export const restaurarRespaldo = async (respaldo, guardarFoto = async () => null) => {
  validarRespaldo(respaldo);
  const ubicaciones = {};
  for (const [nombre, base64] of Object.entries(respaldo.fotos || {})) {
    ubicaciones[nombre] = await guardarFoto(nombre, base64);
  }

  // Solo se aceptan columnas que existen: el archivo viene de afuera
  const filaSegura = (fila, columnas) => {
    const limpia = {};
    for (const columna of columnas) {
      if (columna === 'id' || columna === 'usuario_id' || fila[columna] === undefined) continue;
      limpia[columna] = COLUMNAS_FOTO.includes(columna) ? ubicaciones[fila[columna]] || null : fila[columna];
    }
    return limpia;
  };

  let usuarioId;
  await enTransaccion(async () => {
    usuarioId = await insertRecord('usuarios', { ...filaSegura(respaldo.finca, await columnasDe('usuarios')), es_demo: 0 });
    const nuevos = {};
    for (const tabla of TABLAS_FINCA) {
      const columnas = await columnasDe(tabla);
      nuevos[tabla] = {};
      for (const fila of respaldo.datos[tabla] || []) {
        const limpia = filaSegura(fila, columnas);
        for (const [columna, padre] of Object.entries(REFERENCIAS)) {
          if (limpia[columna] != null) limpia[columna] = nuevos[padre]?.[limpia[columna]] ?? null;
        }
        nuevos[tabla][fila.id] = await insertRecord(tabla, { ...limpia, usuario_id: usuarioId });
      }
    }
  });
  return usuarioId;
};

export const borrarFinca = async (usuarioId) => {
  await enTransaccion(async () => {
    for (const tabla of TABLAS_FINCA) await dbRun(`DELETE FROM ${tabla} WHERE usuario_id = ?`, [usuarioId]);
    await dbRun('DELETE FROM usuarios WHERE id = ?', [usuarioId]);
  });
};

// Las fotos que ya no usa ninguna finca se pueden borrar del celular
export const fotosEnUso = async () => {
  const usadas = new Set();
  for (const tabla of ['usuarios', ...TABLAS_FINCA]) {
    const columnas = (await columnasDe(tabla)).filter(c => COLUMNAS_FOTO.includes(c));
    for (const columna of columnas) {
      for (const fila of await dbQuery(`SELECT ${columna} AS f FROM ${tabla} WHERE ${columna} IS NOT NULL`)) usadas.add(fila.f);
    }
  }
  return usadas;
};
