// src/flor/texto.js
// Lee cantidades, fechas y períodos de una frase en español de Colombia.
// Todo trabaja sobre el texto normalizado, que mide lo mismo que el original:
// una posición encontrada en uno sirve para recortar el otro.
import { primerDiaDelMes, sumarDias } from '../utils/fechas';
import { parseNumero } from '../utils/numeros';

const SIN_TILDE = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', ñ: 'n' };
export const normalizar = (texto) => texto.toLowerCase().replace(/[áéíóúüñ]/g, c => SIN_TILDE[c]);

export const borrar = (texto, ini, fin) => texto.slice(0, ini) + ' '.repeat(fin - ini) + texto.slice(fin);

// ─── Números ──────────────────────────────────────────────
const PALABRAS = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60,
  setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300,
  cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600,
  setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
};
const MIL = ['mil', 'k', 'luca', 'lucas', 'barra', 'barras'];
const MILLON = ['millon', 'millones', 'palo', 'palos'];
const NO_ES_UNIDAD = new Set(['a', 'al', 'el', 'la', 'los', 'las', 'en', 'de', 'del', 'por', 'para', 'con', 'y', 'o', 'que', 'se', 'me', 'le', 'lo', 'fue', 'fueron',
  'peso', 'pesos', 'cop', 'hoy', 'ayer', 'cada', 'mas', 'menos', 'desde', 'hasta', 'este', 'esta', 'nada', 'entre', 'fiado', 'fiados', 'fiada', 'fiadas']);

const fichas = (norm) => [...norm.matchAll(/\d+(?:[.,]\d+)*|[a-z]+|\$|\S/g)].map(m => ({ t: m[0], ini: m.index, fin: m.index + m[0].length }));

// Un número menor que mil, en cifras o en palabras. Devuelve [valor, siguiente ficha, si era solo "un" o "una"]
const leerGrupo = (f, i) => {
  if (!f[i]) return null;
  if (/^\d/.test(f[i].t)) {
    const valor = parseNumero(f[i].t);
    return valor === null ? null : [valor, i + 1, false];
  }
  if (!(f[i].t in PALABRAS)) return null;
  let valor = 0;
  let j = i;
  while (f[j] && f[j].t in PALABRAS) {
    const n = PALABRAS[f[j].t];
    // "ciento veinte y cinco" baja de escala en cada paso; si no baja, empieza otro número
    if (j > i && n >= (valor % 100 === 0 ? 100 : 10)) break;
    valor += n;
    j++;
    if (f[j]?.t === 'y' && f[j + 1] && PALABRAS[f[j + 1].t] < 10 && valor % 10 === 0) j++;
  }
  return [valor, j, j === i + 1 && valor === 1];
};

