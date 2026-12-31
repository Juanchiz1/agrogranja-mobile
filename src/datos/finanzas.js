// src/datos/finanzas.js
// Gastos, ingresos y reportes.
import { dbGet, dbQuery, deleteRecord, enTransaccion, insertRecord, updateRecord } from '../database/db';
import { CATEGORIAS_GASTO, GASTO_EN_BODEGA } from './catalogos';
import { moverProducto } from './inventario';
import { nombreMes, nowISO, primerDiaDelMes } from '../utils/fechas';

// Las dos tablas son la misma idea con otros nombres de columna
export const LIBROS = {
  gastos: { valor: 'valor', grupo: 'categoria', tercero: 'proveedor' },
  ingresos: { valor: 'valor_total', grupo: 'tipo', tercero: 'comprador' },
};

export const sumarLibro = async (libro, uid, desde, hasta) =>
  (await dbGet(`SELECT COALESCE(SUM(${LIBROS[libro].valor}),0) AS t FROM ${libro} WHERE usuario_id=? AND fecha BETWEEN ? AND ?`, [uid, desde, hasta])).t;

const porGrupo = (libro, uid, desde, hasta) => {
  const { valor, grupo } = LIBROS[libro];
  return dbQuery(`SELECT ${grupo} AS g, SUM(${valor}) AS t FROM ${libro} WHERE usuario_id=? AND fecha BETWEEN ? AND ? GROUP BY g ORDER BY t DESC`, [uid, desde, hasta]);
};

// mes: 'AAAA-MM'
export const resumenMes = async (libro, uid, mes) => {
  const anterior = primerDiaDelMes(`${mes}-01`, -1).slice(0, 7);
  const [total, previo, grupos] = await Promise.all([
    sumarLibro(libro, uid, `${mes}-01`, `${mes}-31`), sumarLibro(libro, uid, `${anterior}-01`, `${anterior}-31`), porGrupo(libro, uid, `${mes}-01`, `${mes}-31`),
  ]);
  return { total, anterior: previo, grupos };
};

export const listarLibro = (libro, uid, { mes, grupo, texto }) => {
  const c = LIBROS[libro];
  if (texto?.trim()) {
    const t = `%${texto.trim()}%`;
    return dbQuery(`SELECT * FROM ${libro} WHERE usuario_id=? AND (descripcion LIKE ? OR ${c.tercero} LIKE ? OR ${c.grupo} LIKE ?) ORDER BY fecha DESC, id DESC LIMIT 200`, [uid, t, t, t]);
  }
  return dbQuery(`SELECT * FROM ${libro} WHERE usuario_id=? AND fecha LIKE ? ${grupo ? `AND ${c.grupo}=?` : ''} ORDER BY fecha DESC, id DESC`, [uid, `${mes}%`, ...(grupo ? [grupo] : [])]);
};

// Lo que se ha anotado antes, para repetirlo con un toque
export const anotadosAntes = (libro, uid) => {
  const { valor, grupo, tercero } = LIBROS[libro];
  const unidad = libro === 'gastos' ? 'unidad_cantidad' : 'unidad';
  return dbQuery(`SELECT ${grupo} AS grupo, descripcion, ${valor} AS valor, ${tercero} AS tercero, ${unidad} AS unidad, MAX(fecha) AS fecha FROM ${libro}
    WHERE usuario_id=? GROUP BY ${grupo}, descripcion ORDER BY fecha DESC LIMIT 60`, [uid]);
};

// Las categorías que más usa la finca van primero
export const categoriasPorUso = async (uid) => {
  const usadas = (await dbQuery('SELECT categoria FROM gastos WHERE usuario_id=? GROUP BY categoria ORDER BY COUNT(*) DESC', [uid]))
    .map(u => u.categoria).filter(c => CATEGORIAS_GASTO.includes(c));
  return [...usadas, ...CATEGORIAS_GASTO.filter(c => !usadas.includes(c))];
};

