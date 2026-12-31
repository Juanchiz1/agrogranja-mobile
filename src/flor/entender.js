// src/flor/entender.js
// Convierte lo que la persona escribe o dicta en una intención. No toca la base de datos:
// recibe el contexto de la finca (nombres de animales, cultivos, productos y personas).
import { familiaDe } from '../datos/catalogos';
import { normalizar, borrar, extraerNumeros, extraerFecha, extraerHora, extraerPeriodo, buscarNombres, mayuscula, limpiar } from './texto';

// ─── Vocabulario ──────────────────────────────────────────
const CATEGORIAS = [
  ['Medicamentos animales', /\b(ivermectina|purga\w*|purgante|desparasit\w*|medicinas?|medicamentos?|antibiotico\w*|garrapaticida|vitaminas?|vacunas?|oxitetraciclina|suero)\b/],
  ['Veterinario', /\bveterinari[oa]\w*\b/],
  ['Semillas', /\b(semillas?|colinos?|plantulas?|esquejes?)\b/],
  ['Fertilizantes', /\b(abonos?|urea|fertilizantes?|gallinaza|triple|dap|cal agricola|compost)\b/],
  ['Plaguicidas', /\b(venenos?|herbicidas?|insecticidas?|fungicidas?|glifosato|matamaleza|plaguicidas?|garrapatas?)\b/],
  ['Combustible', /\b(gasolina|acpm|diesel|combustible)\b/],
  ['Transporte', /\b(fletes?|transportes?|pasajes?|acarreos?|viajes?|camion|mototaxi)\b/],
  ['Mano de obra', /\b(jornal\w*|trabajador\w*|obreros?|peon\w*|mano de obra|nomina|sueldo|limpieza|cerca[sr]?|vaquero|ordenador)\b/],
  ['Alimento animal', /\b(concentrados?|purina|melaza|sal|silo|heno|pasto|cuido|alimentos?|comida|levante)\b/],
  ['Herramientas', /\b(herramientas?|machetes?|palas?|azadon\w*|mangueras?|alambres?|grapas?|puntillas?|fumigadora|baldes?|guadana|carretilla)\b/],
  ['Servicios', /\b(luz|energia|agua|internet|recibos?|servicios?|celular|gas)\b/],
  ['Arriendo', /\b(arriendos?|alquiler\w*|pastaje)\b/],
  ['Impuestos', /\b(impuestos?|predial)\b/],
];
export const categoriaDe = (norm) => CATEGORIAS.find(([, r]) => r.test(norm))?.[0] || null;

const ESPECIES = /\b(vacas?|toros?|terner[oa]s?|novill[oa]s?|res|reses|cerd[oa]s?|marranos?|lechones?|lechon|gallinas?|pollos?|chivos?|cabras?|ovejas?|carneros?|conejos?|caballos?|yeguas?|mulas?|burros?|pavos?|patos?|peces|cachamas?|tilapias?|ganado)\b/;
const tipoDeVenta = (norm, cultivos) => {
  if (/\b(leche|litros?|huevos?|queso|suero|miel|cubetas?)\b/.test(norm)) return 'produccion_animal';
  if (ESPECIES.test(norm)) return 'animal';
  if (cultivos.length || /\b(maiz|yuca|platano|name|arroz|frijol|cosecha|tomate|cebolla|aji|patilla|mango|coco|cacao|cafe|papa|ahuyama|berenjena)\b/.test(norm)) return 'cosecha_propia';
  return 'venta';
};

const REGLAS_TAREA = [
  ['vacunacion', /\bvacun/], ['riego', /\b(regar|riego|riegue)/], ['fertilizacion', /\b(abonar|fertiliz|urea|abono)/],
  ['fumigacion', /\b(fumig|veneno)/], ['cosecha', /\b(cosech|recoger|arrancar)/], ['poda', /\b(podar|poda|deshoj)/],
  ['visita_veterinario', /\bveterinari/], ['siembra', /\b(sembrar|siembra)/],
];

