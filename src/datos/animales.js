// src/datos/animales.js
// Animales y todo lo que les pasa: pesos, leche, huevos, salud, crías, ventas y muertes.
import { dbGet, dbQuery, dbRun, deleteRecord, eliminarConHistorial, enTransaccion, insertRecord, updateRecord } from '../database/db';
import { EVENTO_ANIMAL, GASTO_DE_EVENTO, familiaDe } from './catalogos';
import { nowISO, sumarDias, todayISO } from '../utils/fechas';

export const nombreAnimal = (a) => a?.nombre_lote || a?.especie || 'Animal';

// ─── Ficha ────────────────────────────────────────────────
export const listarAnimales = (uid, { estado, texto } = {}) => {
  let sql = 'SELECT * FROM animales WHERE usuario_id=?';
  const p = [uid];
  if (estado) { sql += ' AND estado=?'; p.push(estado); }
  if (texto?.trim()) { sql += ' AND (especie LIKE ? OR nombre_lote LIKE ?)'; p.push(`%${texto.trim()}%`, `%${texto.trim()}%`); }
  return dbQuery(`${sql} ORDER BY favorito DESC, creado_en DESC, id DESC`, p);
};

export const animalesActivos = (uid) =>
  dbQuery("SELECT id, especie, nombre_lote, cantidad FROM animales WHERE usuario_id=? AND estado='activo' ORDER BY nombre_lote", [uid]);

export const animalesDe = async (uid, cumple) => (await animalesActivos(uid)).filter(a => cumple(familiaDe(a)));

export const leerAnimal = (id) => dbGet('SELECT * FROM animales WHERE id=?', [id]);

export const guardarAnimal = (uid, id, datos) => (id
  ? updateRecord('animales', id, { ...datos, actualizado_en: nowISO() })
  : insertRecord('animales', { ...datos, usuario_id: uid, creado_en: nowISO(), actualizado_en: nowISO() }));

export const eliminarAnimal = (id) => eliminarConHistorial('animales', id);

export const historialAnimal = async (id) => {
  const [eventos, pesos, ordenos, postura, servicios, camadas] = await Promise.all([
    dbQuery('SELECT * FROM animal_eventos WHERE animal_id=? ORDER BY fecha DESC, id DESC LIMIT 50', [id]),
    dbQuery('SELECT * FROM animal_pesos WHERE animal_id=? ORDER BY fecha DESC, id DESC LIMIT 30', [id]),
    dbQuery('SELECT * FROM animal_ordenos WHERE animal_id=? ORDER BY fecha DESC, sesion DESC, id DESC LIMIT 30', [id]),
    dbQuery('SELECT * FROM avicola_postura WHERE animal_id=? ORDER BY fecha DESC, id DESC LIMIT 30', [id]),
    dbQuery('SELECT * FROM animal_reproduccion WHERE animal_id=? ORDER BY fecha_servicio DESC, id DESC', [id]),
    dbQuery('SELECT * FROM porcicola_camadas WHERE cerda_id=? ORDER BY fecha_servicio DESC, id DESC', [id]),
  ]);
  return { eventos, pesos, ordenos, postura, servicios, camadas };
};

// ─── Pesos, leche y huevos ────────────────────────────────
// El peso de la ficha es siempre el último registrado
const actualizarPeso = (animalId) => dbRun(`UPDATE animales SET
    unidad_peso = COALESCE((SELECT unidad FROM animal_pesos WHERE animal_id = ? ORDER BY fecha DESC, id DESC LIMIT 1), unidad_peso),
    peso_promedio = COALESCE((SELECT peso FROM animal_pesos WHERE animal_id = ? ORDER BY fecha DESC, id DESC LIMIT 1), peso_promedio) WHERE id = ?`,
[animalId, animalId, animalId]);

