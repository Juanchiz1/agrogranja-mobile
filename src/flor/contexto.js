// src/flor/contexto.js
// Lo que Flor necesita saber de la finca para entender una frase.
import { animalesActivos } from '../datos/animales';
import { listarCompanias } from '../datos/companias';
import { cultivosActivos } from '../datos/cultivos';
import { listarDeudas } from '../datos/deudas';
import { categoriasPorUso } from '../datos/finanzas';
import { listarInventario } from '../datos/inventario';
import { jornalesPendientes, listarPersonas } from '../datos/personas';
import { todayISO } from '../utils/fechas';

export const cargarContexto = async (uid) => {
  const [animales, cultivos, inventario, personas, jornales, deudas, categorias, companias] = await Promise.all([
    animalesActivos(uid), cultivosActivos(uid), listarInventario(uid), listarPersonas(uid), jornalesPendientes(uid), listarDeudas(uid), categoriasPorUso(uid), listarCompanias(uid),
  ]);
  return {
    uid, hoy: todayISO(), hora: new Date().getHours(), animales, cultivos, inventario, personas, jornales, categorias,
    deudas: deudas.filter(d => d.saldo > 0), companias: companias.filter(c => !c.cerrada),
  };
};
