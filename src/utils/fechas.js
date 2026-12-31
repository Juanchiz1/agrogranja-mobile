// src/utils/fechas.js
// Fechas 'AAAA-MM-DD' en hora local. new Date('2026-01-31') sería UTC y en Colombia daría el día anterior.
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const dos = (n) => String(n).padStart(2, '0');
export const aISO = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const partes = (fecha) => fecha.slice(0, 10).split('-').map(Number);

export const todayISO = () => aISO(new Date());

// Igual que datetime('now','localtime') en SQLite
export const nowISO = () => {
  const d = new Date();
  return `${aISO(d)} ${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
};

export const sumarDias = (fecha, dias) => {
  const [a, m, d] = partes(fecha);
  return aISO(new Date(a, m - 1, d + dias));
};

export const primerDiaDelMes = (fecha, meses = 0) => {
  const [a, m] = partes(fecha);
  return aISO(new Date(a, m - 1 + meses, 1));
};

export const diasEntre = (desde, hasta) => {
  const dia = (f) => { const [a, m, d] = partes(f); return Date.UTC(a, m - 1, d); };
  return Math.round((dia(hasta) - dia(desde)) / 86400000);
};

export const nombreMes = (mes) => MESES[Number(mes.slice(5, 7)) - 1];

export const formatDate = (fecha) => {
  if (!/^\d{4}-\d{2}-\d{2}/.test(fecha || '')) return '—';
  const [a, m, d] = partes(fecha);
  return `${dos(d)}/${dos(m)}/${a}`;
};

// "Hoy", "Ayer", "Mañana" o la fecha
export const fechaCercana = (fecha) => {
  const n = diasEntre(fecha, todayISO());
  return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : n === -1 ? 'Mañana' : formatDate(fecha);
};

// "hoy", "mañana", "en 5 días", "hace 3 días"
export const cuantoFalta = (fecha, hoy = todayISO()) => {
  const n = diasEntre(hoy, fecha);
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  if (n > 0) return `en ${n} días`;
  return n === -1 ? 'ayer' : `hace ${-n} días`;
};