export const registrarPeso = async (uid, animalId, { peso, unidad = 'kg', fecha }) => {
  const id = await insertRecord('animal_pesos', { usuario_id: uid, animal_id: animalId, peso, unidad, fecha, creado_en: nowISO() });
  await actualizarPeso(animalId);
  return id;
};
export const borrarPeso = async (id, animalId) => { await deleteRecord('animal_pesos', id); await actualizarPeso(animalId); };

export const registrarOrdeno = (uid, animalId, { litros, sesion, fecha, observaciones }) =>
  insertRecord('animal_ordenos', { usuario_id: uid, animal_id: animalId, litros, sesion, fecha, observaciones: observaciones || null, creado_en: nowISO() });
export const borrarOrdeno = (id) => deleteRecord('animal_ordenos', id);

export const registrarPostura = (uid, animalId, { huevos, rotos, aves, alimento_kg, fecha }) =>
  insertRecord('avicola_postura', {
    usuario_id: uid, animal_id: animalId, fecha, huevos_total: huevos, huevos_rotos: rotos || 0, aves_presentes: aves || null,
    porcentaje_postura: aves > 0 ? Math.round((huevos / aves) * 1000) / 10 : null, alimento_kg: alimento_kg ?? null, creado_en: nowISO(),
  });
export const borrarPostura = (id) => deleteRecord('avicola_postura', id);

// ─── Historial ────────────────────────────────────────────
// gasto: { valor, proveedor } si costó plata
export const registrarEvento = async (uid, animal, { tipo, titulo, descripcion, fecha, dosis, proxima_dosis }, gasto) => {
  let id;
  await enTransaccion(async () => {
    const gasto_id = gasto ? await insertRecord('gastos', {
      usuario_id: uid, animal_id: animal.id, categoria: GASTO_DE_EVENTO[tipo] || 'Veterinario', descripcion: `${titulo}, ${nombreAnimal(animal)}`,
      valor: gasto.valor, fecha, proveedor: gasto.proveedor || null, creado_en: nowISO(),
    }) : null;
    id = await insertRecord('animal_eventos', {
      usuario_id: uid, animal_id: animal.id, tipo, titulo, descripcion: descripcion || null, fecha, dosis: dosis || null,
      proxima_dosis: proxima_dosis || null, gasto_id, creado_en: nowISO(),
    });
  });
  return id;
};

export const borrarEvento = (id) => enTransaccion(async () => {
  const e = await dbGet('SELECT gasto_id, ingreso_id FROM animal_eventos WHERE id=?', [id]);
  await dbRun('DELETE FROM gastos WHERE id=?', [e?.gasto_id]);
  await dbRun('DELETE FROM ingresos WHERE id=?', [e?.ingreso_id]);
  await deleteRecord('animal_eventos', id);
});

// ─── Ventas y muertes ─────────────────────────────────────
// Si salen todos cambia el estado; si sale una parte del lote baja la cantidad
export const registrarSalida = async (uid, animal, { motivo, cantidad, fecha, valor, comprador, detalle }) => {
  let eventoId;
  await enTransaccion(async () => {
    const todos = cantidad >= animal.cantidad;
    await updateRecord('animales', animal.id, {
      ...(todos ? { estado: motivo === 'venta' ? 'vendido' : 'muerte' } : { cantidad: animal.cantidad - cantidad }),
      ...(motivo === 'venta' && todos ? { fecha_venta: fecha, valor_venta: valor } : {}), actualizado_en: nowISO(),
    });
    const cuantos = animal.cantidad > 1 ? `${cantidad} de ${animal.cantidad}` : '';
    const ingreso_id = motivo === 'venta' ? await insertRecord('ingresos', {
      usuario_id: uid, animal_id: animal.id, tipo: 'animal', descripcion: `Venta de ${cuantos ? `${cantidad} de ` : ''}${nombreAnimal(animal)}`,
      cantidad, unidad: 'animales', precio_unitario: Math.round(valor / cantidad), valor_total: valor, fecha, comprador: comprador || null, creado_en: nowISO(),
    }) : null;
    eventoId = await insertRecord('animal_eventos', {
      usuario_id: uid, animal_id: animal.id, tipo: motivo, titulo: [EVENTO_ANIMAL[motivo], cuantos].filter(Boolean).join(': '),
      descripcion: detalle || comprador || null, fecha, ingreso_id, creado_en: nowISO(),
    });
  });
  // Para deshacer: vuelve la ficha a como estaba y quita el evento con su ingreso
  return { eventoId, deshacer: async () => { await borrarEvento(eventoId); await updateRecord('animales', animal.id, { estado: animal.estado || 'activo', cantidad: animal.cantidad }); } };
};

