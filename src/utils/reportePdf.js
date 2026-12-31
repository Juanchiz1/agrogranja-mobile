// src/utils/reportePdf.js
import { formatCurrency, formatNumber, formatDate, nombreMes, tipoIngresoLabel, todayISO } from './helpers';

// Los nombres los escribe la persona: sin esto, un "<" rompería el documento
const e = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const tabla = (titulo, columnas, filas) => (filas.length ? `
  <h2>${titulo}</h2>
  <table>
    <thead><tr>${columnas.map(([c, num]) => `<th${num ? ' class="n"' : ''}>${c}</th>`).join('')}</tr></thead>
    <tbody>${filas.map(f => `<tr>${f.map((v, i) => `<td${columnas[i][1] ? ' class="n"' : ''}>${e(v)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>` : '');

const pct = (parte, total) => (total > 0 ? `${Math.round((parte / total) * 100)}%` : '');

export const htmlReporte = ({ data, usuario, periodo }) => `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"/><style>
  @page { margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Roboto, 'Helvetica Neue', Arial, sans-serif; color: #16241c; font-size: 12px; margin: 0; }
  header { border-bottom: 3px solid #1A8449; padding-bottom: 12px; margin-bottom: 18px; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  header p { margin: 0; color: #4A6E56; }
  .resumen { display: flex; gap: 12px; margin-bottom: 8px; }
  .resumen div { flex: 1; border: 1px solid #D4E4D8; border-radius: 8px; padding: 12px; }
  .resumen span { display: block; color: #4A6E56; margin-bottom: 4px; }
  .resumen strong { font-size: 18px; }
  h2 { font-size: 15px; margin: 22px 0 6px; }
  table { width: 100%; border-collapse: collapse; }
  tr { page-break-inside: avoid; }
  th { text-align: left; color: #4A6E56; border-bottom: 1px solid #1A8449; padding: 6px 8px 6px 0; }
  td { padding: 6px 8px 6px 0; border-bottom: 1px solid #E8F2EB; }
  .n { text-align: right; padding-right: 0; padding-left: 8px; }
  footer { margin-top: 24px; color: #5B7A67; }
</style></head><body>
  <header>
    <h1>${e(usuario.nombre_finca || 'Mi finca')}</h1>
    <p>${e([periodo, usuario.nombre, [usuario.municipio, usuario.departamento].filter(Boolean).join(', ')].filter(Boolean).join(' · '))}</p>
  </header>
  <div class="resumen">
    <div><span>Ingresos</span><strong>${formatCurrency(data.totalIngresos)}</strong></div>
    <div><span>Gastos</span><strong>${formatCurrency(data.totalGastos)}</strong></div>
    <div><span>Utilidad</span><strong>${formatCurrency(data.utilidad)}</strong></div>
  </div>
  ${tabla('Mes por mes', [['Mes'], ['Ingresos', 1], ['Gastos', 1], ['Utilidad', 1]],
    data.evolucion.map(m => [`${nombreMes(m.mes)} ${m.mes.slice(0, 4)}`, formatCurrency(m.ingresos), formatCurrency(m.gastos), formatCurrency(m.ingresos - m.gastos)]))}
  ${tabla('Gastos por categoría', [['Categoría'], ['Valor', 1], ['Parte', 1]],
    data.topGastos.map(g => [g.categoria, formatCurrency(g.total), pct(g.total, data.totalGastos)]))}
  ${tabla('Ingresos por tipo', [['Tipo'], ['Valor', 1], ['Parte', 1]],
    data.topIngresos.map(i => [tipoIngresoLabel[i.tipo] || i.tipo, formatCurrency(i.total), pct(i.total, data.totalIngresos)]))}
  ${tabla('Cultivos', [['Cultivo'], ['Gastos', 1], ['Ingresos', 1], ['Utilidad', 1]],
    data.cultivos.map(c => [c.nombre, formatCurrency(c.gastos), formatCurrency(c.ingresos), formatCurrency(c.ingresos - c.gastos)]))}
  ${tabla('Cosechas', [['Producto'], ['Cantidad', 1], ['Valor', 1]],
    data.cosechas.map(c => [c.producto, `${formatNumber(c.qty)} ${c.unidad}`, c.val ? formatCurrency(c.val) : '']))}
  ${tabla('Animales', [['Lote o nombre'], ['Especie'], ['Cantidad', 1]],
    data.animales.map(a => [a.nombre_lote || a.especie, a.especie, a.cantidad]))}
  <footer>Hecho con AgroGranja el ${formatDate(todayISO())}</footer>
</body></html>`;