// [{ valor, ini, fin, plata, suelto, unidad, uIni, uFin }]
export const extraerNumeros = (norm) => {
  const f = fichas(norm);
  const lista = [];
  let i = 0;
  while (i < f.length) {
    const inicio = i;
    let plata = f[i].t === '$';
    if (plata) i++;
    let valor, suelto = false;
    if ((f[i]?.t === 'medio' || f[i]?.t === 'media') && f[i + 1] && !NO_ES_UNIDAD.has(f[i + 1].t)) { valor = 0.5; i++; }
    else if (f[i] && MIL.slice(0, 1).includes(f[i].t)) valor = 1; // "mil pesos"
    else {
      const grupo = leerGrupo(f, i);
      if (!grupo) { i = inicio + 1; continue; }
      [valor, i, suelto] = grupo;
    }
    if (MIL.includes(f[i]?.t)) {
      valor *= 1000; i++; plata = true; suelto = false;
      const resto = leerGrupo(f, i); // "ochenta mil quinientos"
      if (resto && resto[0] >= 100 && resto[0] < 1000) { valor += resto[0]; i = resto[1]; }
    }
    if (MILLON.includes(f[i]?.t)) {
      valor *= 1e6; i++; plata = true; suelto = false;
      if (f[i]?.t === 'y' && /^medi[oa]$/.test(f[i + 1]?.t)) { valor += 5e5; i += 2; }
      else {
        const j = f[i]?.t === 'y' ? i + 1 : i;
        const resto = leerGrupo(f, j); // "un millón doscientos" son 1.200.000
        if (resto && resto[0] < 1000 && !resto[2]) {
          valor += resto[0] * 1000;
          i = MIL.includes(f[resto[1]]?.t) ? resto[1] + 1 : resto[1];
        }
      }
    }
    if (f[i]?.t === 'y' && /^medi[oa]$/.test(f[i + 1]?.t)) { valor += 0.5; i += 2; }
    const n = { valor, plata, suelto, ini: f[inicio].ini, fin: f[i - 1].fin, unidad: null };
    if (/^(pesos?|cop)$/.test(f[i]?.t)) { n.plata = true; n.fin = f[i].fin; i++; }
    else if (!n.plata && f[i] && /^[a-z]+$/.test(f[i].t) && !NO_ES_UNIDAD.has(f[i].t) && !(f[i].t in PALABRAS)) {
      Object.assign(n, { unidad: f[i].t, uIni: f[i].ini, uFin: f[i].fin });
      if (f[i + 1]?.t === 'y' && /^medi[oa]$/.test(f[i + 2]?.t)) { n.valor += 0.5; n.mediaFin = f[i + 2].fin; } // "ocho litros y medio"
    }
    lista.push(n);
  }
  return lista;
};

// ─── Fechas y horas ───────────────────────────────────────
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const NUM = `(\\d{1,2}|${Object.keys(PALABRAS).filter(p => PALABRAS[p] <= 31).join('|')})`;
const aNumero = (t) => (/^\d/.test(t) ? Number(t) : PALABRAS[t]);
const dos = (n) => String(n).padStart(2, '0');
const existe = (a, m, d) => new Date(a, m - 1, d).getMonth() === m - 1 && d > 0;
const diaSemana = (fecha) => { const [a, m, d] = fecha.split('-').map(Number); return new Date(a, m - 1, d).getDay(); };

const hallar = (norm, regla, resolver) => {
  const m = norm.match(regla);
  if (!m) return null;
  const valor = resolver(m);
  return valor ? { valor, ini: m.index, fin: m.index + m[0].length } : null;
};