// ─── Crías ────────────────────────────────────────────────
// Los cerdos llevan camadas y las demás especies servicios: son dos tablas con la misma idea
const tablaCria = (animal) => (familiaDe(animal).camadas ? 'porcicola_camadas' : 'animal_reproduccion');

export const partoProbable = (animal, fechaServicio) => {
  const { dias } = familiaDe(animal);
  return dias && fechaServicio ? sumarDias(fechaServicio, dias) : null;
};

export const registrarServicio = async (uid, animal, { fecha, tipo = 'monta_natural', macho, observaciones }) => {
  const comun = { usuario_id: uid, fecha_servicio: fecha, tipo_servicio: tipo, fecha_probable_parto: partoProbable(animal, fecha), observaciones: observaciones || null, creado_en: nowISO() };
  if (tablaCria(animal) === 'animal_reproduccion') return insertRecord('animal_reproduccion', { ...comun, animal_id: animal.id, macho_descripcion: macho || null, actualizado_en: nowISO() });
  const { n } = await dbGet('SELECT COALESCE(MAX(numero_camada),0)+1 AS n FROM porcicola_camadas WHERE cerda_id=?', [animal.id]);
  return insertRecord('porcicola_camadas', { ...comun, cerda_id: animal.id, numero_camada: n, verraco_descripcion: macho || null });
};

export const confirmarPrenez = (servicioId, quedo) => updateRecord('animal_reproduccion', servicioId, {
  resultado_diagnostico: quedo ? 'positivo' : 'negativo', fecha_diagnostico_prenez: todayISO(), actualizado_en: nowISO(),
});

export const borrarServicio = (animal, id) => deleteRecord(tablaCria(animal), id);

// La gestación que está abierta, si hay
export const gestacionAbierta = (animal) => (tablaCria(animal) === 'porcicola_camadas'
  ? dbGet('SELECT * FROM porcicola_camadas WHERE cerda_id=? AND fecha_parto_real IS NULL ORDER BY fecha_servicio DESC LIMIT 1', [animal.id])
  : dbGet("SELECT * FROM animal_reproduccion WHERE animal_id=? AND fecha_parto_real IS NULL AND COALESCE(resultado_diagnostico,'')<>'negativo' ORDER BY fecha_servicio DESC LIMIT 1", [animal.id]));

