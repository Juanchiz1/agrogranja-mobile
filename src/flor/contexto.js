// src/flor/contexto.js
// Lo que Flor necesita saber de la finca para entender una frase.
import { dbQuery } from '../database/db';
import { listarDeudas } from '../database/deudas';
import { todayISO } from '../utils/helpers';

export const CATEGORIAS_GASTO = [
  'Alimento animal', 'Mano de obra', 'Fertilizantes', 'Semillas', 'Plaguicidas', 'Veterinario', 'Medicamentos animales',
  'Transporte', 'Combustible', 'Herramientas', 'Servicios', 'Arriendo', 'Impuestos', 'Otro',
];

export const cargarContexto = async (uid) => {
  const [animales, cultivos, inventario, personas, deudas, usadas] = await Promise.all([
    dbQuery("SELECT id, especie, nombre_lote, cantidad FROM animales WHERE usuario_id=? AND estado='activo' ORDER BY nombre_lote", [uid]),
    dbQuery("SELECT id, nombre, tipo FROM cultivos WHERE usuario_id=? AND estado='activo' ORDER BY nombre", [uid]),
    dbQuery('SELECT id, nombre, unidad, cantidad_actual FROM inventario WHERE usuario_id=? ORDER BY nombre', [uid]),
    dbQuery('SELECT id, nombre, tipo, telefono, cargo FROM personas WHERE usuario_id=? ORDER BY nombre', [uid]),
    listarDeudas(uid),
    dbQuery('SELECT categoria FROM gastos WHERE usuario_id=? GROUP BY categoria ORDER BY COUNT(*) DESC', [uid]),
  ]);
  const primero = usadas.map(u => u.categoria).filter(c => CATEGORIAS_GASTO.includes(c));
  return {
    uid, hoy: todayISO(), hora: new Date().getHours(), animales, cultivos, inventario, personas,
    deudas: deudas.filter(d => d.saldo > 0),
    categorias: [...primero, ...CATEGORIAS_GASTO.filter(c => !primero.includes(c))],
  };
};