// futuro: "el lunes" es el que viene (tareas) o el que pasó (cuentas)
export const extraerFecha = (norm, hoy, futuro = false) => {
  const [anio, mes] = hoy.split('-').map(Number);
  const conAnio = (d, m, a) => {
    if (a) return existe(a, m, d) ? `${a}-${dos(m)}-${dos(d)}` : null;
    if (!existe(anio, m, d)) return null;
    const f = `${anio}-${dos(m)}-${dos(d)}`;
    if (futuro && f < hoy) return `${anio + 1}-${dos(m)}-${dos(d)}`;
    if (!futuro && f > hoy) return `${anio - 1}-${dos(m)}-${dos(d)}`;
    return f;
  };
  const reglas = [
    [/\bpasado manana\b/, () => sumarDias(hoy, 2)],
    [/\b(antes de ayer|anteayer|antier|antes de anoche)\b/, () => sumarDias(hoy, -2)],
    [/\b(ayer|anoche)\b/, () => sumarDias(hoy, -1)],
    [new RegExp(`\\bhace ${NUM} (dias?|semanas?)\\b`), m => sumarDias(hoy, -aNumero(m[1]) * (m[2].startsWith('s') ? 7 : 1))],
    [new RegExp(`\\b(?:en|dentro de) ${NUM} (dias?|semanas?)\\b`), m => sumarDias(hoy, aNumero(m[1]) * (m[2].startsWith('s') ? 7 : 1))],
    [new RegExp(`\\b(?:el |para el )?${NUM} de (${MESES.join('|')})(?: del? (\\d{4}))?\\b`), m => conAnio(aNumero(m[1]), MESES.indexOf(m[2]) + 1, m[3] && Number(m[3]))],
    [/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/, m => conAnio(Number(m[1]), Number(m[2]), m[3] && Number(m[3]))],
    [new RegExp(`\\b(?:el |para el |este )?(?:proximo |pasado )?(${DIAS.join('|')})(?: que viene| pasado| proximo)?\\b`), m => {
      const salto = DIAS.indexOf(m[1]) - diaSemana(hoy);
      const n = futuro ? (salto + 7) % 7 || 7 : (salto - 7) % 7 || (/pasado/.test(m[0]) ? -7 : 0);
      return sumarDias(hoy, n);
    }],
    [/\b(?:el|para el) (?:dia )?(\d{1,2})\b(?! ?(?:mil|de [a-z]|k\b|%|[.,]\d|[a-z]*(?:kilo|litro|bulto|huevo)))/, m => {
      const d = Number(m[1]);
      if (d < 1 || d > 31) return null;
      const f = `${hoy.slice(0, 8)}${dos(d)}`;
      const otro = futuro ? f < hoy : f > hoy;
      const base = otro ? primerDiaDelMes(hoy, futuro ? 1 : -1) : `${anio}-${dos(mes)}-01`;
      const [a, mm] = base.split('-').map(Number);
      return existe(a, mm, d) ? `${base.slice(0, 8)}${dos(d)}` : null;
    }],
    [/\bhoy\b|\besta (?:manana|tarde|noche)\b/, () => hoy],
    [/(?<!\b(?:la|en la|por la|de la|esta) )\bmanana\b/, () => sumarDias(hoy, 1)],
  ];
  for (const [regla, resolver] of reglas) {
    const r = hallar(norm, regla, resolver);
    if (r) return { fecha: r.valor, ini: r.ini, fin: r.fin };
  }
  return null;
};

export const extraerHora = (norm) => {
  const medio = norm.match(/\b(?:a|al) ?medio ?dia\b/);
  if (medio) return { hora: '12:00', ini: medio.index, fin: medio.index + medio[0].length };
  const m = norm.match(new RegExp(`\\ba las? ${NUM}(?::(\\d{2}))?( y media| y cuarto)?(?: en punto)?(?: ?(am|pm|a\\. ?m\\.?|p\\. ?m\\.?)(?![a-z])| (?:de|en|por) la (manana|tarde|noche)\\b)?`));
  if (!m) return null;
  let h = aNumero(m[1]);
  if (h > 23) return null;
  const minutos = m[2] ? Number(m[2]) : m[3] === ' y media' ? 30 : m[3] ? 15 : 0;
  if (minutos > 59) return null;
  const parte = m[4]?.[0] || { manana: 'a', tarde: 'p', noche: 'p' }[m[5]];
  if (parte === 'p' && h < 12) h += 12;
  else if (parte === 'a' && h === 12) h = 0;
  else if (!parte && h >= 1 && h <= 4) h += 12; // nadie programa una tarea a las 3 de la mañana sin decirlo
  return { hora: `${dos(h)}:${dos(minutos)}`, ini: m.index, fin: m.index + m[0].length };
};

