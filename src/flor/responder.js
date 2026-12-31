// src/flor/responder.js
// Contesta preguntas con los datos guardados. Cada tema devuelve { texto, filas, ir, sugerencias }.
// Para enseñarle una pregunta nueva: se reconoce en temaDe (entender.js) y se contesta aquí, en TEMAS.
import { dbGet, dbQuery } from '../database/db';
import { dosisEntre, nombreAnimal, partosEntre } from '../datos/animales';
import { cuentasPorCultivo } from '../datos/finanzas';
import { porAgotarse } from '../datos/inventario';
import { tareasPendientes } from '../datos/tareas';
import { lunaDe, costumbreLunar, proximasFases } from '../utils/luna';
import { aISO, cuantoFalta, diasEntre, fechaCercana, formatDate, nombreMes, primerDiaDelMes, sumarDias } from '../utils/fechas';
import { conUnidad, formatCurrency, formatNumber, plural } from '../utils/numeros';

const ir = (label, tab, screen, params) => ({ label, tab, screen, params });
const enDias = (hoy, fecha) => cuantoFalta(fecha, hoy);
const inicial = (t) => t.charAt(0).toUpperCase() + t.slice(1);

const suma = async (tabla, valor, ctx, p, extra = '', params = []) =>
  dbGet(`SELECT COALESCE(SUM(${valor}),0) AS t, COUNT(*) AS n FROM ${tabla} WHERE usuario_id=? AND fecha BETWEEN ? AND ? ${extra}`, [ctx.uid, p.desde, p.hasta, ...params]);

// Compara con los mismos días del mes anterior, que es lo justo a mitad de mes
const mesAnterior = (ctx) => {
  const desde = primerDiaDelMes(ctx.hoy, -1);
  const fin = sumarDias(primerDiaDelMes(ctx.hoy), -1);
  const mismoDia = `${desde.slice(0, 8)}${ctx.hoy.slice(8)}`;
  return { desde, hasta: mismoDia < fin ? mismoDia : fin };
};
const comparar = (ahora, antes) => {
  if (!(antes > 0) || !(ahora > 0)) return '';
  const p = Math.round(((ahora - antes) / antes) * 100);
  return Math.abs(p) < 3 ? ' Vas igual que el mes pasado a esta fecha.' : ` Es ${Math.abs(p)}% ${p > 0 ? 'más' : 'menos'} que el mes pasado a esta fecha.`;
};

const filtro = (q) => {
  if (q.cultivo) return [' AND cultivo_id=?', [q.cultivo.id], ` en ${q.cultivo.nombre}`];
  if (q.animal) return [' AND animal_id=?', [q.animal.id], ` en ${nombreAnimal(q.animal)}`];
  return ['', [], ''];
};