const PREGUNTA = /\?|^\W*(cuant\w*|cual\w*|que|quien\w*|cuando|como|donde|dime|dame|muestra\w*|ver|hay|a quien|en que|a cuanto)\b/;
const RECORDAR = /^\W*(?:por favor )?(recuerdame|recordarme|recordar|acuerdame|agendame|agendar?|programar?|(?:anota|apunta|crea|pon)(?:me)?(?: una| la)? tarea|tarea(?= ?:| de | para | )|tengo que|hay que|toca|no me dejes olvidar|avisame)\b(?:\s*(?:que|de|:))?/;
const COMPRA = /\b(compre|compramos|gaste|gastamos|pague|pagamos|gasto|costo|costaron|se fueron|se me fueron|inverti|compra|pago)\b/;
const VENTA = /\b(vendi|vendimos|venta|vendieron|recibi|recibimos|cobre|ingreso|ingresaron|me dieron|nos dieron|me entraron|me pagaron|nos pagaron|me pago|nos pago)\b/;
const USO = /\b(use|usamos|gaste|gastamos|aplique|aplicamos|eche|echamos|saque|sacamos|consumi|consumieron|se gastaron|se acabaron)\b/;
const ME_DEBEN = /\b(fie|fiamos|me deben?|nos deben?|quedo debiendo|quedaron debiendo|le preste|preste|le vendi\b.*\bfiad[oa]s?|vendi\b.*\bfiad[oa]s?)\b/;
const DEBO = /\b(le debo|debo|les debo|debemos|me fiaron|me fio|me prestaron|me presto|quede debiendo|compre\b.*\bfiad[oa]s?)\b/;
const ME_ABONAN = /\b(?:me|nos) (?:abono|abonaron|pago|pagaron)\b/;
const ABONO = /\b(?:le )?(?:abone|pague)\b/;

// ─── Piezas de la frase ───────────────────────────────────
const elegirPlata = (norm, numeros) => {
  const libres = numeros.filter(n => !n.suelto && !(n.unidad && !n.plata));
  const plata = libres.filter(n => n.plata).sort((a, b) => b.valor - a.valor)[0] || libres.sort((a, b) => b.valor - a.valor)[0];
  if (!plata) return null;
  // Al hablar se dice "85" por 85 mil
  const valor = !plata.plata && plata.valor < 1000 ? plata.valor * 1000 : plata.valor;
  const antes = norm.slice(0, plata.ini);
  const cadaUno = /\ba\s*$/.test(antes) || /^\s*(?:cada|c\/u|(?:el|la|por|x) (?:kilo|litro|bulto|arroba|cubeta|saco|unidad|libra|uno|una))\b/.test(norm.slice(plata.fin));
  return { ...plata, valor, cadaUno };
};

// "Un ternero" no necesita cantidad
const elegirCantidad = (numeros, plata) => numeros.find(n => n.ini !== plata?.ini && n.unidad && !n.suelto) || null;

const quitarPlata = (texto, norm, plata) => {
  let ini = plata.ini;
  const antes = norm.slice(0, ini).match(/\b(a|por|en|de|fueron|son)\s*$/);
  if (antes) ini = antes.index;
  const despues = norm.slice(plata.fin).match(/^\s*(cada un[oa]|c\/u|(?:el|la|por|x) (?:kilo|litro|bulto|arroba|cubeta|saco|unidad|libra))\b/);
  return borrar(texto, ini, plata.fin + (despues ? despues[0].length : 0));
};

const VERBOS_INICIO = /^\W*(?:hoy |ayer )?(?:yo )?(?:me |nos |le |se )?(?:gaste|gastamos|compre|compramos|pague|pagamos|gasto|compra|pago|costo|costaron|fueron|inverti|vendi|vendimos|venta|recibi|recibimos|cobre|ingreso|dieron|entraron|pagaron|use|usamos|aplique|eche|saque)\b/;
const descripcion = (texto) => {
  let t = limpiar(texto);
  const verbo = normalizar(t).match(VERBOS_INICIO);
  if (verbo) t = limpiar(t.slice(verbo[0].length));
  t = t.replace(/^(?:(?:en|de|del|por|para|a|al|la|el|los|las|un|una|unos|unas|y)\s+)+/i, '').replace(/(?:\s+(?:en|de|del|por|para|a|al|la|el|y|con))+$/i, '');
  return t.length > 1 ? mayuscula(limpiar(t)) : '';
};

const nombrePropio = (t) => t.split(' ').map(p => (/^(de|del|la|el)$/i.test(p) ? p.toLowerCase() : mayuscula(p))).join(' ');