// servicio puede faltar: muchas veces nadie vio la monta. agregar: crea las crías en Animales
export const registrarParto = async (uid, animal, servicio, { fecha, vivas, muertas = 0, agregar = true }) => {
  const nuevos = {};
  await enTransaccion(async () => {
    const tabla = tablaCria(animal);
    const enCerdos = tabla === 'porcicola_camadas';
    const parto = enCerdos
      ? { fecha_parto_real: fecha, lechones_nacidos_vivos: vivas, lechones_nacidos_muertos: muertas }
      : { fecha_parto_real: fecha, num_crias_nacidas: vivas + muertas, num_crias_vivas: vivas, resultado_diagnostico: 'positivo', actualizado_en: nowISO() };
    if (servicio) await updateRecord(tabla, servicio.id, parto);
    else {
      const base = { usuario_id: uid, fecha_servicio: sumarDias(fecha, -(familiaDe(animal).dias || 0)), creado_en: nowISO(), observaciones: 'Servicio no registrado' };
      const { n } = await dbGet('SELECT COALESCE(MAX(numero_camada),0)+1 AS n FROM porcicola_camadas WHERE cerda_id=?', [animal.id]);
      nuevos.servicioId = await insertRecord(tabla, { ...base, ...parto, ...(enCerdos ? { cerda_id: animal.id, numero_camada: n } : { animal_id: animal.id }) });
    }
    await dbRun('UPDATE animales SET num_partos = COALESCE(num_partos,0) + 1, actualizado_en = ? WHERE id = ?', [nowISO(), animal.id]);
    const total = vivas + muertas;
    nuevos.eventoId = await insertRecord('animal_eventos', {
      usuario_id: uid, animal_id: animal.id, tipo: 'parto', titulo: `Parto: ${total} ${total === 1 ? 'cría' : 'crías'}`,
      descripcion: muertas ? `${vivas} vivas y ${muertas} muertas` : null, fecha, creado_en: nowISO(),
    });
    if (agregar && vivas > 0) {
      nuevos.criaId = await insertRecord('animales', {
        usuario_id: uid, especie: animal.especie, nombre_lote: `${vivas > 1 ? 'Crías' : 'Cría'} de ${nombreAnimal(animal)}`, cantidad: vivas,
        etapa_vida: 'cria', fecha_nacimiento: fecha, fecha_ingreso: fecha, ubicacion: animal.ubicacion || null, creado_en: nowISO(), actualizado_en: nowISO(),
      });
    }
  });
  return nuevos;
};

// Deja todo como antes del parto. servicio: como estaba, o null si se creó con el parto
export const deshacerParto = (animal, servicio, { servicioId, eventoId, criaId }) => enTransaccion(async () => {
  const tabla = tablaCria(animal);
  await dbRun('DELETE FROM animal_eventos WHERE id=?', [eventoId]);
  await dbRun('DELETE FROM animales WHERE id=?', [criaId ?? null]);
  await dbRun('UPDATE animales SET num_partos = MAX(0, COALESCE(num_partos,0) - 1) WHERE id=?', [animal.id]);
  if (servicio) { const { id, ...antes } = servicio; await updateRecord(tabla, id, antes); } else await deleteRecord(tabla, servicioId);
});

// ─── Resúmenes por producción ─────────────────────────────
const DIAS_GRAFICA = 14;
const desdeGrafica = () => sumarDias(todayISO(), -DIAS_GRAFICA);

export const resumenLeche = async (uid) => {
  const hoy = todayISO();
  const [animales, gestantes, ultimos, totales, porDia] = await Promise.all([
    animalesActivos(uid),
    dbQuery("SELECT DISTINCT animal_id FROM animal_reproduccion WHERE usuario_id=? AND resultado_diagnostico='positivo' AND fecha_parto_real IS NULL", [uid]),
    dbQuery('SELECT o.*, a.nombre_lote, a.especie FROM animal_ordenos o JOIN animales a ON a.id=o.animal_id WHERE o.usuario_id=? ORDER BY o.fecha DESC, o.sesion DESC, o.id DESC LIMIT 20', [uid]),
    dbGet('SELECT COALESCE(SUM(CASE WHEN fecha=? THEN litros END),0) AS hoy, COALESCE(SUM(litros),0) AS mes FROM animal_ordenos WHERE usuario_id=? AND fecha LIKE ?', [hoy, uid, `${hoy.slice(0, 7)}%`]),
    dbQuery('SELECT fecha, SUM(litros) AS valor FROM animal_ordenos WHERE usuario_id=? AND fecha>? GROUP BY fecha ORDER BY fecha', [uid, desdeGrafica()]),
  ]);
  const bovinos = animales.filter(a => familiaDe(a).clave === 'bovino');
  const ids = new Set(bovinos.map(b => b.id));
  return {
    vacas: animales.filter(a => familiaDe(a).leche), total: bovinos.reduce((s, b) => s + b.cantidad, 0),
    gestantes: gestantes.filter(g => ids.has(g.animal_id)).length, ultimos, ...totales, porDia,
  };
};