const TEMAS = {
  gastos: async (q, ctx) => {
    const [extra, params, donde] = filtro(q);
    const porCategoria = q.categoria ? ' AND categoria=?' : '';
    const todos = [...params, ...(q.categoria ? [q.categoria] : [])];
    const { t, n } = await suma('gastos', 'valor', ctx, q.periodo, extra + porCategoria, todos);
    const sobre = `${q.categoria ? ` en ${q.categoria.toLowerCase()}` : ''}${donde}`;
    if (!n) return { texto: `No tengo gastos anotados${sobre} ${q.periodo.nombre}.`, sugerencias: q.periodo.explicito ? [] : ['¿Cuánto gasté el mes pasado?'] };
    const grupos = q.categoria ? [] : await dbQuery(`SELECT categoria AS g, SUM(valor) AS t FROM gastos WHERE usuario_id=? AND fecha BETWEEN ? AND ? ${extra} GROUP BY g ORDER BY t DESC LIMIT 4`, [ctx.uid, q.periodo.desde, q.periodo.hasta, ...params]);
    let extraTxt = '';
    if (q.periodo.nombre === 'este mes') { const a = mesAnterior(ctx); extraTxt = comparar(t, (await suma('gastos', 'valor', ctx, a, extra + porCategoria, todos)).t); }
    return { texto: `${inicial(q.periodo.nombre)} has gastado ${formatCurrency(t)}${sobre}.${extraTxt}`, filas: grupos.length > 1 ? grupos.map(g => [g.g, formatCurrency(g.t)]) : [], ir: ir('Ver gastos', 'Finanzas', 'Gastos') };
  },
  ingresos: async (q, ctx) => {
    let [extra, params, donde] = filtro(q);
    if (q.vendido) { extra += ' AND descripcion LIKE ?'; params = [...params, `%${q.vendido.replace(/s$/, '')}%`]; donde += ` por ${q.vendido}`; }
    const { t, n } = await suma('ingresos', 'valor_total', ctx, q.periodo, extra, params);
    if (!n) return { texto: `No tengo ventas ni ingresos anotados${donde} ${q.periodo.nombre}.` };
    let extraTxt = '';
    if (q.periodo.nombre === 'este mes') extraTxt = comparar(t, (await suma('ingresos', 'valor_total', ctx, mesAnterior(ctx), extra, params)).t);
    return { texto: `${inicial(q.periodo.nombre)} han entrado ${formatCurrency(t)}${donde.replace(' en ', ' por ')}, en ${plural(n, 'registro', 'registros')}.${extraTxt}`, ir: ir('Ver ingresos', 'Finanzas', 'Ingresos') };
  },
  balance: async (q, ctx) => {
    const [g, i] = await Promise.all([suma('gastos', 'valor', ctx, q.periodo), suma('ingresos', 'valor_total', ctx, q.periodo)]);
    if (!g.n && !i.n) return { texto: `Todavía no hay cuentas anotadas ${q.periodo.nombre}. Cuéntame el primer gasto o la primera venta.`, sugerencias: ['Gasté 50 mil en abono'] };
    const queda = i.t - g.t;
    return {
      texto: `${inicial(q.periodo.nombre)} ${queda >= 0 ? `te quedan ${formatCurrency(queda)}` : `vas perdiendo ${formatCurrency(-queda)}`}.`,
      filas: [['Entró', formatCurrency(i.t)], ['Salió', formatCurrency(g.t)]], ir: ir('Ver reporte', 'Finanzas', 'Reportes'), sugerencias: ['¿En qué gasto más?', '¿Qué cultivo deja más?'],
    };
  },
  cultivos: async (q, ctx) => {
    if (!ctx.cultivos.length) return { texto: 'Todavía no has anotado cultivos activos.', ir: ir('Agregar cultivo', 'Cultivos', 'CultivoForm') };
    const conCuentas = (await cuentasPorCultivo(ctx.uid)).map(c => ({ ...c, r: c.ingresos - c.gastos }));
    if (!conCuentas.length) return { texto: `Tienes ${plural(ctx.cultivos.length, 'cultivo', 'cultivos')}, pero ningún gasto o venta está ligado a uno. Al anotar, dime para cuál es.`, sugerencias: [`Gasté 40 mil en abono para ${ctx.cultivos[0].nombre}`] };
    return {
      texto: conCuentas[0].r > 0 ? `El que más ha dejado es ${conCuentas[0].nombre}.` : 'Por ahora ningún cultivo ha dejado ganancia. Es normal si todavía no cosechas.',
      filas: conCuentas.slice(0, 5).map(f => [f.nombre, formatCurrency(f.r)]), ir: ir('Ver reporte', 'Finanzas', 'Reportes'),
    };
  },
  leche: async (q, ctx) => {
    const [extra, params] = q.animal ? [' AND animal_id=?', [q.animal.id]] : ['', []];
    const { t, n } = await suma('animal_ordenos', 'litros', ctx, q.periodo, extra, params);
    const quien = q.animal ? `${nombreAnimal(q.animal)} ha dado` : 'Se han ordeñado';
    if (!n) return { texto: `No tengo ordeños anotados ${q.periodo.nombre}.`, sugerencias: ['Ordeñé 8 litros'] };
    const { d } = await dbGet(`SELECT COUNT(DISTINCT fecha) AS d FROM animal_ordenos WHERE usuario_id=? AND fecha BETWEEN ? AND ? ${extra}`, [ctx.uid, q.periodo.desde, q.periodo.hasta, ...params]);
    const porVaca = q.animal ? [] : await dbQuery(`SELECT COALESCE(a.nombre_lote, a.especie) AS g, SUM(o.litros) AS t FROM animal_ordenos o JOIN animales a ON a.id=o.animal_id
      WHERE o.usuario_id=? AND o.fecha BETWEEN ? AND ? GROUP BY o.animal_id ORDER BY t DESC LIMIT 5`, [ctx.uid, q.periodo.desde, q.periodo.hasta]);
    return { texto: `${quien} ${formatNumber(t, 1)} litros ${q.periodo.nombre}${d > 1 ? `, ${formatNumber(t / d, 1)} por día` : ''}.`, filas: porVaca.length > 1 ? porVaca.map(v => [v.g, `${formatNumber(v.t, 1)} L`]) : [], ir: ir('Ver leche', 'Mas', 'LineasBovino') };
  },
  huevos: async (q, ctx) => {
    const { t, n } = await suma('avicola_postura', 'huevos_total', ctx, q.periodo);
    if (!n) return { texto: `No tengo huevos anotados ${q.periodo.nombre}.`, sugerencias: ['Recogí 20 huevos'] };
    return { texto: `${inicial(q.periodo.nombre)} van ${plural(t, 'huevo', 'huevos')}${t >= 30 ? `, unas ${formatNumber(Math.floor(t / 30))} cubetas de 30` : ''}.`, ir: ir('Ver huevos', 'Mas', 'LineasAvicola') };
  },
  deudas: async (q, ctx) => {
    let lista = ctx.deudas.filter(d => !q.lado || d.tipo === q.lado);
    if (q.persona) { const suyas = lista.filter(d => d.persona.toLowerCase().includes(q.persona.toLowerCase())); if (suyas.length) lista = suyas; }
    // Los jornales sin pagar también se deben
    if (q.lado !== 'me_deben') lista = [...lista, ...ctx.jornales.filter(j => !q.persona || j.nombre === q.persona).map(j => ({ tipo: 'debo', persona: `${j.nombre}, jornales`, saldo: j.saldo }))];
    if (!lista.length) return { texto: q.lado === 'debo' ? 'No tienes deudas anotadas.' : q.lado ? 'Nadie te debe, según lo anotado.' : 'No hay fiados ni deudas pendientes.', sugerencias: ['Le fié 50 mil a Carlos'] };
    const total = (tipo) => lista.filter(d => d.tipo === tipo).reduce((s, d) => s + d.saldo, 0);
    const [deben, debo] = [total('me_deben'), total('debo')];
    return {
      texto: [deben && `Te deben ${formatCurrency(deben)}.`, debo && `Debes ${formatCurrency(debo)}.`].filter(Boolean).join(' '),
      filas: lista.slice(0, 6).map(d => [`${d.tipo === 'debo' ? 'A ' : ''}${d.persona}`, formatCurrency(d.saldo)]), ir: ir('Ver fiados', 'Mas', 'Deudas'),
    };
  },
  tareas: async (q, ctx) => {
    const hasta = q.periodo.nombre === 'esta semana' ? sumarDias(q.periodo.desde, 6) : ctx.hoy;
    const lista = (await tareasPendientes(ctx.uid, '0000', hasta)).slice(0, 8);
    if (!lista.length) {
      const [prox] = await tareasPendientes(ctx.uid, sumarDias(hasta, 1), '9999-12-31');
      return { texto: `No tienes tareas pendientes ${hasta === ctx.hoy ? 'para hoy' : 'esta semana'}.${prox ? ` La próxima es "${prox.titulo}", ${enDias(ctx.hoy, prox.fecha)}.` : ''}`, sugerencias: ['Recuérdame revisar la cerca mañana'] };
    }
    return { texto: `Tienes ${plural(lista.length, 'tarea pendiente', 'tareas pendientes')}.`, filas: lista.map(t => [t.titulo, t.fecha < ctx.hoy ? 'Atrasada' : t.hora ? `${fechaCercana(t.fecha)} ${t.hora.slice(0, 5)}` : fechaCercana(t.fecha)]), ir: ir('Ver agenda', 'Mas', 'Tareas') };
  },
  inventario: async (q, ctx) => {
    if (q.producto) return { texto: `Quedan ${conUnidad(q.producto.cantidad_actual, q.producto.unidad)} de ${q.producto.nombre}.`, ir: ir('Ver producto', 'Mas', 'InventarioDetail', { id: q.producto.id }) };
    const bajos = ctx.inventario.filter(porAgotarse).slice(0, 6);
    if (!ctx.inventario.length) return { texto: 'La bodega está vacía en la app. Agrega un producto o suma lo que compres al anotar el gasto.', ir: ir('Agregar producto', 'Mas', 'InventarioForm') };
    return bajos.length
      ? { texto: `Hay que comprar ${plural(bajos.length, 'producto', 'productos')}.`, filas: bajos.map(b => [b.nombre, `Quedan ${conUnidad(b.cantidad_actual, b.unidad)}`]), ir: ir('Ver inventario', 'Mas', 'Inventario') }
      : { texto: `No hay nada por agotarse. Tienes ${plural(ctx.inventario.length, 'producto', 'productos')} en bodega.`, ir: ir('Ver inventario', 'Mas', 'Inventario') };
  },
  precio: async (q, ctx) => {
    const u = await dbGet('SELECT valor, fecha, proveedor FROM gastos WHERE usuario_id=? AND descripcion LIKE ? ORDER BY fecha DESC LIMIT 1', [ctx.uid, `%${q.producto.nombre}%`]);
    if (!q.producto.precio_unitario) return { texto: `No tengo anotado el precio de ${q.producto.nombre}.` };
    return { texto: `La última vez ${q.producto.nombre} salió a ${formatCurrency(q.producto.precio_unitario)} por ${q.producto.unidad}.${u ? ` La compra fue ${enDias(ctx.hoy, u.fecha)}${u.proveedor ? `, en ${u.proveedor}` : ''}.` : ''} El precio de hoy puede ser otro.` };
  },
  partos: async (q, ctx) => {
    const lista = (await partosEntre(ctx.uid, sumarDias(ctx.hoy, -15), '9999-12-31')).slice(0, 5);
    if (!lista.length) return { texto: 'No hay partos anotados. Anota la monta en la ficha del animal y te aviso cuando se acerque.', ir: ir('Ver animales', 'Animales', 'AnimalesList') };
    return { texto: `${nombreAnimal(lista[0])} ${lista[0].fecha < ctx.hoy ? 'debió parir' : 'pariría'} ${enDias(ctx.hoy, lista[0].fecha)}, según la fecha anotada.`, filas: lista.length > 1 ? lista.map(p => [nombreAnimal(p), formatDate(p.fecha)]) : [], ir: ir('Ver animales', 'Animales', 'AnimalesList') };
  },
  vacunas: async (q, ctx) => {
    const [lista, pendientes] = await Promise.all([dosisEntre(ctx.uid, sumarDias(ctx.hoy, -30), '9999-12-31'), tareasPendientes(ctx.uid, '0000', '9999-12-31')]);
    const tareas = pendientes.filter(t => t.tipo === 'vacunacion').slice(0, 5);
    const todo = [...lista.slice(0, 5).map(l => [`${l.titulo}, ${nombreAnimal(l)}`, l.fecha]), ...tareas.map(t => [t.titulo, t.fecha])].sort((a, b) => (a[1] < b[1] ? -1 : 1));
    if (!todo.length) return { texto: 'No hay vacunas programadas.', sugerencias: ['Recuérdame vacunar el ganado el lunes'] };
    return { texto: `Lo próximo es ${enDias(ctx.hoy, todo[0][1])}.`, filas: todo.map(([t, f]) => [t, formatDate(f)]), ir: ir('Ver agenda', 'Mas', 'Tareas') };
  },
  jornales: async (q, ctx) => {
    if (!ctx.jornales.length) return { texto: 'No le debes jornales a nadie.', sugerencias: ctx.personas.length ? [`${ctx.personas[0].nombre} trabajó hoy`] : [] };
    return { texto: `Debes ${formatCurrency(ctx.jornales.reduce((s, j) => s + j.saldo, 0))} en jornales.`, filas: ctx.jornales.slice(0, 6).map(j => [j.nombre, formatCurrency(j.saldo)]), ir: ir('Ver personas', 'Mas', 'Personas'), sugerencias: [`Le pagué a ${ctx.jornales[0].nombre}`] };
  },
  companias: async (q, ctx) => {
    if (!ctx.companias.length) return { texto: 'No tienes ganado en compañía anotado. Ahí puedo sacar lo que le toca a cada socio.', ir: ir('Crear compañía', 'Mas', 'CompaniaForm') };
    const c = q.compania || (ctx.companias.length === 1 ? ctx.companias[0] : null);
    if (!c) return { texto: `Tienes ${plural(ctx.companias.length, 'compañía', 'compañías')}.`, filas: ctx.companias.map(x => [x.nombre, `${plural(x.cuentas.animales, 'animal', 'animales')}, ${formatCurrency(x.cuentas.costo)}`]), ir: ir('Ver compañías', 'Mas', 'Companias') };
    const { cuentas } = c;
    return {
      texto: `En ${c.nombre} hay ${plural(cuentas.animales, 'animal', 'animales')} con ${formatCurrency(cuentas.costo)} invertidos.`,
      filas: [cuentas.costoPorAnimal && ['Cada uno va costando', formatCurrency(cuentas.costoPorAnimal)], cuentas.total.vendidos > 0 && ['Vendidos', formatNumber(cuentas.total.vendidos)],
        cuentas.total.vendidos > 0 && ['Te ha tocado', formatCurrency(c.rol === 'socio' ? cuentas.total.socio : cuentas.total.capital)]].filter(Boolean),
      ir: ir('Ver compañía', 'Mas', 'CompaniaDetail', { id: c.id }),
    };
  },
  animales: async (q, ctx) => {
    const porEspecie = {};
    ctx.animales.forEach(a => { porEspecie[a.especie] = (porEspecie[a.especie] || 0) + a.cantidad; });
    const lista = Object.entries(porEspecie).sort((a, b) => b[1] - a[1]);
    if (!lista.length) return { texto: 'Todavía no has anotado animales.', ir: ir('Agregar animal', 'Animales', 'AnimalForm') };
    return { texto: `Tienes ${plural(lista.reduce((s, x) => s + x[1], 0), 'animal', 'animales')}.`, filas: lista.map(([especie, n]) => [especie, formatNumber(n)]), ir: ir('Ver animales', 'Animales', 'AnimalesList') };
  },
  lluvia: async (q, ctx) => {
    const { t, n } = await suma('lluvias', 'mm', ctx, q.periodo);
    const ultima = await dbGet('SELECT fecha, mm FROM lluvias WHERE usuario_id=? ORDER BY fecha DESC LIMIT 1', [ctx.uid]);
    if (!ultima) return { texto: 'No hay lluvias anotadas. Si tienes pluviómetro, dime cuánto marcó.', sugerencias: ['Llovió 20 milímetros'] };
    return { texto: `${n ? `${inicial(q.periodo.nombre)} van ${formatNumber(t, 1)} mm en ${plural(n, 'aguacero', 'aguaceros')}.` : `No hay lluvias anotadas ${q.periodo.nombre}.`} La última fue ${enDias(ctx.hoy, ultima.fecha)}.`, ir: ir('Ver lluvia y luna', 'Mas', 'LluviaLuna') };
  },
  pronostico: async (q, ctx) => {
    const r = await TEMAS.lluvia({ ...q, periodo: { nombre: 'este mes', desde: primerDiaDelMes(ctx.hoy), hasta: ctx.hoy } }, ctx);
    return { ...r, texto: `No tengo internet para ver el pronóstico. ${r.texto}` };
  },
  luna: async () => {
    const luna = lunaDe();
    const fases = proximasFases(new Date(), 4).map(f => [f.nombre, formatDate(aISO(f.fecha))]);
    return { texto: `Hoy hay ${luna.nombre.toLowerCase()}. ${costumbreLunar(luna.creciente)} Es costumbre, no una regla.`, filas: fases, ir: ir('Ver lluvia y luna', 'Mas', 'LluviaLuna') };
  },
};