const persona = (texto, norm, conocidas) => {
  const [conocida] = buscarNombres(norm, conocidas, p => p.nombre);
  if (conocida) return conocida.nombre;
  const NOMBRE = "([a-záéíóúñü]+(?: [a-záéíóúñü]+){0,3}?)";
  const FIN = '(?=\\s+(?:por|de|en|que|me|nos|le|con|para|un|una|unos|unas|dos|tres|cuatro|cinco|hoy|ayer|\\d)\\b|\\s*[,.;$\\d]|\\s*$)';
  const patrones = [
    new RegExp(`^\\W*(?:que )?${NOMBRE}\\s+(?:me|nos)\\s+(?:debe|deben|quedó|quedo|abonó|abono|pagó|pago|fió|fio|prestó|presto)`, 'i'),
    new RegExp(`(?:^|\\s)(?:a|al|a la|a el)\\s+(?!(?:mil|crédito|credito)\\b)${NOMBRE}${FIN}`, 'i'),
    new RegExp(`(?:fiaron|prestaron)\\s+en\\s+(${NOMBRE})${FIN}`, 'i'),
  ];
  for (const r of patrones) {
    const m = texto.replace(/\s+/g, ' ').match(r);
    const nombre = m && limpiar(m[1].replace(/^(?:la|el|los|las)\s+/i, ''));
    if (nombre && nombre.length > 1) return nombrePropio(nombre);
  }
  return null;
};

// Por qué fue el fiado: la frase sin la plata, la persona ni el verbo
const conceptoDe = (texto, quien) => {
  let t = texto.replace(/\s+/g, ' ').replace(/\bfiad[oa]s?\b/gi, ' ');
  if (quien) t = t.replace(new RegExp(`(?:\\b(?:a la|a el|al|a|en el|en la|en)\\s+)?${quien.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-záéíóúñ])`, 'i'), ' ');
  t = limpiar(t).replace(/^(?:que )?(?:(?:le|les|me|nos)\s+)?(?:fié|fie|fiamos|deben?|debo|debemos|quedó debiendo|quedo debiendo|quedaron debiendo|quedé debiendo|quede debiendo|vendí|vendi|presté|preste|prestó|presto|prestaron|fiaron|fió|fio|compré|compre)(?![a-záéíóúñ])/i, '');
  return descripcion(t) || null;
};

// ─── Preguntas ────────────────────────────────────────────
const temaDe = (norm, ctx) => {
  const [producto] = buscarNombres(norm, ctx.inventario, i => i.nombre);
  if (/\b(menguante|creciente|luna)\b/.test(norm)) return { tema: 'luna' };
  if (/\b(llueve|llovera|va a llover|clima|pronostico)\b/.test(norm)) return { tema: 'pronostico' };
  if (/\b(lluvias?|llovio|llovido)\b/.test(norm)) return { tema: 'lluvia' };
  if (/\b(compania|socios?|cuadres?)\b/.test(norm) || buscarNombres(norm, ctx.companias || [], c => c.nombre).length) return { tema: 'companias', compania: buscarNombres(norm, ctx.companias || [], c => c.nombre)[0] || null };
  if (/\b(jornales|trabajadores|nomina)\b/.test(norm) && !/\b(gast|cuesta)/.test(norm)) return { tema: 'jornales' };
  if (/\b(deb[eo]n?|debemos|fiad\w*|deudas?|prestad\w*)\b/.test(norm)) {
    return { tema: 'deudas', lado: /\b(debo|debemos|mis deudas)\b/.test(norm) ? 'debo' : /\b(me|nos) deben?\b|\bfiad/.test(norm) ? 'me_deben' : null, persona: buscarNombres(norm, ctx.deudas, d => d.persona)[0]?.persona || buscarNombres(norm, ctx.jornales || [], j => j.nombre)[0]?.nombre || null };
  }
  if (/\b(cuesta|cuestan|vale|valen|precio)\b/.test(norm)) return producto ? { tema: 'precio', producto } : null;
  if (/\b(mejor|mas)\b/.test(norm) && /\b(vacas?|leche)\b/.test(norm) && !/\bvend/.test(norm)) return { tema: 'leche' };
  if (/\b(mejor|rentable\w*|conviene|mas plata|deja mas|deja menos|peor)\b/.test(norm) && !/\bgast/.test(norm)) return { tema: 'cultivos' };
  if (/\b(pare|paren|partos?|parir|crias?|prenad[ao]s?|gestacion)\b/.test(norm)) return { tema: 'partos' };
  if (/\b(vacun\w+)\b/.test(norm) && !/\bgast|\bcuesta|\bqueda/.test(norm)) return { tema: 'vacunas' };
  if (/\b(tareas?|pendientes?|agenda|tengo que hacer|toca hacer|hay que hacer|para hacer)\b/.test(norm)) return { tema: 'tareas' };
  if (/\b(agot\w*|acaba\w*|inventario|bodega|falta comprar|hay que comprar|debo comprar)\b/.test(norm) || (producto && /\b(queda\w*|hay|tengo)\b/.test(norm))) return { tema: 'inventario', producto };
  const entro = /\b(vend\w+|entr[oa]\w*|ingres\w+|recib\w+|cobr\w+)\b/.test(norm);
  if (/\b(gast\w+|sali\w*|compr\w+|pagu?\w*|invert\w+|se me va|se va)\b/.test(norm) && !entro) return { tema: 'gastos' };
  if (entro) return { tema: 'ingresos' };
  if (/\bhuevos?\b|\bpostura\b/.test(norm)) return { tema: 'huevos' };
  if (/\b(leche|litros|orden\w*)\b/.test(norm)) return { tema: 'leche' };
  if (/\b(gane|ganamos|ganancias?|h(?:e|emos) ganado|ganando|(?:me|nos) (?:va )?queda\w*|balance|utilidad|cuentas|resumen|reporte|vamos|voy|va la finca|perd\w+|sobr\w+)\b/.test(norm)) return { tema: 'balance' };
  if (ESPECIES.test(norm) || /\banimal/.test(norm)) return { tema: 'animales' };
  if (/\b(cultivos?|sembrad\w*|lotes?)\b/.test(norm)) return { tema: 'cultivos' };
  return null;
};

