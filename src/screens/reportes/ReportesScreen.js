// src/screens/reportes/ReportesScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { dbQuery, dbGet } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatNumber, formatDate, todayISO } from '../../utils/helpers';

export default function ReportesScreen() {
  const { usuario } = useAuth();
  const [periodo, setPeriodo] = useState('mes');
  const [generandoPDF, setGenerandoPDF] = useState(false);
  const [data, setData] = useState({
    totalIngresos: 0, totalGastos: 0, utilidad: 0, margen: 0,
    topGastos: [], topIngresos: [], cultivos: [], animales: [], cosechas: [], evolucion: [],
  });

  const getPeriodoFecha = (p = periodo) => {
    const hoy = new Date();
    if (p === 'mes') return new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().slice(0, 10);
    if (p === 'trimestre') return new Date(hoy.getFullYear(), Math.max(0, hoy.getMonth() - 2), 1).toISOString().slice(0, 10);
    if (p === 'año') return `${hoy.getFullYear()}-01-01`;
    return '2020-01-01';
  };

  const load = useCallback(async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const desde = getPeriodoFecha();

    const [ingTot, gastTot] = await Promise.all([
      dbGet('SELECT SUM(valor_total) as t FROM ingresos WHERE usuario_id=? AND fecha>=?', [uid, desde]),
      dbGet('SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha>=?', [uid, desde]),
    ]);
    const totalIngresos = ingTot?.t || 0, totalGastos = gastTot?.t || 0;
    const utilidad = totalIngresos - totalGastos;
    const margen = totalIngresos > 0 ? (utilidad / totalIngresos) * 100 : 0;

    const [topGastos, topIngresos, cultivosData, animalesData, cosechasData, evolucion, evGastos] = await Promise.all([
      dbQuery('SELECT categoria,SUM(valor) as total FROM gastos WHERE usuario_id=? AND fecha>=? GROUP BY categoria ORDER BY total DESC LIMIT 7', [uid, desde]),
      dbQuery('SELECT tipo,SUM(valor_total) as total FROM ingresos WHERE usuario_id=? AND fecha>=? GROUP BY tipo ORDER BY total DESC', [uid, desde]),
      dbQuery(`SELECT c.nombre,c.tipo,COALESCE((SELECT SUM(g.valor) FROM gastos g WHERE g.cultivo_id=c.id AND g.fecha>=?),0) as gastos,COALESCE((SELECT SUM(i.valor_total) FROM ingresos i WHERE i.cultivo_id=c.id AND i.fecha>=?),0) as ingresos FROM cultivos c WHERE c.usuario_id=? ORDER BY ingresos DESC LIMIT 5`, [desde, desde, uid]),
      dbQuery('SELECT especie,nombre_lote,cantidad FROM animales WHERE usuario_id=? AND estado="activo" ORDER BY cantidad DESC LIMIT 6', [uid]),
      dbQuery('SELECT producto,SUM(cantidad) as qty,SUM(valor_estimado) as val,unidad FROM cosechas WHERE usuario_id=? AND fecha_cosecha>=? GROUP BY producto ORDER BY val DESC LIMIT 5', [uid, desde]),
      dbQuery(`SELECT strftime('%Y-%m',fecha) as mes,SUM(valor_total) as v FROM ingresos WHERE usuario_id=? AND fecha>=? GROUP BY mes ORDER BY mes ASC LIMIT 6`, [uid, desde]),
      dbQuery(`SELECT strftime('%Y-%m',fecha) as mes,SUM(valor) as v FROM gastos WHERE usuario_id=? AND fecha>=? GROUP BY mes ORDER BY mes ASC LIMIT 6`, [uid, desde]),
    ]);

    const meses = Array.from(new Set([...(evolucion||[]).map(e=>e.mes), ...(evGastos||[]).map(e=>e.mes)])).sort();
    const evCombinada = meses.map(m => ({
      mes: m,
      ingresos: evolucion?.find(e => e.mes === m)?.v || 0,
      gastos: evGastos?.find(e => e.mes === m)?.v || 0,
    }));

    setData({ totalIngresos, totalGastos, utilidad, margen, topGastos: topGastos||[], topIngresos: topIngresos||[], cultivos: cultivosData||[], animales: animalesData||[], cosechas: cosechasData||[], evolucion: evCombinada });
  }, [usuario, periodo]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // ── Generar PDF bonito ────────────────────────────────
  const generarPDF = async () => {
    setGenerandoPDF(true);
    try {
      const periodoLabel = periodo==='mes'?'Este mes':periodo==='trimestre'?'Último trimestre':periodo==='año'?`Año ${new Date().getFullYear()}`:'Histórico total';
      const fechaHoy = formatDate(todayISO());
      const finca = usuario?.nombre_finca || 'Mi finca';
      const nombreUsuario = usuario?.nombre || 'Productor';

      const barraGastosW = data.totalIngresos > 0 ? Math.min(Math.round((data.totalGastos/data.totalIngresos)*100), 100) : data.totalGastos > 0 ? 100 : 0;
      const barraMgW = 100 - barraGastosW;

      const filasCultivos = data.cultivos.map(c => {
        const roi = c.gastos > 0 ? ((c.ingresos-c.gastos)/c.gastos*100).toFixed(1) : '0.0';
        const color = c.ingresos >= c.gastos ? '#27AE60' : '#E74C3C';
        return `<tr>
          <td>${c.nombre}</td>
          <td>${c.tipo}</td>
          <td style="color:#E74C3C;font-weight:600">${formatCurrency(c.gastos)}</td>
          <td style="color:#27AE60;font-weight:600">${formatCurrency(c.ingresos)}</td>
          <td style="color:${color};font-weight:700">${formatCurrency(c.ingresos - c.gastos)}</td>
          <td style="color:${color};font-weight:700">${roi}%</td>
        </tr>`;
      }).join('');

      const filasGastos = data.topGastos.map(g => {
        const pct = data.totalGastos > 0 ? Math.round((g.total/data.totalGastos)*100) : 0;
        return `<tr>
          <td>${g.categoria}</td>
          <td><div style="background:#E74C3C;height:10px;width:${pct}%;border-radius:5px;min-width:4px"></div></td>
          <td style="color:#E74C3C;font-weight:600">${formatCurrency(g.total)}</td>
          <td>${pct}%</td>
        </tr>`;
      }).join('');

      const filasIngresos = data.topIngresos.map(ing => {
        const TIPO_LBL = {venta:'Venta',cosecha_propia:'Cosecha',animal:'Animal',produccion_animal:'Prod. animal',otro:'Otro'};
        const pct = data.totalIngresos > 0 ? Math.round((ing.total/data.totalIngresos)*100) : 0;
        return `<tr>
          <td>${TIPO_LBL[ing.tipo]||ing.tipo}</td>
          <td><div style="background:#27AE60;height:10px;width:${pct}%;border-radius:5px;min-width:4px"></div></td>
          <td style="color:#27AE60;font-weight:600">${formatCurrency(ing.total)}</td>
          <td>${pct}%</td>
        </tr>`;
      }).join('');

      const filasCosechas = data.cosechas.map(c => `<tr>
        <td>${c.producto}</td>
        <td>${formatNumber(c.qty)} ${c.unidad}</td>
        <td style="color:#F39C12;font-weight:600">${c.val ? formatCurrency(c.val) : '—'}</td>
      </tr>`).join('');

      const evolucionHTML = data.evolucion.length > 1 ? `
        <div class="section-title">📈 Evolución mensual</div>
        <table><thead><tr><th>Mes</th><th>Ingresos</th><th>Gastos</th><th>Utilidad</th></tr></thead><tbody>
        ${data.evolucion.map(e=>`<tr>
          <td>${e.mes}</td>
          <td style="color:#27AE60;font-weight:600">${formatCurrency(e.ingresos)}</td>
          <td style="color:#E74C3C;font-weight:600">${formatCurrency(e.gastos)}</td>
          <td style="color:${e.ingresos>=e.gastos?'#27AE60':'#E74C3C'};font-weight:700">${formatCurrency(e.ingresos-e.gastos)}</td>
        </tr>`).join('')}
        </tbody></table>` : '';

      const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8"/>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a1a1a; background:#fff; padding: 0; }

  .portada {
    background: linear-gradient(135deg, #0D3320 0%, #1A5C3A 60%, #2ECC71 100%);
    padding: 60px 40px;
    text-align: center;
    color: white;
    min-height: 280px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  .portada .logo { font-size: 60px; margin-bottom: 12px; }
  .portada h1 { font-size: 32px; font-weight: 900; letter-spacing: -0.5px; margin-bottom: 6px; }
  .portada .subtitulo { font-size: 16px; opacity: 0.85; margin-bottom: 20px; }
  .portada .chips { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
  .portada .chip { background: rgba(255,255,255,0.18); border-radius: 50px; padding: 5px 14px; font-size: 13px; font-weight: 600; }

  .contenido { padding: 32px; }

  .meta-row { display: flex; gap: 20px; background: #f8f9fa; border-radius: 12px; padding: 16px 20px; margin-bottom: 28px; font-size: 13px; color: #666; }
  .meta-item strong { color: #0D3320; }

  .resumen-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; margin-bottom: 32px; }
  .resumen-card { border-radius: 14px; padding: 20px; text-align: center; }
  .resumen-card.ingresos { background: #e8f8f0; border: 2px solid #27AE60; }
  .resumen-card.gastos { background: #fdf0f0; border: 2px solid #E74C3C; }
  .resumen-card.utilidad { background: linear-gradient(135deg,#0D3320,#1A5C3A); color: white; }
  .resumen-card .lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; opacity: 0.7; margin-bottom: 8px; }
  .resumen-card .val { font-size: 24px; font-weight: 900; }
  .resumen-card.ingresos .val { color: #27AE60; }
  .resumen-card.gastos .val { color: #E74C3C; }
  .resumen-card.utilidad .val { color: white; }

  .margen-box { background: #f8f9fa; border-radius: 12px; padding: 20px; margin-bottom: 32px; }
  .margen-label { font-size: 13px; font-weight: 600; color: #666; margin-bottom: 10px; }
  .barra-wrap { background: #e0e0e0; border-radius: 8px; height: 16px; overflow: hidden; margin-bottom: 8px; display: flex; }
  .barra-gastos { height: 100%; background: #E74C3C; border-radius: 8px 0 0 8px; }
  .barra-margen { height: 100%; background: #27AE60; }
  .margen-vals { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; }

  .section-title { font-size: 16px; font-weight: 800; color: #0D3320; margin: 28px 0 12px; padding-left: 10px; border-left: 4px solid #2ECC71; }

  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
  th { background: #0D3320; color: white; padding: 10px 12px; text-align: left; font-size: 12px; font-weight: 700; }
  td { padding: 9px 12px; border-bottom: 1px solid #f0f0f0; }
  tr:last-child td { border-bottom: none; }
  tr:nth-child(even) { background: #fafafa; }

  .footer { margin-top: 40px; padding: 20px 32px; background: #f8f9fa; text-align: center; font-size: 11px; color: #999; border-top: 1px solid #e0e0e0; }
  .footer strong { color: #0D3320; }
</style>
</head>
<body>

<div class="portada">
  <div class="logo">🌱</div>
  <h1>AgroGranja</h1>
  <div class="subtitulo">Reporte financiero y productivo</div>
  <div class="chips">
    <span class="chip">📅 ${periodoLabel}</span>
    <span class="chip">🏡 ${finca}</span>
    <span class="chip">👤 ${nombreUsuario}</span>
  </div>
</div>

<div class="contenido">

  <div class="meta-row">
    <div class="meta-item">📅 Generado: <strong>${fechaHoy}</strong></div>
    <div class="meta-item">📊 Período: <strong>${periodoLabel}</strong></div>
    <div class="meta-item">🏡 Finca: <strong>${finca}</strong></div>
  </div>

  <div class="resumen-grid">
    <div class="resumen-card ingresos">
      <div class="lbl">💰 Ingresos</div>
      <div class="val">${formatCurrency(data.totalIngresos)}</div>
    </div>
    <div class="resumen-card gastos">
      <div class="lbl">💸 Gastos</div>
      <div class="val">${formatCurrency(data.totalGastos)}</div>
    </div>
    <div class="resumen-card utilidad">
      <div class="lbl">📈 Utilidad neta</div>
      <div class="val">${formatCurrency(data.utilidad)}</div>
    </div>
  </div>

  <div class="margen-box">
    <div class="margen-label">Distribución financiera</div>
    <div class="barra-wrap">
      <div class="barra-gastos" style="width:${barraGastosW}%"></div>
      <div class="barra-margen" style="width:${barraMgW}%"></div>
    </div>
    <div class="margen-vals">
      <span style="color:#E74C3C">💸 Gastos ${barraGastosW}%</span>
      <span style="color:#27AE60">Margen ${formatNumber(data.margen, 1)}%</span>
    </div>
  </div>

  ${evolucionHTML}

  ${data.topGastos.length ? `
  <div class="section-title">💸 Gastos por categoría</div>
  <table>
    <thead><tr><th>Categoría</th><th>Barra</th><th>Monto</th><th>%</th></tr></thead>
    <tbody>${filasGastos}</tbody>
  </table>` : ''}

  ${data.topIngresos.length ? `
  <div class="section-title">💰 Ingresos por tipo</div>
  <table>
    <thead><tr><th>Tipo</th><th>Barra</th><th>Monto</th><th>%</th></tr></thead>
    <tbody>${filasIngresos}</tbody>
  </table>` : ''}

  ${data.cultivos.length ? `
  <div class="section-title">🌱 Rentabilidad por cultivo</div>
  <table>
    <thead><tr><th>Cultivo</th><th>Tipo</th><th>Gastos</th><th>Ingresos</th><th>Utilidad</th><th>ROI</th></tr></thead>
    <tbody>${filasCultivos}</tbody>
  </table>` : ''}

  ${data.cosechas.length ? `
  <div class="section-title">🌾 Cosechas del período</div>
  <table>
    <thead><tr><th>Producto</th><th>Cantidad</th><th>Valor estimado</th></tr></thead>
    <tbody>${filasCosechas}</tbody>
  </table>` : ''}

  ${data.animales.length ? `
  <div class="section-title">🐾 Inventario animal activo</div>
  <table>
    <thead><tr><th>Especie</th><th>Lote</th><th>Cabezas</th></tr></thead>
    <tbody>${data.animales.map(a=>`<tr><td>${a.especie}</td><td>${a.nombre_lote||'—'}</td><td style="font-weight:700">${a.cantidad}</td></tr>`).join('')}</tbody>
  </table>` : ''}

</div>

<div class="footer">
  Generado por <strong>AgroGranja</strong> · Gestión inteligente de tu finca · ${fechaHoy}
</div>

</body>
</html>`;

      const { uri } = await Print.printToFileAsync({ html, base64: false });
      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Reporte AgroGranja — ${periodoLabel}`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('PDF generado', 'El PDF fue creado en:\n' + uri);
      }
    } catch (e) {
      console.error('[PDF]', e);
      Alert.alert('Error', 'No se pudo generar el PDF: ' + e.message);
    } finally {
      setGenerandoPDF(false);
    }
  };

  const TIPO_ING = { venta:'Venta', cosecha_propia:'Cosecha', animal:'Animal', produccion_animal:'Producción', otro:'Otro' };
  const CAT_EMOJI = { 'Semillas':'🌱','Fertilizantes':'🧪','Plaguicidas':'🌿','Mano de obra':'👷','Veterinario':'🩺','Alimento animal':'🌾','Medicamentos animales':'💊','Herramientas':'🔧','Transporte':'🚛','Servicios':'💡','Otro':'📦' };
  const maxG = data.topGastos.length ? Math.max(...data.topGastos.map(g=>g.total)) : 1;
  const maxI = data.topIngresos.length ? Math.max(...data.topIngresos.map(i=>i.total)) : 1;
  const maxE = data.evolucion.length ? Math.max(...data.evolucion.flatMap(e=>[e.ingresos,e.gastos])) : 1;
  const barraGW = data.totalIngresos > 0 ? Math.min(Math.round((data.totalGastos/data.totalIngresos)*100), 100) : data.totalGastos > 0 ? 100 : 0;

  return (
    <ScrollView style={st.container} showsVerticalScrollIndicator={false}>
      {/* Selector período + PDF */}
      <View style={st.periodos}>
        {[['mes','Mes'],['trimestre','Trimestre'],['año','Año'],['total','Total']].map(([k,l]) => (
          <TouchableOpacity key={k} style={[st.pBtn, periodo===k && st.pBtnActive]} onPress={() => setPeriodo(k)}>
            <Text style={[st.pTxt, periodo===k && st.pTxtActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={st.pdfBtn} onPress={generarPDF} disabled={generandoPDF}>
          {generandoPDF
            ? <ActivityIndicator size="small" color={Colors.white} />
            : <Ionicons name="document-text-outline" size={20} color={Colors.white} />
          }
        </TouchableOpacity>
      </View>

      <View style={st.content}>
        {/* Resumen */}
        <View style={st.resumen}>
          <Text style={st.resumenLbl}>RESUMEN FINANCIERO</Text>
          <View style={st.resumenRow}>
            <View style={st.rItem}><Text style={st.rLbl}>Ingresos</Text><Text style={[st.rVal,{color:Colors.success}]}>{formatCurrency(data.totalIngresos)}</Text></View>
            <View style={st.rDiv}/>
            <View style={st.rItem}><Text style={st.rLbl}>Gastos</Text><Text style={[st.rVal,{color:Colors.danger}]}>{formatCurrency(data.totalGastos)}</Text></View>
          </View>
          <View style={st.utilRow}>
            <View><Text style={st.utilLbl}>Utilidad neta</Text><Text style={[st.utilVal,{color:data.utilidad>=0?Colors.success:Colors.danger}]}>{formatCurrency(data.utilidad)}</Text></View>
            <View style={[st.margenBox,{backgroundColor:(data.margen>=0?Colors.success:Colors.danger)+'30'}]}>
              <Text style={st.margenLbl}>Margen</Text>
              <Text style={[st.margenVal,{color:data.margen>=0?Colors.success:Colors.danger}]}>{formatNumber(data.margen,1)}%</Text>
            </View>
          </View>
          {/* Barra: sin movimientos no hay margen que mostrar */}
          {(data.totalIngresos>0||data.totalGastos>0)&&<>
          <View style={st.barra}>
            <View style={[st.barraG,{width:`${barraGW}%`}]}/>
            <View style={[st.barraM,{width:`${100-barraGW}%`}]}/>
          </View>
          <View style={st.barraLbls}>
            <Text style={[st.barraLbl,{color:Colors.danger}]}>Gastos {barraGW}%</Text>
            <Text style={[st.barraLbl,{color:Colors.success}]}>Margen {Math.max(0,100-barraGW)}%</Text>
          </View>
          </>}
        </View>

        {/* Evolución */}
        {data.evolucion.length > 1 && (
          <>
            <Text style={st.secTit}>📈 Evolución mensual</Text>
            <View style={st.card}>
              <View style={st.evLeg}>
                <View style={st.evLegItem}><View style={[st.evDot,{backgroundColor:Colors.success}]}/><Text style={st.evLegTxt}>Ingresos</Text></View>
                <View style={st.evLegItem}><View style={[st.evDot,{backgroundColor:Colors.danger}]}/><Text style={st.evLegTxt}>Gastos</Text></View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={st.evChart}>
                  {data.evolucion.map((e,i) => (
                    <View key={i} style={st.evCol}>
                      <View style={st.evBars}>
                        <View style={[st.evBar,{height:Math.max(4,(e.ingresos/maxE)*100),backgroundColor:Colors.success}]}/>
                        <View style={[st.evBar,{height:Math.max(4,(e.gastos/maxE)*100),backgroundColor:Colors.danger}]}/>
                      </View>
                      <Text style={st.evMes}>{e.mes.slice(5)}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          </>
        )}

        {data.topGastos.length > 0 && (
          <>
            <Text style={st.secTit}>💸 Gastos por categoría</Text>
            <View style={st.card}>
              {data.topGastos.map((g,i) => (
                <View key={i} style={st.barItem}>
                  <Text style={st.barLbl} numberOfLines={1}>{CAT_EMOJI[g.categoria]||'📦'} {g.categoria}</Text>
                  <View style={st.barTrack}><View style={[st.barFillR,{width:`${(g.total/maxG)*100}%`}]}/></View>
                  <Text style={[st.barVal,{color:Colors.danger}]}>{formatCurrency(g.total)}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {data.topIngresos.length > 0 && (
          <>
            <Text style={st.secTit}>💰 Ingresos por tipo</Text>
            <View style={st.card}>
              {data.topIngresos.map((ing,i) => (
                <View key={i} style={st.barItem}>
                  <Text style={st.barLbl} numberOfLines={1}>💰 {TIPO_ING[ing.tipo]||ing.tipo}</Text>
                  <View style={st.barTrack}><View style={[st.barFillG,{width:`${(ing.total/maxI)*100}%`}]}/></View>
                  <Text style={[st.barVal,{color:Colors.success}]}>{formatCurrency(ing.total)}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {data.cosechas.length > 0 && (
          <>
            <Text style={st.secTit}>🌾 Cosechas del período</Text>
            <View style={st.card}>
              {data.cosechas.map((c,i) => (
                <View key={i} style={st.cosItem}>
                  <Text style={st.cosProd}>🌿 {c.producto}</Text>
                  <Text style={st.cosSub}>{formatNumber(c.qty)} {c.unidad}</Text>
                  {c.val?<Text style={st.cosVal}>{formatCurrency(c.val)}</Text>:null}
                </View>
              ))}
            </View>
          </>
        )}

        {data.cultivos.length > 0 && (
          <>
            <Text style={st.secTit}>🌱 Rentabilidad por cultivo</Text>
            {data.cultivos.map((c,i) => {
              const roi = c.gastos>0?((c.ingresos-c.gastos)/c.gastos*100):0;
              const pos = c.ingresos>=c.gastos;
              return (
                <View key={i} style={st.culCard}>
                  <View style={st.culHeader}>
                    <Text style={st.culNombre} numberOfLines={1}>{c.nombre}</Text>
                    <View style={[st.roiBadge,{backgroundColor:pos?Colors.success+'20':Colors.danger+'15'}]}>
                      <Text style={[st.roiVal,{color:pos?Colors.success:Colors.danger}]}>ROI {formatNumber(roi,1)}%</Text>
                    </View>
                  </View>
                  <View style={st.culRow}>
                    <Text style={st.culStat}>Gastos: <Text style={{color:Colors.danger,fontWeight:'700'}}>{formatCurrency(c.gastos)}</Text></Text>
                    <Text style={st.culStat}>Ingresos: <Text style={{color:Colors.success,fontWeight:'700'}}>{formatCurrency(c.ingresos)}</Text></Text>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {data.animales.length > 0 && (
          <>
            <Text style={st.secTit}>🐾 Inventario animal activo</Text>
            <View style={st.card}>
              {data.animales.map((a,i) => (
                <View key={i} style={st.barItem}>
                  <Text style={st.barLbl} numberOfLines={1}>{a.nombre_lote||a.especie}</Text>
                  <View style={st.barTrack}><View style={[st.barFillA,{width:`${Math.max(10,(a.cantidad/Math.max(...data.animales.map(x=>x.cantidad)))*100)}%`}]}/></View>
                  <Text style={[st.barVal,{color:Colors.animales}]}>{a.cantidad} cab.</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Botón PDF grande */}
        <TouchableOpacity style={[st.pdfFullBtn, generandoPDF && {opacity:0.65}]} onPress={generarPDF} disabled={generandoPDF}>
          {generandoPDF
            ? <><ActivityIndicator size="small" color={Colors.white}/><Text style={st.pdfFullTxt}>Generando PDF...</Text></>
            : <><Ionicons name="document-text" size={22} color={Colors.white}/><Text style={st.pdfFullTxt}>Exportar reporte en PDF</Text></>
          }
        </TouchableOpacity>
        <Text style={st.pdfHint}>El PDF incluye todas las gráficas y tablas del período seleccionado</Text>

        <View style={{height:30}}/>
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container:{flex:1,backgroundColor:Colors.background},
  periodos:{flexDirection:'row',backgroundColor:Colors.surface,borderBottomWidth:1,borderBottomColor:Colors.border,alignItems:'center'},
  pBtn:{flex:1,paddingVertical:12,alignItems:'center',borderBottomWidth:2,borderBottomColor:'transparent'},
  pBtnActive:{borderBottomColor:Colors.secondary},
  pTxt:{fontSize:12,fontWeight:'600',color:Colors.textMuted},
  pTxtActive:{color:Colors.secondary},
  pdfBtn:{width:36,height:36,borderRadius:10,backgroundColor:Colors.primary,alignItems:'center',justifyContent:'center',margin:6},
  content:{padding:Spacing.base},
  resumen:{backgroundColor:Colors.primary,borderRadius:BorderRadius.xl,padding:Spacing.lg,marginBottom:Spacing.lg,...Shadows.medium},
  resumenLbl:{fontSize:11,color:Colors.secondaryLight,fontWeight:'700',marginBottom:14,textTransform:'uppercase',letterSpacing:1},
  resumenRow:{flexDirection:'row',marginBottom:Spacing.md},
  rItem:{flex:1,alignItems:'center'},
  rLbl:{fontSize:12,color:Colors.secondaryLight,marginBottom:4},
  rVal:{fontSize:18,fontWeight:'800'},
  rDiv:{width:1,backgroundColor:'rgba(255,255,255,0.15)',marginHorizontal:8},
  utilRow:{flexDirection:'row',alignItems:'center',paddingTop:Spacing.md,borderTopWidth:1,borderTopColor:'rgba(255,255,255,0.12)',marginBottom:Spacing.md},
  utilLbl:{fontSize:12,color:Colors.secondaryLight},
  utilVal:{fontSize:22,fontWeight:'800'},
  margenBox:{marginLeft:'auto',alignItems:'center',borderRadius:BorderRadius.lg,padding:Spacing.md},
  margenLbl:{fontSize:11,color:Colors.secondaryLight},
  margenVal:{fontSize:20,fontWeight:'800'},
  barra:{height:10,backgroundColor:'rgba(255,255,255,0.15)',borderRadius:5,overflow:'hidden',flexDirection:'row',marginBottom:6},
  barraG:{height:'100%',backgroundColor:Colors.danger},
  barraM:{height:'100%',backgroundColor:Colors.success},
  barraLbls:{flexDirection:'row',justifyContent:'space-between'},
  barraLbl:{fontSize:11,fontWeight:'600'},
  secTit:{fontSize:16,fontWeight:'700',color:Colors.textPrimary,marginBottom:Spacing.md,marginTop:Spacing.sm},
  card:{backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.base,marginBottom:Spacing.md,...Shadows.small},
  barItem:{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:9,borderBottomWidth:1,borderBottomColor:Colors.borderLight},
  barLbl:{width:110,fontSize:11,color:Colors.textSecondary},
  barTrack:{flex:1,height:10,backgroundColor:Colors.borderLight,borderRadius:5,overflow:'hidden'},
  barFillR:{height:'100%',backgroundColor:Colors.danger,borderRadius:5},
  barFillG:{height:'100%',backgroundColor:Colors.success,borderRadius:5},
  barFillA:{height:'100%',backgroundColor:Colors.animales,borderRadius:5},
  barVal:{width:80,fontSize:11,fontWeight:'700',textAlign:'right'},
  evLeg:{flexDirection:'row',gap:16,marginBottom:12},
  evLegItem:{flexDirection:'row',alignItems:'center',gap:6},
  evDot:{width:10,height:10,borderRadius:5},
  evLegTxt:{fontSize:12,color:Colors.textSecondary},
  evChart:{flexDirection:'row',alignItems:'flex-end',gap:16,paddingVertical:8,paddingHorizontal:4},
  evCol:{alignItems:'center',gap:4},
  evBars:{flexDirection:'row',alignItems:'flex-end',gap:4,height:100},
  evBar:{width:16,borderRadius:3},
  evMes:{fontSize:10,color:Colors.textMuted,fontWeight:'600'},
  cosItem:{flexDirection:'row',alignItems:'center',paddingVertical:10,borderBottomWidth:1,borderBottomColor:Colors.borderLight,gap:10},
  cosProd:{flex:1,fontSize:14,fontWeight:'600',color:Colors.textPrimary},
  cosSub:{fontSize:12,color:Colors.textMuted},
  cosVal:{fontSize:14,fontWeight:'700',color:Colors.cosechas},
  culCard:{backgroundColor:Colors.surface,borderRadius:BorderRadius.lg,padding:Spacing.md,marginBottom:Spacing.md,...Shadows.small},
  culHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:8},
  culNombre:{fontSize:14,fontWeight:'700',color:Colors.textPrimary,flex:1},
  roiBadge:{paddingHorizontal:10,paddingVertical:4,borderRadius:999},
  roiVal:{fontSize:13,fontWeight:'800'},
  culRow:{flexDirection:'row',gap:Spacing.md},
  culStat:{fontSize:12,color:Colors.textSecondary},
  pdfFullBtn:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,backgroundColor:Colors.primary,borderRadius:BorderRadius.xl,paddingVertical:16,marginTop:Spacing.lg,...Shadows.medium},
  pdfFullTxt:{fontSize:16,fontWeight:'700',color:Colors.white},
  pdfHint:{textAlign:'center',fontSize:12,color:Colors.textMuted,marginTop:8,lineHeight:17},
});
