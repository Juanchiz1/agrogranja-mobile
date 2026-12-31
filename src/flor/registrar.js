// src/flor/registrar.js
// Guarda lo que Flor propuso y la persona confirmó. Cada registro se puede deshacer.
import { dbRun, deleteRecord, enTransaccion, insertRecord } from '../database/db';
import { borrarAbono, guardarAbono, leerDeuda } from '../database/deudas';
import { conUnidad, fechaCercana, formatCurrency, formatNumber, nowISO, plural, tipoIngresoLabel } from '../utils/helpers';
import { ICONO_CATEGORIA, ICONO_EVENTO, ICONO_INGRESO } from '../utils/iconos';

const UNIDAD_CORTA = { kilos: 'kg', kilo: 'kg', kgs: 'kg', litro: 'litros', lts: 'litros', lt: 'litros', bulto: 'bultos', libra: 'libras', unidad: 'unidades' };
const unidad = (u) => (u ? UNIDAD_CORTA[u] || u : null);

// Lo que se muestra antes de guardar: { titulo, icono, valor, filas }
export const describir = ({ clase, datos: d }) => {
  const cuando = d.fecha && ['Cuándo', fechaCercana(d.fecha)];
  const cantidad = d.cantidad > 0 && clase !== 'huevos' && ['Cantidad', `${formatNumber(d.cantidad)} ${unidad(d.unidad) || ''}`.trim()];
  const tarjetas = {
    gasto: () => ({ titulo: 'Gasto', icono: ICONO_CATEGORIA[d.categoria] || 'gasto', valor: formatCurrency(d.valor), filas: [['En', d.categoria], d.descripcion && ['Detalle', d.descripcion], d.para && ['Para', d.para], cantidad, cuando] }),
    ingreso: () => ({ titulo: 'Ingreso', icono: ICONO_INGRESO[d.tipo] || 'bolsa', valor: formatCurrency(d.valor), filas: [['Por', tipoIngresoLabel[d.tipo]], d.descripcion && ['Detalle', d.descripcion], d.para && ['De', d.para], cantidad, d.comprador && ['A', d.comprador], cuando] }),
    deuda: () => ({ titulo: d.tipo === 'me_deben' ? 'Te deben' : 'Debes', icono: 'fiado', valor: formatCurrency(d.valor), filas: [[d.tipo === 'me_deben' ? 'Quién' : 'A quién', d.persona], d.concepto && ['Por', d.concepto], cuando] }),
    abono: () => ({ titulo: d.tipo === 'me_deben' ? `Pago de ${d.persona}` : `Pago a ${d.persona}`, icono: 'fiado', valor: formatCurrency(d.valor), filas: [['Le quedan', formatCurrency(Math.max(0, d.saldo - d.valor))], cuando] }),
    ordeno: () => ({ titulo: 'Ordeño', icono: 'leche', valor: `${formatNumber(d.litros)} L`, filas: [['De', d.animal], ['Jornada', d.sesion === 'am' ? 'Mañana' : 'Tarde'], cuando] }),
    huevos: () => ({ titulo: 'Huevos', icono: 'huevo', valor: formatNumber(d.huevos), filas: [['De', d.animal], d.rotos > 0 && ['Rotos', formatNumber(d.rotos)], cuando] }),
    peso: () => ({ titulo: 'Peso', icono: 'peso', valor: `${formatNumber(d.peso)} kg`, filas: [['De', d.animal], cuando] }),
    lluvia: () => ({ titulo: 'Lluvia', icono: 'lluvia', valor: `${formatNumber(d.mm)} mm`, filas: [cuando] }),
    uso: () => ({ titulo: 'Salida de bodega', icono: 'caja', valor: conUnidad(d.cantidad, d.unidad), filas: [['De', d.nombre], ['Quedan', conUnidad(Math.max(0, d.disponible - d.cantidad), d.unidad)], cuando] }),
    tarea: () => ({ titulo: 'Tarea', icono: ICONO_EVENTO[d.tipo] || 'calendario', valor: d.titulo, filas: [cuando, d.hora && ['Hora', d.hora]] }),
  };
  const t = tarjetas[clase]();
  return { ...t, filas: t.filas.filter(Boolean) };
};

// Problema que impide guardar, o null
export const revisar = ({ clase, datos: d }) => {
  if (clase === 'uso') {
    if (unidad(d.dicha) !== unidad(d.unidad) && normalUnidad(d.dicha) !== normalUnidad(d.unidad)) return `En la bodega ${d.nombre} está en ${d.unidad}. Dime cuánto usaste en ${d.unidad}.`;
    if (d.cantidad > d.disponible) return `Solo quedan ${conUnidad(d.disponible, d.unidad)} de ${d.nombre}.`;
  }
  if (clase === 'abono' && d.valor > d.saldo) return `La deuda es de ${formatCurrency(d.saldo)}, menos de lo que me dices. Revisa el valor.`;
  if (clase === 'huevos' && d.cantidad > 1 && d.huevos > d.cantidad * 2) return `Son ${plural(d.huevos, 'huevo', 'huevos')} para ${plural(d.cantidad, 'gallina', 'gallinas')}. Revisa el número.`;
  return null;
};
const normalUnidad = (u) => (unidad(u) || '').replace(/e?s$/, '');