const consulta = (norm, ctx) => {
  const tema = temaDe(norm, ctx);
  if (!tema) return null;
  const [cultivo, otro] = buscarNombres(norm, ctx.cultivos, c => c.nombre);
  const [animal, otroAnimal] = buscarNombres(norm, ctx.animales, a => a.nombre_lote);
  return {
    clase: 'consulta', ...tema, periodo: extraerPeriodo(norm, ctx.hoy), categoria: categoriaDe(norm),
    cultivo: otro ? null : cultivo || null, animal: otroAnimal ? null : animal || null,
    vendido: norm.match(/\b(leche|huevos|queso|miel)\b/)?.[1] || null,
  };
};

// ─── Trabajo, ventas de animales, muertes y partos ────────
const TRABAJO = /\b(trabajo|trabajaron|trabajamos|jornaleo|jornalearon|hizo \S+ (?:dias?|jornal\w*)|echo \S+ (?:dias?|jornal\w*))\b/;

// "José Manuel trabajó 3 días a 60 mil limpiando el potrero"
const trabajo = (t, n, { numeros, plata, fecha }, ctx) => {
  const [quien] = buscarNombres(n, ctx.personas, p => p.nombre);
  if (!quien) return null;
  const tiempo = numeros.find(x => /^(dias?|jornal|jornales|horas?)$/.test(x.unidad || ''));
  const dias = !tiempo ? 1 : /^hora/.test(tiempo.unidad) ? Math.round((tiempo.valor / 8) * 100) / 100 : tiempo.valor;
  const que = t.slice(n.match(TRABAJO).index).match(/\b(?:en|limpi[a-zá]+|sembr[a-zá]+|orde[ñn][a-zá]+|arregl[a-zá]+|recog[a-zá]+|cort[a-zá]+|fumig[a-zá]+|cerc[a-zá]+)\b.*/i)?.[0];
  const datos = { persona_id: quien.id, persona: quien.nombre, dias, jornal: plata?.valor ?? quien.valor_jornal ?? null, descripcion: que ? descripcion(plata ? que.replace(/\s+a\s+[\d$][\d.,]*(?:\s*mil)?\s*$/i, '') : que) : '', fecha };
  return { clase: 'labor', datos, falta: datos.jornal ? null : 'jornal' };
};

const VENDIDO = '(?:vendi|vendimos|se vendio|se vendieron)';
// Solo si lo vendido es el animal y no algo suyo: "vendí a Canela", pero no "vendí un ternero de Canela"
const vendeAnimal = (n, animales) => {
  if (animales.length !== 1) return false;
  const nombre = normalizar(animales[0].nombre_lote || '').split(/[^a-z]+/).filter(p => p.length >= 3).map(p => p.replace(/e?s$/, '')).join('|');
  return Boolean(nombre) && new RegExp(`\\b${VENDIDO}\\s+(?:(?:\\d+|[a-z]+)\\s+)?(?:(?:a|al|la|las|el|los|mi|mis|de|vacas?|toros?|novill[oa]s?|cerd[oa]s?|gallinas?|marran[oa]s?|yeguas?|caballos?|terner[oa]s?)\\s+){0,3}(?:${nombre})`).test(n)
    && !/\b(?:leche|huevos?|queso|cubetas?|crias?|lechones?)\b/.test(n) && !(/\bterner|\bnovill/.test(n) && !/terner|novill/.test(nombre));
};

