// src/flor/registrar.js
// Guarda lo que Flor propuso y la persona confirmó. Cada registro se puede deshacer.
import {
  borrarOrdeno, borrarPeso, borrarPostura, deshacerParto, gestacionAbierta, leerAnimal, registrarOrdeno, registrarParto, registrarPeso, registrarPostura, registrarSalida,
} from '../datos/animales';
import { HORAS_JORNAL, TIPO_INGRESO } from '../datos/catalogos';
import { borrarAbono, eliminarDeuda, guardarAbono, guardarDeuda, leerDeuda } from '../datos/deudas';
import { eliminarDelLibro, guardarGasto, guardarIngreso } from '../datos/finanzas';
import { borrarLluvia, registrarLluvia } from '../datos/finca';
import { borrarMovimiento, registrarMovimiento } from '../datos/inventario';
import { borrarLabor, borrarPago, leerPersona, registrarLabor, registrarPago } from '../datos/personas';
import { eliminarTarea, guardarTarea } from '../datos/tareas';
import { fechaCercana } from '../utils/fechas';
import { conUnidad, formatCurrency, formatNumber, plural } from '../utils/numeros';
import { ICONO_CATEGORIA, ICONO_EVENTO, ICONO_INGRESO } from '../utils/iconos';

const UNIDAD_CORTA = { kilos: 'kg', kilo: 'kg', kgs: 'kg', litro: 'litros', lts: 'litros', lt: 'litros', bulto: 'bultos', libra: 'libras', unidad: 'unidades' };
const unidad = (u) => (u ? UNIDAD_CORTA[u] || u : null);