// ─── Períodos para las preguntas ──────────────────────────
export const extraerPeriodo = (norm, hoy) => {
  const lunes = sumarDias(hoy, -((diaSemana(hoy) + 6) % 7));
  const inicioMes = `${hoy.slice(0, 7)}-01`;
  const anio = Number(hoy.slice(0, 4));
  const finDe = (inicio) => sumarDias(primerDiaDelMes(inicio, 1), -1);
  const p = (nombre, desde, hasta, explicito = true) => ({ nombre, desde, hasta, explicito });

  if (/\b(en total|siempre|desde el principio|todo el tiempo)\b/.test(norm)) return p('en total', '0000-01-01', '9999-12-31');
  if (/\b(semana pasada|semana anterior)\b/.test(norm)) return p('la semana pasada', sumarDias(lunes, -7), sumarDias(lunes, -1));
  if (/\bsemana\b/.test(norm)) return p('esta semana', lunes, hoy);
  if (/\b(mes pasado|mes anterior)\b/.test(norm)) { const i = primerDiaDelMes(hoy, -1); return p('el mes pasado', i, finDe(i)); }
  if (/\b(ano pasado|ano anterior)\b/.test(norm)) return p('el año pasado', `${anio - 1}-01-01`, `${anio - 1}-12-31`);
  if (/\b(este ano|en el ano|del ano)\b/.test(norm)) return p('este año', `${anio}-01-01`, hoy);
  const ultimos = norm.match(new RegExp(`\\bultim[oa]s ${NUM} (dias|semanas|meses)\\b`));
  if (ultimos) {
    const n = aNumero(ultimos[1]);
    const desde = ultimos[2] === 'meses' ? primerDiaDelMes(hoy, -(n - 1)) : sumarDias(hoy, -(n * (ultimos[2] === 'semanas' ? 7 : 1) - 1));
    return p(`en ${ultimos[2] === 'semanas' ? 'las últimas' : 'los últimos'} ${n} ${ultimos[2]}`, desde, hoy);
  }
  const m = norm.match(new RegExp(`\\b(?:en|de) (${MESES.join('|')})(?: del? (\\d{4}))?\\b`));
  if (m && !new RegExp(`${NUM} de ${m[1]}`).test(norm)) {
    const n = MESES.indexOf(m[1]) + 1;
    const a = m[2] ? Number(m[2]) : n > Number(hoy.slice(5, 7)) ? anio - 1 : anio;
    const inicio = `${a}-${dos(n)}-01`;
    return p(`en ${m[1]}${a === anio ? '' : ` de ${a}`}`, inicio, finDe(inicio));
  }
  const dia = extraerFecha(norm, hoy);
  if (dia && dia.fecha <= hoy) {
    const nombre = dia.fecha === hoy ? 'hoy' : dia.fecha === sumarDias(hoy, -1) ? 'ayer' : `el ${Number(dia.fecha.slice(8))} de ${MESES[Number(dia.fecha.slice(5, 7)) - 1]}`;
    return p(nombre, dia.fecha, dia.fecha);
  }
  return p('este mes', inicioMes, hoy, /\bmes\b/.test(norm));
};

// ─── Nombres de la finca ──────────────────────────────────
const palabra = (norm, p) => new RegExp(`(?<![a-z])${p.replace(/[^a-z0-9 ]/g, '.')}(?:e?s)?(?![a-z])`).test(norm);
const COMUNES = new Set(['lote', 'finca', 'para', 'animal', 'cultivo', 'tienda', 'plaza', 'potrero', 'corral', 'amarillo', 'criolla', 'ganado', 'agua']);

// Los elementos que la frase nombra. Primero por nombre completo; si no, por una palabra propia del nombre
export const buscarNombres = (norm, lista, leer) => {
  const conNombre = lista.map(x => [x, normalizar(leer(x) || '').trim()]).filter(([, n]) => n.length >= 2);
  const completos = conNombre.filter(([, n]) => palabra(norm, n));
  // Si hay "Yuca" y "Yuca lote 2" y se dijo el largo, sobra el corto
  if (completos.length) return completos.filter(([, n]) => !completos.some(([, otro]) => otro !== n && otro.includes(n))).map(([x]) => x);
  return conNombre.filter(([, n]) => n.split(/[^a-z]+/).some(p => p.length >= 4 && !COMUNES.has(p) && palabra(norm, p))).map(([x]) => x);
};

export const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const limpiar = (t) => t.replace(/\s+/g, ' ').replace(/^[\s,.:;¿?¡!-]+|[\s,.:;¿?¡!-]+$/g, '');