export const responder = (q, ctx) => TEMAS[q.tema](q, ctx);

// ─── Lo que Flor cuenta sin que le pregunten ──────────────
// Cada aviso sale de un dato anotado; si no hay suficiente historia, no opina.
export const observar = async (ctx) => {
  const { uid, hoy } = ctx;
  const avisos = [];
  const baja = async (tabla, valor, minimo) => dbQuery(`SELECT t.animal_id, COALESCE(a.nombre_lote, a.especie) AS n,
      SUM(CASE WHEN t.fecha > ? THEN t.${valor} END) * 1.0 / COUNT(DISTINCT CASE WHEN t.fecha > ? THEN t.fecha END) AS ahora,
      SUM(CASE WHEN t.fecha <= ? THEN t.${valor} END) * 1.0 / COUNT(DISTINCT CASE WHEN t.fecha <= ? THEN t.fecha END) AS antes,
      COUNT(DISTINCT CASE WHEN t.fecha > ? THEN t.fecha END) AS d1, COUNT(DISTINCT CASE WHEN t.fecha <= ? THEN t.fecha END) AS d2
    FROM ${tabla} t JOIN animales a ON a.id=t.animal_id AND a.estado='activo'
    WHERE t.usuario_id=? AND t.fecha > ? AND t.fecha < ? GROUP BY t.animal_id HAVING d1 >= 2 AND d2 >= 4 AND ahora < antes * ${minimo}`,
  [...Array(6).fill(sumarDias(hoy, -4)), uid, sumarDias(hoy, -14), hoy]);

  const vencidas = ctx.deudas.filter(d => d.fecha_limite && d.fecha_limite < hoy);
  for (const d of vencidas.slice(0, 2)) {
    avisos.push({ icono: 'fiado', animo: 'pensando', texto: d.tipo === 'me_deben' ? `${d.persona} te debe ${formatCurrency(d.saldo)}. El plazo venció ${enDias(hoy, d.fecha_limite)}.` : `Le debes ${formatCurrency(d.saldo)} a ${d.persona}. El plazo venció ${enDias(hoy, d.fecha_limite)}.`, ir: ir('Ver', 'Mas', 'DeudaDetail', { id: d.id }) });
  }
  for (const v of (await baja('animal_ordenos', 'litros', 0.8)).slice(0, 2)) {
    avisos.push({ icono: 'leche', animo: 'preocupada', texto: `${v.n} está dando menos leche: ${formatNumber(v.ahora, 1)} L por día, antes ${formatNumber(v.antes, 1)}. Dale una mirada.`, ir: ir('Ver', 'Animales', 'AnimalDetail', { id: v.animal_id, ver: 'leche' }) });
  }
  for (const v of (await baja('avicola_postura', 'huevos_total', 0.8)).slice(0, 1)) {
    avisos.push({ icono: 'huevo', animo: 'preocupada', texto: `${v.n}: bajó la postura a ${formatNumber(v.ahora, 0)} huevos por día, antes ${formatNumber(v.antes, 0)}.`, ir: ir('Ver', 'Mas', 'LineasAvicola') });
  }
  const [dosis] = await dosisEntre(uid, hoy, sumarDias(hoy, 7));
  if (dosis) avisos.push({ icono: 'vacuna', texto: `A ${nombreAnimal(dosis)} le toca "${dosis.titulo}" ${enDias(hoy, dosis.fecha)}.`, ir: ir('Ver', 'Animales', 'AnimalDetail', { id: dosis.id, ver: 'historial' }) });

  const [atrasado] = await partosEntre(uid, sumarDias(hoy, -20), sumarDias(hoy, -1));
  if (atrasado) avisos.push({ icono: 'parto', animo: 'pensando', texto: `¿Ya parió ${nombreAnimal(atrasado)}? La fecha era ${enDias(hoy, atrasado.fecha)}.`, ir: ir('Ver', 'Animales', 'AnimalDetail', { id: atrasado.id, ver: 'crias' }) });

  // Una categoría que va muy por encima de lo normal en los tres meses anteriores
  const caro = await dbGet(`SELECT categoria AS g, SUM(CASE WHEN fecha>=? THEN valor ELSE 0 END) AS ahora, SUM(CASE WHEN fecha<? THEN valor ELSE 0 END)/3.0 AS antes,
      COUNT(DISTINCT CASE WHEN fecha<? THEN substr(fecha,1,7) END) AS meses FROM gastos WHERE usuario_id=? AND fecha>=? AND fecha<=? GROUP BY g
    HAVING meses>=2 AND ahora>antes*1.5 AND ahora-antes>=50000 ORDER BY ahora-antes DESC LIMIT 1`, [...Array(3).fill(primerDiaDelMes(hoy)), uid, primerDiaDelMes(hoy, -3), hoy]);
  if (caro) avisos.push({ icono: 'gasto', animo: 'sorprendida', texto: `En ${nombreMes(hoy)} llevas ${formatCurrency(caro.ahora)} en ${caro.g.toLowerCase()}. Lo normal es ${formatCurrency(caro.antes)} al mes.`, ir: ir('Ver', 'Finanzas', 'Gastos') });

  const lluvia = await dbGet('SELECT MAX(fecha) AS f, COUNT(*) AS n FROM lluvias WHERE usuario_id=? AND fecha>=?', [uid, sumarDias(hoy, -60)]);
  if (lluvia.n >= 3 && diasEntre(lluvia.f, hoy) >= 10 && ctx.cultivos.length) avisos.push({ icono: 'lluvia', animo: 'pensando', texto: `Van ${diasEntre(lluvia.f, hoy)} días sin lluvia anotada. Revisa si hace falta regar.`, ir: ir('Ver', 'Mas', 'LluviaLuna') });

  const luna = lunaDe();
  if (luna.esHoy) avisos.push({ icono: 'luna', animo: 'guino', texto: `Hoy es ${luna.nombre.toLowerCase()}. ${costumbreLunar(luna.creciente)}`, ir: ir('Ver', 'Mas', 'LluviaLuna') });
  return avisos;
};