// Lo que se muestra antes de guardar: { titulo, icono, valor, filas }
export const describir = ({ clase, datos: d }) => {
  const cuando = d.fecha && ['Cuándo', fechaCercana(d.fecha)];
  const cantidad = d.cantidad > 0 && clase !== 'huevos' && ['Cantidad', `${formatNumber(d.cantidad)} ${unidad(d.unidad) || ''}`.trim()];
  const tarjetas = {
    gasto: () => ({ titulo: 'Gasto', icono: ICONO_CATEGORIA[d.categoria] || 'gasto', valor: formatCurrency(d.valor), filas: [['En', d.categoria], d.descripcion && ['Detalle', d.descripcion], d.para && ['Para', d.para], cantidad, cuando] }),
    ingreso: () => ({ titulo: 'Ingreso', icono: ICONO_INGRESO[d.tipo] || 'bolsa', valor: formatCurrency(d.valor), filas: [['Por', TIPO_INGRESO[d.tipo]], d.descripcion && ['Detalle', d.descripcion], d.para && ['De', d.para], cantidad, d.comprador && ['A', d.comprador], cuando] }),
    deuda: () => ({ titulo: d.tipo === 'me_deben' ? 'Te deben' : 'Debes', icono: 'fiado', valor: formatCurrency(d.valor), filas: [[d.tipo === 'me_deben' ? 'Quién' : 'A quién', d.persona], d.concepto && ['Por', d.concepto], cuando] }),
    abono: () => ({ titulo: d.tipo === 'me_deben' ? `Pago de ${d.persona}` : `Pago a ${d.persona}`, icono: 'fiado', valor: formatCurrency(d.valor), filas: [['Le quedan', formatCurrency(Math.max(0, d.saldo - d.valor))], cuando] }),
    ordeno: () => ({ titulo: 'Ordeño', icono: 'leche', valor: `${formatNumber(d.litros)} L`, filas: [['De', d.animal], ['Jornada', d.sesion === 'am' ? 'Mañana' : 'Tarde'], cuando] }),
    huevos: () => ({ titulo: 'Huevos', icono: 'huevo', valor: formatNumber(d.huevos), filas: [['De', d.animal], d.rotos > 0 && ['Rotos', formatNumber(d.rotos)], cuando] }),
    peso: () => ({ titulo: 'Peso', icono: 'peso', valor: `${formatNumber(d.peso)} kg`, filas: [['De', d.animal], cuando] }),
    lluvia: () => ({ titulo: 'Lluvia', icono: 'lluvia', valor: `${formatNumber(d.mm)} mm`, filas: [cuando] }),
    uso: () => ({ titulo: 'Salida de bodega', icono: 'caja', valor: conUnidad(d.cantidad, d.unidad), filas: [['De', d.nombre], ['Quedan', conUnidad(Math.max(0, d.disponible - d.cantidad), d.unidad)], cuando] }),
    labor: () => ({ titulo: `Trabajo de ${d.persona}`, icono: 'trabajador', valor: formatCurrency(d.jornal * d.dias), filas: [['Tiempo', plural(d.dias, 'día', 'días')], ['Jornal', formatCurrency(d.jornal)], d.descripcion && ['En', d.descripcion], cuando] }),
    pago: () => ({ titulo: `Pago a ${d.persona}`, icono: 'trabajador', valor: formatCurrency(d.valor), filas: [['Le quedas debiendo', formatCurrency(Math.max(0, d.saldo - d.valor))], cuando] }),
    venta: () => ({ titulo: 'Venta de animales', icono: 'vaca', valor: formatCurrency(d.valor), filas: [['Se va', d.cantidad > 1 ? `${formatNumber(d.cuantos)} de ${d.animal}` : d.animal], d.comprador && ['A', d.comprador], cuando] }),
    muerte: () => ({ titulo: 'Se murió', icono: 'alerta', valor: d.cantidad > 1 ? `${formatNumber(d.cuantos)} de ${d.animal}` : d.animal, filas: [d.cantidad > d.cuantos && ['Quedan', formatNumber(d.cantidad - d.cuantos)], cuando] }),
    parto: () => ({ titulo: `Parto de ${d.animal}`, icono: 'parto', valor: plural(d.vivas, 'cría', 'crías'), filas: [['Se agregan a', 'Animales'], cuando] }),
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
  if ((clase === 'venta' || clase === 'muerte') && d.cuantos > d.cantidad) return `En ${d.animal} hay ${plural(d.cantidad, 'animal', 'animales')}. Revisa el número.`;
  if (clase === 'abono' && d.valor > d.saldo) return `La deuda es de ${formatCurrency(d.saldo)}, menos de lo que me dices. Revisa el valor.`;
  if (clase === 'huevos' && d.cantidad > 1 && d.huevos > d.cantidad * 2) return `Son ${plural(d.huevos, 'huevo', 'huevos')} para ${plural(d.cantidad, 'gallina', 'gallinas')}. Revisa el número.`;
  return null;
};
const normalUnidad = (u) => (unidad(u) || '').replace(/e?s$/, '');

// Cada uno guarda con el servicio de su tema y devuelve cómo deshacerlo
const GUARDAR = {
  gasto: async (uid, d) => {
    const id = await guardarGasto(uid, null, {
      categoria: d.categoria, descripcion: d.descripcion || d.categoria, valor: d.valor, cantidad: d.cantidad, unidad_cantidad: unidad(d.unidad), fecha: d.fecha, cultivo_id: d.cultivo_id, animal_id: d.animal_id,
    });
    return () => eliminarDelLibro('gastos', id);
  },
  ingreso: async (uid, d) => {
    const id = await guardarIngreso(uid, null, {
      tipo: d.tipo, descripcion: d.descripcion || TIPO_INGRESO[d.tipo], valor_total: d.valor, cantidad: d.cantidad, unidad: unidad(d.unidad),
      precio_unitario: d.cantidad > 0 ? Math.round((d.valor / d.cantidad) * 100) / 100 : null, comprador: d.comprador, fecha: d.fecha, cultivo_id: d.cultivo_id, animal_id: d.animal_id,
    });
    return () => eliminarDelLibro('ingresos', id);
  },
  deuda: async (uid, d) => {
    const id = await guardarDeuda(uid, null, { tipo: d.tipo, persona: d.persona, concepto: d.concepto || null, valor: d.valor, fecha: d.fecha });
    return () => eliminarDeuda(id);
  },
  abono: async (uid, d) => { const id = await guardarAbono(await leerDeuda(d.deuda_id), d); return () => borrarAbono(id); },
  ordeno: async (uid, d) => { const id = await registrarOrdeno(uid, d.animal_id, d); return () => borrarOrdeno(id); },
  huevos: async (uid, d) => { const id = await registrarPostura(uid, d.animal_id, { ...d, aves: d.cantidad }); return () => borrarPostura(id); },
  peso: async (uid, d) => { const id = await registrarPeso(uid, d.animal_id, d); return () => borrarPeso(id, d.animal_id); },
  lluvia: async (uid, d) => { const id = await registrarLluvia(uid, d); return () => borrarLluvia(id); },
  uso: async (uid, d) => { const id = await registrarMovimiento(uid, d.inventario_id, { tipo: 'salida', cantidad: d.cantidad, motivo: 'Uso en la finca', fecha: d.fecha }); return () => borrarMovimiento(id); },
  tarea: async (uid, { titulo, tipo = 'otro', fecha, hora, animal_id = null, cultivo_id = null }) => { const id = await guardarTarea(uid, null, { titulo, tipo, fecha, hora, animal_id, cultivo_id }); return () => eliminarTarea(id); },
  labor: async (uid, d) => { const id = await registrarLabor(uid, d.persona_id, { descripcion: d.descripcion || 'Jornal', fecha: d.fecha, horas: d.dias * HORAS_JORNAL, jornal: d.jornal }); return () => borrarLabor(id); },
  pago: async (uid, d) => { const id = await registrarPago(uid, await leerPersona(d.persona_id), { concepto: 'Jornales', valor: d.valor, fecha: d.fecha }); return () => borrarPago(id); },
  venta: async (uid, d) => (await registrarSalida(uid, await leerAnimal(d.animal_id), { motivo: 'venta', cantidad: d.cuantos, fecha: d.fecha, valor: d.valor, comprador: d.comprador })).deshacer,
  muerte: async (uid, d) => (await registrarSalida(uid, await leerAnimal(d.animal_id), { motivo: 'muerte', cantidad: d.cuantos, fecha: d.fecha })).deshacer,
  parto: async (uid, d) => {
    const animal = await leerAnimal(d.animal_id);
    const servicio = await gestacionAbierta(animal);
    const nuevos = await registrarParto(uid, animal, servicio, { fecha: d.fecha, vivas: d.vivas });
    return () => deshacerParto(animal, servicio, nuevos);
  },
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
  labor: d => `Anotado. Le sumé ${formatCurrency(d.jornal * d.dias)} a lo que le debes a ${d.persona}.`,
  pago: d => (d.saldo - d.valor > 0 ? `Listo. A ${d.persona} le quedas debiendo ${formatCurrency(d.saldo - d.valor)}.` : `Listo, quedaste a paz y salvo con ${d.persona}.`),
  venta: d => `Anoté la venta por ${formatCurrency(d.valor)} y actualicé tus animales.`,
  muerte: d => (d.cantidad > d.cuantos ? `Lo siento. En ${d.animal} quedan ${formatNumber(d.cantidad - d.cuantos)}.` : `Lo siento mucho. ${d.animal} ya no aparece entre tus animales activos, pero su historial se conserva.`),
  parto: d => `¡Felicidades! Anoté el parto y agregué ${d.vivas === 1 ? 'la cría' : `las ${d.vivas} crías`} a tus animales.`,
  tarea: d => `Listo, quedó en tus tareas: ${d.titulo}.`,
};

// Devuelve { texto, deshacer }
export const registrar = async (uid, { clase, datos }) => {
  const deshacer = await GUARDAR[clase](uid, datos);
  return { texto: LISTO[clase](datos), deshacer };
};