const candidatosDe = (n, animales, ctx) => {
  if (animales.length) return animales;
  const { clave } = familiaDe(n);
  return clave === 'otro' ? [] : ctx.animales.filter(a => familiaDe(a).clave === clave);
};

const suceder = (n, suceso, { numeros, animales, fecha }, ctx) => {
  const cuantos = numeros.find(x => !x.plata)?.valor ?? null;
  if (/^mur|^se/.test(suceso)) {
    const candidatos = candidatosDe(n, animales, ctx);
    return candidatos.length ? porAnimal('muerte', { cuantos: Math.round(cuantos || 1), fecha }, candidatos) : { clase: 'suceso', que: 'muerte' };
  }
  if (/^sem/.test(suceso)) return { clase: 'suceso', que: 'siembra' };
  const madres = (/^pari/.test(suceso) ? candidatosDe(n, animales, ctx) : animales).filter(a => familiaDe(a).dias);
  if (!madres.length) return { clase: 'suceso', que: 'nacimiento' };
  const r = porAnimal('parto', { vivas: cuantos === null ? null : Math.round(cuantos), fecha }, madres);
  if (r.falta || r.datos.vivas) return r;
  return familiaDe(madres[0]).camadas ? { ...r, falta: 'vivas' } : { ...r, datos: { ...r.datos, vivas: 1 } };
};

