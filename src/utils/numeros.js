// src/utils/numeros.js
// En Colombia el punto separa miles y la coma decimales. Todo número que se muestra o se lee pasa por aquí.

// Se formatea a mano para no depender de Intl, que falta en algunos Android
export const formatCurrency = (valor) => {
  const n = Number(valor);
  if (!valor || Number.isNaN(n)) return '$0';
  return `${n < 0 ? '-' : ''}$${String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
};

export const formatNumber = (num, decimals = 2) => {
  if (num === null || num === undefined) return '0';
  const n = parseFloat(num);
  if (isNaN(n)) return '0';
  return n.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
};

// En Colombia el punto separa miles y la coma decimales: "85.000" es 85000 y
// "2,5" es 2.5. parseFloat los leería como 85 y 2.
export const parseNumero = (texto) => {
  if (texto === null || texto === undefined) return null;
  let t = String(texto).replace(/[\s$]/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : null;
};

export const parseEntero = (texto) => {
  const n = parseNumero(texto);
  return n === null ? null : Math.round(n);
};

// Número guardado -> texto editable, con coma decimal para que parseNumero lo lea igual
export const numeroATexto = (n) =>
  n === null || n === undefined || n === '' ? '' : String(n).replace('.', ',');

export const plural = (n, singular, pluralTxt) => `${formatNumber(n)} ${Number(n) === 1 ? singular : pluralTxt}`;

// Puntos de miles mientras se escribe: "85000" -> "85.000". Conserva la coma decimal.
export const conMiles = (texto) => {
  const [entero, ...resto] = String(texto).replace(/[^\d,]/g, '').split(',');
  const miles = entero.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return resto.length ? `${miles || '0'},${resto.join('').slice(0, 2)}` : miles;
};

// Para precios: "$85.000 por unidad" y no "$85.000/unidades"
export const unidadSingular = (u) => ({
  unidades: 'unidad', litros: 'litro', bultos: 'bulto', kilos: 'kilo',
  huevos: 'huevo', cajas: 'caja', libras: 'libra', arrobas: 'arroba',
}[u] || u);

export const conUnidad = (n, u) => `${formatNumber(n)} ${Number(n) === 1 ? unidadSingular(u) : u}`;