const GUARDAR = {
  gasto: async (uid, d) => ['gastos', await insertRecord('gastos', {
    usuario_id: uid, categoria: d.categoria, descripcion: d.descripcion || d.categoria, valor: d.valor, cantidad: d.cantidad, unidad_cantidad: unidad(d.unidad),
    fecha: d.fecha, cultivo_id: d.cultivo_id, animal_id: d.animal_id, creado_en: nowISO(),
  })],
  ingreso: async (uid, d) => ['ingresos', await insertRecord('ingresos', {
    usuario_id: uid, tipo: d.tipo, descripcion: d.descripcion || tipoIngresoLabel[d.tipo], valor_total: d.valor, cantidad: d.cantidad, unidad: unidad(d.unidad),
    precio_unitario: d.cantidad > 0 ? Math.round((d.valor / d.cantidad) * 100) / 100 : null, comprador: d.comprador,
    fecha: d.fecha, cultivo_id: d.cultivo_id, animal_id: d.animal_id, creado_en: nowISO(),
  })],
  deuda: async (uid, d) => ['deudas', await insertRecord('deudas', {
    usuario_id: uid, tipo: d.tipo, persona: d.persona, concepto: d.concepto || null, valor: d.valor, fecha: d.fecha, creado_en: nowISO(),
  })],
  ordeno: async (uid, d) => ['animal_ordenos', await insertRecord('animal_ordenos', {
    usuario_id: uid, animal_id: d.animal_id, litros: d.litros, sesion: d.sesion, fecha: d.fecha, creado_en: nowISO(),
  })],
  huevos: async (uid, d) => ['avicola_postura', await insertRecord('avicola_postura', {
    usuario_id: uid, animal_id: d.animal_id, fecha: d.fecha, huevos_total: d.huevos, huevos_rotos: d.rotos || 0, aves_presentes: d.cantidad || null,
    porcentaje_postura: d.cantidad > 0 ? Math.round((d.huevos / d.cantidad) * 1000) / 10 : null, creado_en: nowISO(),
  })],
  peso: async (uid, d) => ['animal_pesos', await insertRecord('animal_pesos', { usuario_id: uid, animal_id: d.animal_id, peso: d.peso, unidad: 'kg', fecha: d.fecha, creado_en: nowISO() })],
  lluvia: async (uid, d) => ['lluvias', await insertRecord('lluvias', { usuario_id: uid, fecha: d.fecha, mm: d.mm, creado_en: nowISO() })],
  tarea: async (uid, d) => ['tareas', await insertRecord('tareas', {
    usuario_id: uid, titulo: d.titulo, tipo: d.tipo || 'otro', fecha: d.fecha, hora: d.hora, prioridad: 'media', completada: 0,
    animal_id: d.animal_id ?? null, cultivo_id: d.cultivo_id ?? null, creado_en: nowISO(), actualizado_en: nowISO(),
  })],
};

const LISTO = {
  gasto: d => `Listo, anoté el gasto de ${formatCurrency(d.valor)}.`,
  ingreso: d => `Listo, anoté que entraron ${formatCurrency(d.valor)}.`,
  deuda: d => (d.tipo === 'me_deben' ? `Anotado: ${d.persona} te debe ${formatCurrency(d.valor)}. Cuando te pague, dime "${d.persona} me pagó".` : `Anotado: le debes ${formatCurrency(d.valor)} a ${d.persona}.`),
  abono: d => (d.saldo - d.valor > 0 ? `Listo. Quedan ${formatCurrency(d.saldo - d.valor)} por pagar.` : d.tipo === 'me_deben' ? `Listo, ${d.persona} quedó a paz y salvo.` : `Listo, quedaste a paz y salvo con ${d.persona}.`),
  ordeno: d => `Anoté ${formatNumber(d.litros)} litros de ${d.animal}.`,
  huevos: d => `Anoté ${plural(d.huevos, 'huevo', 'huevos')}.`,
  peso: d => `Anoté que ${d.animal} pesa ${formatNumber(d.peso)} kg.`,
  lluvia: d => `Anoté ${formatNumber(d.mm)} mm de lluvia.`,
  uso: d => `Listo. En bodega quedan ${conUnidad(d.disponible - d.cantidad, d.unidad)} de ${d.nombre}.`,
  tarea: d => `Listo, quedó en tus tareas: ${d.titulo}.`,
};

// Devuelve { texto, deshacer }
export const registrar = async (uid, { clase, datos: d }) => {
  const texto = LISTO[clase](d);
  if (clase === 'abono') {
    const id = await guardarAbono(await leerDeuda(d.deuda_id), { valor: d.valor, fecha: d.fecha });
    return { texto, deshacer: () => borrarAbono(id) };
  }
  if (clase === 'uso') {
    const mover = (signo) => dbRun('UPDATE inventario SET cantidad_actual = cantidad_actual + ?, actualizado_en = ? WHERE id = ?', [signo * d.cantidad, nowISO(), d.inventario_id]);
    let id;
    await enTransaccion(async () => {
      id = await insertRecord('inventario_movimientos', { usuario_id: uid, inventario_id: d.inventario_id, tipo: 'salida', cantidad: d.cantidad, motivo: 'Uso en la finca', fecha: d.fecha, creado_en: nowISO() });
      await mover(-1);
    });
    return { texto, deshacer: () => enTransaccion(async () => { await deleteRecord('inventario_movimientos', id); await mover(1); }) };
  }
  if (clase === 'peso') {
    // El peso de la ficha del animal es siempre el último
    const [tabla, id] = await GUARDAR.peso(uid, d);
    await actualizarPeso(d.animal_id);
    return { texto, deshacer: async () => { await deleteRecord(tabla, id); await actualizarPeso(d.animal_id); } };
  }
  const [tabla, id] = await GUARDAR[clase](uid, d);
  return { texto, deshacer: () => deleteRecord(tabla, id) };
};

const actualizarPeso = (animalId) => dbRun(`UPDATE animales SET peso_promedio = COALESCE(
  (SELECT peso FROM animal_pesos WHERE animal_id = ? ORDER BY fecha DESC, id DESC LIMIT 1), peso_promedio), unidad_peso = 'kg' WHERE id = ?`, [animalId, animalId]);