// ─── Entrada principal ────────────────────────────────────
export const entender = (texto, ctx) => {
  const original = texto.normalize('NFC').trim();
  const norm = normalizar(original);
  if (!norm) return { clase: 'nada' };

  if (/^\W*(hola|buen[oa]s?|buenos dias|buenas tardes|buenas noches|que mas|quiubo|hey|epa)( flor\w*| del campo| dias| tardes| noches)*\W*$/.test(norm)) return { clase: 'saludo' };
  if (/^\W*(muchas )?gracias\b/.test(norm)) return { clase: 'gracias' };
  if (/\b(ayuda|que puedes hacer|que sabes hacer|que haces|como funcionas?|como te uso|quien eres|que te puedo)\b/.test(norm)) return { clase: 'ayuda' };

  const tieneNumero = extraerNumeros(norm).some(n => !n.suelto);

  // Dosis y enfermedades son del veterinario: Flor no aconseja sobre eso
  if (/\b(que dosis|cuanta dosis|dosis de|dosis para|cuant\w+ .*\b(le|les) (doy|aplico|pongo|echo|inyecto)|que le (doy|aplico|pongo|echo)|que remedio)\b/.test(norm)) return { clase: 'salud' };
  const enfermo = /\b(enferm\w+|no (?:quiere )?come[r]?|diarrea|fiebre|coje\w*|cojeando|hinchad\w+|herid\w+|con gusanos?|mastitis|aborto|decaid\w+|no se para)\b/.test(norm);
  if (enfermo && !(COMPRA.test(norm) && tieneNumero) && !RECORDAR.test(norm)) {
    const [animal] = buscarNombres(norm, ctx.animales, a => a.nombre_lote);
    return { clase: 'salud', animal: animal || null };
  }

  const recordar = norm.match(RECORDAR);
  if (recordar && !/\?/.test(norm) && !/^\W*tareas?( de| para)? (hoy|manana|la semana|esta semana|pendientes?)\W*$/.test(norm)) {
    let resto = borrar(original, 0, recordar[0].length);
    const hora = extraerHora(normalizar(resto));
    if (hora) resto = borrar(resto, hora.ini, hora.fin);
    const fecha = extraerFecha(normalizar(resto), ctx.hoy, true);
    if (fecha) resto = borrar(resto, fecha.ini, fecha.fin);
    const titulo = mayuscula(limpiar(limpiar(resto).replace(/^(?:(?:en|por|de) la (?:mañana|tarde|noche)\s+)?(?:(?:que|de|para)\s+)?/i, '').replace(/(?:\s+(?:en la|por la|para|el|de))+(?:\s+(?:mañana|tarde|noche))?$/i, '')));
    if (!titulo) return { clase: 'tarea', datos: { fecha: fecha?.fecha || ctx.hoy, hora: hora?.hora || null }, falta: 'titulo' };
    const [animal, otroA] = buscarNombres(norm, ctx.animales, a => a.nombre_lote);
    const [cultivo, otroC] = buscarNombres(norm, ctx.cultivos, c => c.nombre);
    return {
      clase: 'tarea',
      datos: {
        titulo, fecha: fecha?.fecha || ctx.hoy, hora: hora?.hora || null, tipo: REGLAS_TAREA.find(([, r]) => r.test(norm))?.[0] || 'otro',
        animal_id: otroA ? null : animal?.id ?? null, cultivo_id: otroC ? null : cultivo?.id ?? null,
      },
    };
  }

  if (/^\W*(elimina\w*|borra\w*|quita\w*|deshaz|deshacer|corrige\w*|cambia\w*|edita\w*)\b/.test(norm)) return { clase: 'editar' };

  const pregunta = PREGUNTA.test(norm);
  if (pregunta) return consulta(norm, ctx) || { clase: 'nada' };

  // Fuera la fecha, para que "el 15" no se lea como una cantidad
  let t = original;
  const hora = extraerHora(norm);
  if (hora) t = borrar(t, hora.ini, hora.fin);
  const encontrada = extraerFecha(normalizar(t), ctx.hoy);
  const fecha = encontrada?.fecha && encontrada.fecha <= ctx.hoy ? encontrada.fecha : ctx.hoy;
  if (encontrada) t = borrar(t, encontrada.ini, encontrada.fin);
  const n = normalizar(t);
  const numeros = extraerNumeros(n);
  const plata = elegirPlata(n, numeros);
  const cantidad = elegirCantidad(numeros, plata);
  const cultivos = buscarNombres(n, ctx.cultivos, c => c.nombre);
  const animales = buscarNombres(n, ctx.animales, a => a.nombre_lote);
  const uno = (lista) => (lista.length === 1 ? lista[0].id : null);
  const nombreUnico = (lista, campo) => (lista.length === 1 ? lista[0][campo] : null);
  const total = plata && (plata.cadaUno && cantidad ? plata.valor * cantidad.valor : plata.valor);

  // Pagos de un fiado que ya está anotado
  const paga = ME_ABONAN.test(n) ? 'me_deben' : ABONO.test(n) ? 'debo' : null;
  if (paga) {
    const [deuda] = buscarNombres(n, ctx.deudas.filter(d => d.tipo === paga), d => d.persona);
    if (deuda) return { clase: 'abono', datos: { deuda_id: deuda.id, persona: deuda.persona, tipo: deuda.tipo, saldo: deuda.saldo, valor: total, fecha }, falta: total ? null : 'valor' };
  }

  // Pagarle a un trabajador lo que se le debe de jornales
  if (paga === 'debo') {
    const [quien] = buscarNombres(n, ctx.jornales || [], j => j.nombre);
    if (quien) return { clase: 'pago', datos: { persona_id: quien.id, persona: quien.nombre, saldo: quien.saldo, valor: total || quien.saldo, fecha } };
  }
  if (TRABAJO.test(n) && !COMPRA.test(n)) {
    const labor = trabajo(t, n, { numeros, plata, fecha }, ctx);
    if (labor) return labor;
  }

  const lado = DEBO.test(n) ? 'debo' : ME_DEBEN.test(n) ? 'me_deben' : null;
  if (lado) {
    const sinPlata = plata ? quitarPlata(t, n, plata) : t;
    const quien = persona(sinPlata, normalizar(sinPlata), ctx.personas);
    if (!plata && !/\b(fie|preste|fiad\w+|fiaron|prestaron)\b/.test(n)) return consulta(norm, ctx);
    return { clase: 'deuda', datos: { tipo: lado, persona: quien, valor: total, concepto: conceptoDe(sinPlata, quien), fecha }, falta: !total ? 'valor' : !quien ? 'persona' : null };
  }

  if (/\b(llovio|llovieron|lluvia|aguacero|cayo un|cayeron|pluviometro)\b/.test(n)) {
    const mm = numeros.find(x => /^(mm|milimetros?|milimetro)$/.test(x.unidad || '')) || numeros.find(x => !x.plata && !x.suelto);
    if (mm || /\b(llovio|aguacero|pluviometro)\b/.test(n)) return { clase: 'lluvia', datos: { mm: mm?.valor ?? null, fecha }, falta: mm ? null : 'mm' };
  }

  const suceso = n.match(/\b(murio|murieron|se me murio|nacio|nacieron|pario|parieron|sembre|sembramos)\b/);
  if (suceso && !plata) return suceder(n, suceso[0], { numeros, animales, fecha }, ctx);

  const vende = VENTA.test(n);
  const compra = COMPRA.test(n);

  if (!vende && !(compra && plata)) {
    const huevos = numeros.find(x => /^(huevos?|cubetas?|cartones|carton|panales|panal)$/.test(x.unidad || ''));
    if (huevos) {
      const rotos = numeros.find(x => /^(rotos|quebrados|partidos)$/.test(x.unidad || '') || /\b(rompieron|quebraron|partieron)\s*$/.test(n.slice(0, x.ini)));
      const lotes = animales.length ? animales : ctx.animales.filter(a => /gallina|ave|codorni|pollo|ponedora/i.test(`${a.especie} ${a.nombre_lote}`));
      return porAnimal('huevos', { huevos: Math.round(huevos.valor * (/^huevo/.test(huevos.unidad) ? 1 : 30)), rotos: rotos?.valor || 0, fecha }, lotes);
    }
    const litros = numeros.find(x => /^(litros?|lts?|l|botellas?)$/.test(x.unidad || ''));
    const deLeche = animales.length > 0 || /\b(leche|orden\w*|dio|dieron)\b/.test(n);
    if (litros && deLeche && !USO.test(n.replace(/\bsaque|sacamos\b/g, ''))) {
      const sesion = /\b(tarde|pm)\b/.test(norm) ? 'pm' : /\bmanana\b|\bam\b/.test(norm) ? 'am' : ctx.hora < 12 ? 'am' : 'pm';
      const vacas = animales.length ? animales : ctx.animales.filter(a => /bovino|vaca|bufal|cabra|caprin/i.test(a.especie));
      return porAnimal('ordeno', { litros: litros.valor, sesion, fecha }, vacas);
    }
    const kilos = numeros.find(x => /^(kilos?|kg|kgs|arrobas?|libras?)$/.test(x.unidad || ''));
    if (/\b(peso|pesa|pesaron|pesan)\b/.test(n) && kilos && animales.length) {
      const factor = /^arroba/.test(kilos.unidad) ? 12.5 : /^libra/.test(kilos.unidad) ? 0.5 : 1;
      return porAnimal('peso', { peso: kilos.valor * factor, fecha }, animales);
    }
  }

  // "Gasté 20 kilos de urea" saca de la bodega; "gasté 20 mil en urea" es plata
  const productos = buscarNombres(n, ctx.inventario, i => i.nombre);
  const usada = numeros.find(x => x.unidad);
  if (USO.test(n) && usada && productos.length && !plata) {
    const p = productos[0];
    return { clase: 'uso', datos: { inventario_id: p.id, nombre: p.nombre, unidad: p.unidad, disponible: p.cantidad_actual, cantidad: usada.valor, dicha: usada.unidad, fecha } };
  }

  const quienPaga = ME_ABONAN.test(n) ? persona(t, n, ctx.personas) : null;
  const limpia = quienPaga ? `Pago de ${quienPaga}` : descripcion(plata ? quitarPlata(t, n, plata) : t);
  const categoria = categoriaDe(n);

  if (vende && vendeAnimal(n, animales)) {
    const [a] = animales;
    const cuantos = numeros.find(x => !x.plata && !x.suelto && x.ini !== plata?.ini)?.valor ?? (a.cantidad === 1 ? 1 : null);
    if (cuantos) return { clase: 'venta', datos: { animal_id: a.id, animal: a.nombre_lote, cantidad: a.cantidad, cuantos, valor: total, comprador: buscarNombres(n, ctx.personas, p => p.nombre)[0]?.nombre || null, fecha }, falta: total ? null : 'valor' };
  }
  if (vende) {
    return {
      clase: 'ingreso',
      datos: {
        tipo: tipoDeVenta(n, cultivos), descripcion: limpia, valor: total, cantidad: cantidad?.valor ?? null, unidad: cantidad?.unidad ?? null,
        fecha, cultivo_id: uno(cultivos), animal_id: uno(animales), para: nombreUnico(cultivos, 'nombre') || nombreUnico(animales, 'nombre_lote'), comprador: buscarNombres(n, ctx.personas, p => p.nombre)[0]?.nombre || null,
      },
      falta: total ? null : 'valor',
    };
  }
  if (compra || (plata && categoria)) {
    return {
      clase: 'gasto',
      datos: {
        categoria, descripcion: limpia, valor: total, cantidad: cantidad?.valor ?? null, unidad: cantidad?.unidad ?? null,
        fecha, cultivo_id: uno(cultivos), animal_id: uno(animales), para: nombreUnico(cultivos, 'nombre') || nombreUnico(animales, 'nombre_lote'),
      },
      falta: !total ? 'valor' : !categoria ? 'categoria' : null,
    };
  }

  return consulta(norm, ctx) || { clase: 'nada' };
};