export const resumenPostura = async (uid) => {
  const hoy = todayISO();
  const [lotes, ultimos, totales, porDia] = await Promise.all([
    animalesDe(uid, f => f.huevos),
    dbQuery('SELECT p.*, a.nombre_lote, a.especie FROM avicola_postura p JOIN animales a ON a.id=p.animal_id WHERE p.usuario_id=? ORDER BY p.fecha DESC, p.id DESC LIMIT 20', [uid]),
    dbGet('SELECT COALESCE(SUM(CASE WHEN fecha=? THEN huevos_total END),0) AS hoy, COALESCE(SUM(huevos_total),0) AS mes FROM avicola_postura WHERE usuario_id=? AND fecha LIKE ?', [hoy, uid, `${hoy.slice(0, 7)}%`]),
    dbQuery('SELECT fecha, SUM(huevos_total) AS valor FROM avicola_postura WHERE usuario_id=? AND fecha>? GROUP BY fecha ORDER BY fecha', [uid, desdeGrafica()]),
  ]);
  return { lotes, aves: lotes.reduce((s, l) => s + l.cantidad, 0), ultimos, ...totales, porDia };
};

export const resumenCamadas = async (uid) => {
  const [cerdos, camadas] = await Promise.all([
    animalesDe(uid, f => f.camadas),
    dbQuery('SELECT c.*, a.nombre_lote, a.especie FROM porcicola_camadas c JOIN animales a ON a.id=c.cerda_id WHERE c.usuario_id=? ORDER BY c.fecha_servicio DESC, c.id DESC LIMIT 30', [uid]),
  ]);
  const paridas = camadas.filter(c => c.lechones_nacidos_vivos != null);
  return {
    cerdos, total: cerdos.reduce((s, c) => s + c.cantidad, 0), camadas, gestantes: camadas.filter(c => !c.fecha_parto_real).length,
    promedio: paridas.length ? paridas.reduce((s, c) => s + c.lechones_nacidos_vivos, 0) / paridas.length : null,
  };
};

// Partos esperados entre dos fechas, de todas las especies
export const partosEntre = (uid, desde, hasta) => dbQuery(`SELECT a.id, a.especie, a.nombre_lote, p.fecha FROM (
    SELECT animal_id, fecha_probable_parto AS fecha FROM animal_reproduccion WHERE usuario_id=? AND fecha_parto_real IS NULL AND COALESCE(resultado_diagnostico,'')<>'negativo'
    UNION ALL SELECT cerda_id, fecha_probable_parto FROM porcicola_camadas WHERE usuario_id=? AND fecha_parto_real IS NULL) p
  JOIN animales a ON a.id=p.animal_id WHERE a.estado='activo' AND p.fecha BETWEEN ? AND ? ORDER BY p.fecha`, [uid, uid, desde, hasta]);

// Próximas dosis entre dos fechas. Solo cuenta la última aplicación de cada producto
export const dosisEntre = (uid, desde, hasta) => dbQuery(`SELECT e.titulo, e.proxima_dosis AS fecha, a.id, a.especie, a.nombre_lote FROM animal_eventos e
  JOIN animales a ON a.id=e.animal_id AND a.estado='activo' WHERE e.usuario_id=? AND e.proxima_dosis BETWEEN ? AND ?
    AND NOT EXISTS (SELECT 1 FROM animal_eventos m WHERE m.animal_id=e.animal_id AND m.titulo=e.titulo COLLATE NOCASE AND m.fecha>e.fecha)
  ORDER BY e.proxima_dosis`, [uid, desde, hasta]);