// bodega: { productoId } suma la compra a un producto; { nombre } crea uno nuevo
export const guardarGasto = async (uid, id, datos, bodega) => {
  if (id) { await updateRecord('gastos', id, datos); return id; }
  let gastoId;
  await enTransaccion(async () => {
    gastoId = await insertRecord('gastos', { ...datos, usuario_id: uid, creado_en: nowISO() });
    if (!bodega) return;
    const productoId = bodega.productoId ?? await insertRecord('inventario', {
      usuario_id: uid, nombre: bodega.nombre, categoria: GASTO_EN_BODEGA[datos.categoria], cantidad_actual: 0, unidad: datos.unidad_cantidad,
      proveedor: datos.proveedor, uso_principal: /Medicamentos|Alimento/.test(datos.categoria) ? 'animal' : 'cultivo', creado_en: nowISO(),
    });
    await moverProducto(uid, productoId, { tipo: 'entrada', cantidad: datos.cantidad, motivo: 'Compra', fecha: datos.fecha, precio: Math.round((datos.valor / datos.cantidad) * 100) / 100 });
  });
  return gastoId;
};

export const guardarIngreso = (uid, id, datos) => (id ? updateRecord('ingresos', id, datos) : insertRecord('ingresos', { ...datos, usuario_id: uid, creado_en: nowISO() }));

export const eliminarDelLibro = (libro, id) => deleteRecord(libro, id);

// ─── Reportes ─────────────────────────────────────────────
// Entradas y salidas de los últimos meses, incluidos los que no tuvieron movimiento
export const ultimosMeses = async (uid, hoy, cuantos) => {
  const desde = primerDiaDelMes(hoy, -(cuantos - 1));
  const filas = await dbQuery(`SELECT mes, SUM(i) AS ingresos, SUM(g) AS gastos FROM (
      SELECT substr(fecha,1,7) AS mes, valor_total AS i, 0 AS g FROM ingresos WHERE usuario_id=? AND fecha>=?
      UNION ALL SELECT substr(fecha,1,7), 0, valor FROM gastos WHERE usuario_id=? AND fecha>=?) GROUP BY mes`, [uid, desde, uid, desde]);
  const meses = Array.from({ length: cuantos }, (_, i) => {
    const mes = primerDiaDelMes(desde, i).slice(0, 7);
    return { mes, etiqueta: nombreMes(mes).slice(0, 3), etiquetaLarga: `Te quedó en ${nombreMes(mes)}`, ingresos: 0, gastos: 0, ...filas.find(f => f.mes === mes) };
  });
  // Fuera los meses vacíos del comienzo, cuando la finca todavía no usaba la app
  const primero = meses.findIndex(m => m.ingresos || m.gastos);
  return primero === -1 ? [] : meses.slice(primero);
};

export const cuentasPorCultivo = (uid, desde = '0000') => dbQuery(`SELECT * FROM (SELECT c.id, c.nombre, c.tipo,
    COALESCE((SELECT SUM(valor) FROM gastos WHERE cultivo_id=c.id AND fecha>=?),0) AS gastos,
    COALESCE((SELECT SUM(valor_total) FROM ingresos WHERE cultivo_id=c.id AND fecha>=?),0) AS ingresos
  FROM cultivos c WHERE c.usuario_id=?) WHERE gastos>0 OR ingresos>0 ORDER BY ingresos-gastos DESC`, [desde, desde, uid]);

export const datosReporte = async (uid, desde) => {
  const fin = '9999-12-31';
  const [ingresos, gastos, porCategoria, porTipo, cultivos, cosechas] = await Promise.all([
    sumarLibro('ingresos', uid, desde, fin), sumarLibro('gastos', uid, desde, fin), porGrupo('gastos', uid, desde, fin), porGrupo('ingresos', uid, desde, fin), cuentasPorCultivo(uid, desde),
    dbQuery('SELECT producto, unidad, SUM(cantidad) AS qty, SUM(valor_estimado) AS val FROM cosechas WHERE usuario_id=? AND fecha_cosecha>=? GROUP BY producto, unidad ORDER BY val DESC', [uid, desde]),
  ]);
  return { ingresos, gastos, porCategoria, porTipo, cultivos, cosechas };
};
