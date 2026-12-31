// src/utils/reportePdf.js
// Documentos PDF que se comparten: el reporte de la finca y el cuadre del ganado en compañía.
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { MOVIMIENTO_COMPANIA, TIPO_INGRESO } from '../datos/catalogos';
import { formatDate, nombreMes, todayISO } from './fechas';
import { conUnidad, formatCurrency, formatNumber } from './numeros';

// Los nombres los escribe la persona: sin esto, un "<" rompería el documento
const e = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const tabla = (titulo, columnas, filas) => (filas.length ? `
  <h2>${titulo}</h2>
  <table>
    <thead><tr>${columnas.map(([c, num]) => `<th${num ? ' class="n"' : ''}>${c}</th>`).join('')}</tr></thead>
    <tbody>${filas.map(f => `<tr>${f.map((v, i) => `<td${columnas[i][1] ? ' class="n"' : ''}>${e(v)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>` : '');

const pct = (parte, total) => (total > 0 ? `${Math.round((parte / total) * 100)}%` : '');

const documento = ({ titulo, detalle, resumen, cuerpo }) => `<!DOCTYPE html>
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
  <header><h1>${e(titulo)}</h1><p>${e(detalle.filter(Boolean).join(' · '))}</p></header>
  <div class="resumen">${resumen.map(([nombre, valor]) => `<div><span>${e(nombre)}</span><strong>${e(valor)}</strong></div>`).join('')}</div>
  ${cuerpo.join('')}
  <footer>Hecho con AgroGranja el ${formatDate(todayISO())}</footer>
</body></html>`;

// reporte: lo que devuelve datosReporte, más meses, animales y utilidad
export const htmlReporte = ({ reporte: r, usuario, periodo }) => documento({
  titulo: usuario.nombre_finca || 'Mi finca',
  detalle: [periodo, usuario.nombre, [usuario.municipio, usuario.departamento].filter(Boolean).join(', ')],
  resumen: [['Ingresos', formatCurrency(r.ingresos)], ['Gastos', formatCurrency(r.gastos)], ['Utilidad', formatCurrency(r.utilidad)]],
  cuerpo: [
    tabla('Mes por mes', [['Mes'], ['Ingresos', 1], ['Gastos', 1], ['Utilidad', 1]],
      r.meses.map(m => [`${nombreMes(m.mes)} ${m.mes.slice(0, 4)}`, formatCurrency(m.ingresos), formatCurrency(m.gastos), formatCurrency(m.ingresos - m.gastos)])),
    tabla('Gastos por categoría', [['Categoría'], ['Valor', 1], ['Parte', 1]], r.porCategoria.map(g => [g.g, formatCurrency(g.t), pct(g.t, r.gastos)])),
    tabla('Ingresos por tipo', [['Tipo'], ['Valor', 1], ['Parte', 1]], r.porTipo.map(i => [TIPO_INGRESO[i.g] || i.g, formatCurrency(i.t), pct(i.t, r.ingresos)])),
    tabla('Cultivos', [['Cultivo'], ['Gastos', 1], ['Ingresos', 1], ['Utilidad', 1]], r.cultivos.map(c => [c.nombre, formatCurrency(c.gastos), formatCurrency(c.ingresos), formatCurrency(c.ingresos - c.gastos)])),
    tabla('Cosechas', [['Producto'], ['Cantidad', 1], ['Valor', 1]], r.cosechas.map(c => [c.producto, conUnidad(c.qty, c.unidad), c.val ? formatCurrency(c.val) : ''])),
    tabla('Animales', [['Lote o nombre'], ['Especie'], ['Cantidad', 1]], r.animales.map(a => [a.nombre_lote || a.especie, a.especie, a.cantidad])),
  ],
});

// compania: lo que devuelve leerCompania
export const htmlCompania = ({ compania: c, usuario }) => {
  const { total, costo, costoPorAnimal, animales, cuadres, movimientos } = c.cuentas;
  return documento({
    titulo: `Ganado en compañía: ${c.nombre}`,
    detalle: [usuario.nombre_finca, c.ubicacion, `Socio: ${c.socio}`, `${formatNumber(c.socio_pct)}% para quien cuida y ${formatNumber(100 - c.socio_pct)}% para quien pone la plata`],
    resumen: [['Animales', formatNumber(animales)], ['Plata en el lote', formatCurrency(costo)], ['Costo por animal', costoPorAnimal ? formatCurrency(costoPorAnimal) : 'Sin animales'], ['Utilidad repartida', formatCurrency(total.utilidad)]],
    cuerpo: [
      tabla('Ventas cuadradas', [['Fecha'], ['Animales', 1], ['Venta', 1], ['Plante', 1], ['Utilidad', 1], ['Quien cuida', 1], ['Quien pone la plata', 1]],
        cuadres.map(({ fecha, cuadre: q }) => [formatDate(fecha), q.animales, formatCurrency(q.valor), formatCurrency(q.plante), formatCurrency(q.utilidad), formatCurrency(q.socio), formatCurrency(q.capital)])),
      tabla('Movimientos', [['Fecha'], ['Qué'], ['Detalle'], ['Animales', 1], ['Valor', 1], ['Quedan', 1]],
        movimientos.map(m => [formatDate(m.fecha), MOVIMIENTO_COMPANIA[m.tipo], m.detalle, m.animales || '', m.valor ? formatCurrency(m.valor) : '', m.quedan])),
    ],
  });
};

export const compartirPdf = async (html) => {
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Compartir PDF', UTI: 'com.adobe.pdf' });
};
