// src/datos/companias.js
// Ganado en compañía: se guarda cada movimiento y las cuentas se calculan en cuadre.js.
import { dbGet, dbQuery, dbRun, deleteRecord, eliminarConHistorial, enTransaccion, insertRecord, updateRecord } from '../database/db';
import { CUATRO_POR_MIL, cuadrar } from './cuadre';
import { nowISO } from '../utils/fechas';

const movimientosDe = (id) => dbQuery('SELECT * FROM compania_movimientos WHERE compania_id=? ORDER BY fecha, id', [id]);

const conCuentas = async (c) => ({ ...c, cuentas: cuadrar(await movimientosDe(c.id), c.socio_pct) });

export const listarCompanias = async (uid) =>
  Promise.all((await dbQuery('SELECT * FROM companias WHERE usuario_id=? ORDER BY cerrada, nombre', [uid])).map(conCuentas));

export const leerCompania = async (id) => {
  const c = await dbGet('SELECT * FROM companias WHERE id=?', [id]);
  return c && conCuentas(c);
};

export const guardarCompania = (uid, id, datos) => (id
  ? updateRecord('companias', id, { ...datos, actualizado_en: nowISO() })
  : insertRecord('companias', { ...datos, usuario_id: uid, creado_en: nowISO(), actualizado_en: nowISO() }));

export const eliminarCompania = (id) => eliminarConHistorial('companias', id);

// Lo que le toca al dueño de la app en una venta
export const parteMia = (compania, cuadre) => (compania.rol === 'socio' ? cuadre.socio : cuadre.capital);

// opciones: cuatroPorMil suma el impuesto como costo; otraCompania es el destino de un traslado;
// faltantes descuenta los que no aparecieron en un conteo; comoIngreso anota la utilidad propia de una venta en las cuentas de la finca
export const registrarMovimientoCompania = async (uid, compania, datos, { cuatroPorMil, otraCompania, comoIngreso, faltantes } = {}) => {
  let id;
  await enTransaccion(async () => {
    const base = { usuario_id: uid, creado_en: nowISO() };
    const guardar = (m) => insertRecord('compania_movimientos', { ...base, ...m });
    let extra = {};
    if (datos.tipo === 'traslado_sale') {
      const { cuentas } = await leerCompania(compania.id);
      extra = { valor: Math.round((cuentas.costo / cuentas.animales) * datos.animales), otra_compania_id: otraCompania.id };
    }
    id = await guardar({ ...datos, ...extra, compania_id: compania.id });

    if (cuatroPorMil && datos.valor > 0) {
      await guardar({ compania_id: compania.id, tipo: 'costo', fecha: datos.fecha, valor: Math.round(datos.valor * CUATRO_POR_MIL), detalle: '4 por mil', parte_de: id });
    }
    if (faltantes > 0) await guardar({ compania_id: compania.id, tipo: 'muerte', fecha: datos.fecha, animales: faltantes, detalle: 'Faltaron en el conteo', parte_de: id });
    if (datos.tipo === 'traslado_sale') {
      await guardar({ ...datos, ...extra, tipo: 'traslado_entra', compania_id: otraCompania.id, otra_compania_id: compania.id, parte_de: id });
    }
    if (datos.tipo === 'venta' && comoIngreso) {
      const actual = await leerCompania(compania.id);
      const mia = parteMia(actual, actual.cuentas.cuadres.find(c => c.id === id).cuadre);
      if (mia > 0) {
        const ingreso_id = await insertRecord('ingresos', {
          ...base, tipo: 'animal', descripcion: `Utilidad de ${datos.animales} animales, ${compania.nombre}`, valor_total: mia, fecha: datos.fecha, comprador: datos.detalle || null,
        });
        await updateRecord('compania_movimientos', id, { ingreso_id });
      }
    }
  });
  return id;
};

// Con el movimiento se van el 4 por mil, los faltantes del conteo, la otra punta del traslado y el ingreso que creó
export const borrarMovimientoCompania = (id) => enTransaccion(async () => {
  const m = await dbGet('SELECT * FROM compania_movimientos WHERE id=?', [id]);
  if (!m) return;
  const raiz = m.tipo === 'traslado_entra' && m.parte_de ? m.parte_de : id;
  await dbRun('DELETE FROM ingresos WHERE id=?', [m.ingreso_id]);
  await dbRun('DELETE FROM compania_movimientos WHERE parte_de=?', [raiz]);
  await deleteRecord('compania_movimientos', raiz);
});
