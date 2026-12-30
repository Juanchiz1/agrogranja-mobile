// src/utils/helpers.js

// ─── Formateo de moneda ───────────────────────────────────
export const formatCurrency = (value, currency = 'COP') => {
  if (value === null || value === undefined || isNaN(value)) return '$0';
  const num = parseFloat(value);
  if (currency === 'COP') {
    // Formateo manual para evitar dependencia de Intl en algunos Android
    const abs = Math.abs(Math.round(num));
    const str = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (num < 0 ? '-$' : '$') + str;
  }
  return '$' + num.toFixed(2);
};

// ─── Formateo de fechas ───────────────────────────────────
const MESES_LARGO = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
    if (isNaN(d.getTime())) return '—';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  } catch { return '—'; }
};

export const formatDateLong = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
    if (isNaN(d.getTime())) return '—';
    return `${d.getDate()} de ${MESES_LARGO[d.getMonth()]} de ${d.getFullYear()}`;
  } catch { return '—'; }
};

export const formatDatetime = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr.replace(' ', 'T'));
    if (isNaN(d.getTime())) return '—';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
  } catch { return '—'; }
};

export const todayISO = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

// Hora local, igual que datetime('now','localtime') en SQLite
export const nowISO = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${todayISO()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

// ─── Formateo de números ──────────────────────────────────
export const formatNumber = (num, decimals = 2) => {
  if (num === null || num === undefined) return '0';
  const n = parseFloat(num);
  if (isNaN(n)) return '0';
  return n.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
};

// ─── Lectura de números escritos por el usuario ───────────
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

// ─── Labels y badges ─────────────────────────────────────
export const estadoCultivoLabel = {
  activo: 'Activo', cosechado: 'Cosechado', vendido: 'Vendido',
};

export const estadoAnimalLabel = {
  activo: 'Activo', vendido: 'Vendido', muerte: 'Fallecido',
};

export const tipoPersonaLabel = {
  trabajador: 'Trabajador', proveedor: 'Proveedor', comprador: 'Comprador',
  vecino: 'Vecino', familiar: 'Familiar', contacto: 'Contacto', otro: 'Otro',
};

export const prioridadLabel = {
  baja: 'Baja', media: 'Media', alta: 'Alta',
};

export const prioridadColor = {
  baja: '#27AE60', media: '#F39C12', alta: '#E74C3C',
};

export const tipoTareaLabel = {
  riego: '💧 Riego', fertilizacion: '🌱 Fertilización', fumigacion: '🌿 Fumigación',
  cosecha: '🌾 Cosecha', poda: '✂️ Poda', vacunacion: '💉 Vacunación',
  visita_veterinario: '🩺 Veterinario', siembra: '🌱 Siembra', otro: '📋 Otro',
};

export const destinoCosechaLabel = {
  venta: 'Venta', plaza_mercado: 'Plaza de mercado', autoconsumo: 'Autoconsumo',
  almacenamiento: 'Almacenamiento', exportacion: 'Exportación', otro: 'Otro',
};

// Para precios: "$85.000 por unidad" y no "$85.000/unidades"
export const unidadSingular = (u) => ({
  unidades: 'unidad', litros: 'litro', bultos: 'bulto', kilos: 'kilo',
  huevos: 'huevo', cajas: 'caja', libras: 'libra', arrobas: 'arroba',
}[u] || u);

export const unidadCultivoLabel = {
  hectareas: 'ha', metros2: 'm²', fanegadas: 'fan.', lotes: 'lotes',
};

export const categoriaGastoEmoji = {
  'Semillas': '🌱', 'Fertilizantes': '🧪', 'Plaguicidas': '🌿',
  'Mano de obra': '👷', 'Veterinario': '🩺', 'Alimento animal': '🌾',
  'Medicamentos animales': '💊', 'Herramientas': '🔧', 'Transporte': '🚛',
  'Servicios': '💡', 'Arriendo': '🏠', 'Impuestos': '📋', 'Otro': '📦',
};

export const especieAnimalEmoji = (especie) => {
  const e = (especie || '').toLowerCase();
  if (e.includes('bovino') || e.includes('vaca') || e.includes('res')) return '🐄';
  if (e.includes('cerdo') || e.includes('porcino')) return '🐷';
  if (e.includes('gallina') || e.includes('pollo') || e.includes('aviar')) return '🐔';
  if (e.includes('cabra') || e.includes('oveja')) return '🐐';
  if (e.includes('conejo')) return '🐰';
  if (e.includes('pato') || e.includes('ganso')) return '🦆';
  if (e.includes('pez') || e.includes('tilapia') || e.includes('trucha')) return '🐟';
  if (e.includes('abeja')) return '🐝';
  return '🐾';
};

export const generateLocalId = () =>
  `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const isEmpty = (val) =>
  val === null || val === undefined || String(val).trim() === '';