const porAnimal = (clase, datos, candidatos) => {
  if (candidatos.length === 1) return { clase, datos: { ...datos, animal_id: candidatos[0].id, animal: candidatos[0].nombre_lote || candidatos[0].especie, cantidad: candidatos[0].cantidad } };
  if (!candidatos.length) return { clase: 'sinAnimal', de: clase };
  return { clase, datos, falta: 'animal', opciones: candidatos.slice(0, 8) };
};

// ─── Seguir la conversación ───────────────────────────────
const SI = /^\W*(si|sip|claro|dale|listo|ok|okey|correcto|guarda\w*|anotal[oa]|eso es|asi es|hagale|de una)\b/;
const NO = /^\W*(no|cancela\w*|dejalo|olvidalo|borra\w*)\W*$/;

// Respuesta a algo que Flor preguntó o corrección de lo que propuso. null: es un tema nuevo
export const continuar = (texto, pendiente, ctx) => {
  const original = texto.normalize('NFC').trim();
  const norm = normalizar(original);
  const { falta, datos, clase } = pendiente;
  if (NO.test(norm)) return { cancelar: true };
  if (!falta && SI.test(norm)) return { confirmar: true };

  const nueva = entender(original, ctx);
  const conVerbo = COMPRA.test(norm) || VENTA.test(norm) || RECORDAR.test(norm) || PREGUNTA.test(norm);
  const completa = (cambio, sigue = null) => ({ pendiente: { ...pendiente, datos: { ...datos, ...cambio }, falta: sigue } });

  if (falta === 'titulo' && !PREGUNTA.test(norm)) return completa({ titulo: mayuscula(limpiar(original)), tipo: REGLAS_TAREA.find(([, r]) => r.test(norm))?.[0] || 'otro' });
  if (falta === 'categoria' && !conVerbo) {
    const c = ctx.categorias.find(x => normalizar(x) === limpiar(norm)) || categoriaDe(norm);
    if (c) return completa({ categoria: c });
  }
  if (falta === 'persona' && !conVerbo && original.length <= 40) return completa({ persona: nombrePropio(limpiar(original).replace(/^(?:fue |es )?(?:a la|a el|al|a|la|el)\s+/i, '')) });
  if (falta === 'animal' && !conVerbo) {
    const [a] = buscarNombres(norm, pendiente.opciones, x => x.nombre_lote || x.especie);
    if (a) return completa({ animal_id: a.id, animal: a.nombre_lote || a.especie, cantidad: a.cantidad, ...(clase === 'parto' && !datos.vivas && !familiaDe(a).camadas ? { vivas: 1 } : {}) }, clase === 'parto' && !datos.vivas && familiaDe(a).camadas ? 'vivas' : null);
  }
  const numeros = extraerNumeros(norm);
  if (falta === 'mm' && numeros[0]) return completa({ mm: numeros[0].valor });
  if (falta === 'vivas' && numeros[0]) return completa({ vivas: Math.round(numeros[0].valor) });
  if (falta === 'jornal' && elegirPlata(norm, numeros)) return completa({ jornal: elegirPlata(norm, numeros).valor });

  const usaPlata = ['gasto', 'ingreso', 'deuda', 'abono', 'venta', 'pago'].includes(clase);
  const corta = norm.split(/\s+/).length <= 5 && (nueva.clase === 'nada' || /^\W*(no|fueron|son|era|eran|fue|mejor)\b/.test(norm) || numeros.some(x => norm.trim().length - (x.fin - x.ini) <= 6));
  if (corta && !PREGUNTA.test(norm)) {
    const plata = elegirPlata(norm, numeros);
    if (usaPlata && plata) return completa({ valor: plata.valor }, clase === 'gasto' && !datos.categoria ? 'categoria' : clase === 'deuda' && !datos.persona ? 'persona' : null);
    const f = extraerFecha(norm, ctx.hoy, clase === 'tarea');
    const h = clase === 'tarea' && extraerHora(norm);
    if (f || h) return completa({ ...(f && { fecha: f.fecha }), ...(h && { hora: h.hora }) }, falta);
    const c = clase === 'gasto' && categoriaDe(norm);
    if (c) return completa({ categoria: c }, datos.valor ? null : 'valor');
  }
  return null;
};
