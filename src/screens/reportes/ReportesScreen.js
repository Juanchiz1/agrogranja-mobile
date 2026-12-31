// src/screens/reportes/ReportesScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { dbQuery, dbGet } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Button, EmptyState } from '../../components/common';
import { FinanzasTabs } from '../../components/common/FinanzasTabs';
import { IconoCaja, iconoCultivo, iconoEspecie } from '../../components/common/Icono';
import { BarrasMeses, Dona } from '../../components/common/Graficos';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatNumber, nombreMes, plural, primerDiaDelMes, tipoIngresoLabel, todayISO } from '../../utils/helpers';
import { htmlReporte } from '../../utils/reportePdf';

const PERIODOS = [['mes', 'Mes'], ['trimestre', '3 meses'], ['semestre', '6 meses'], ['anio', 'Año'], ['todo', 'Todo']];
const MESES_ATRAS = { mes: 0, trimestre: -2, semestre: -5 };
const MESES_GRAFICA = 6;

const desdeCuando = (periodo) => {
  const hoy = todayISO();
  if (periodo === 'todo') return '0000-01-01';
  if (periodo === 'anio') return `${hoy.slice(0, 4)}-01-01`;
  return primerDiaDelMes(hoy, MESES_ATRAS[periodo]);
};

const etiquetaPeriodo = (periodo) => {
  const hoy = todayISO();
  return {
    mes: `${nombreMes(hoy)} de ${hoy.slice(0, 4)}`, trimestre: 'Últimos 3 meses', semestre: 'Últimos 6 meses',
    anio: `Año ${hoy.slice(0, 4)}`, todo: 'Todo lo registrado',
  }[periodo];
};

const Seccion = ({ titulo, children }) => (
  <View style={styles.seccion}>
    <Text style={styles.titulo}>{titulo}</Text>
    <View style={styles.tarjeta}>{children}</View>
  </View>
);

export default function ReportesScreen() {
  const { usuario } = useAuth();
  const [periodo, setPeriodo] = useState('mes');
  const [generando, setGenerando] = useState(false);
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    const uid = usuario.id;
    const desde = desdeCuando(periodo);
    // La gráfica mensual siempre muestra varios meses para poder comparar
    const desdeGrafica = primerDiaDelMes(todayISO(), -(MESES_GRAFICA - 1));
    const [ing, gas, topGastos, topIngresos, cultivos, animales, cosechas, porMes] = await Promise.all([
      dbGet('SELECT COALESCE(SUM(valor_total),0) AS t FROM ingresos WHERE usuario_id=? AND fecha>=?', [uid, desde]),
      dbGet('SELECT COALESCE(SUM(valor),0) AS t FROM gastos WHERE usuario_id=? AND fecha>=?', [uid, desde]),
      dbQuery('SELECT categoria, SUM(valor) AS total FROM gastos WHERE usuario_id=? AND fecha>=? GROUP BY categoria ORDER BY total DESC', [uid, desde]),
      dbQuery('SELECT tipo, SUM(valor_total) AS total FROM ingresos WHERE usuario_id=? AND fecha>=? GROUP BY tipo ORDER BY total DESC', [uid, desde]),
      dbQuery(`SELECT * FROM (SELECT c.id, c.nombre, c.tipo,
                 COALESCE((SELECT SUM(valor) FROM gastos WHERE cultivo_id=c.id AND fecha>=?),0) AS gastos,
                 COALESCE((SELECT SUM(valor_total) FROM ingresos WHERE cultivo_id=c.id AND fecha>=?),0) AS ingresos
               FROM cultivos c WHERE c.usuario_id=?) WHERE gastos>0 OR ingresos>0 ORDER BY ingresos-gastos DESC`, [desde, desde, uid]),
      dbQuery("SELECT id, especie, nombre_lote, cantidad FROM animales WHERE usuario_id=? AND estado='activo' ORDER BY cantidad DESC", [uid]),
      dbQuery(`SELECT producto, unidad, SUM(cantidad) AS qty, SUM(valor_estimado) AS val FROM cosechas
               WHERE usuario_id=? AND fecha_cosecha>=? GROUP BY producto, unidad ORDER BY val DESC`, [uid, desde]),
      dbQuery(`SELECT mes, SUM(i) AS ingresos, SUM(g) AS gastos FROM (
                 SELECT substr(fecha,1,7) AS mes, valor_total AS i, 0 AS g FROM ingresos WHERE usuario_id=? AND fecha>=?
                 UNION ALL SELECT substr(fecha,1,7), 0, valor FROM gastos WHERE usuario_id=? AND fecha>=?
               ) GROUP BY mes`, [uid, desdeGrafica, uid, desdeGrafica]),
    ]);
    const evolucion = Array.from({ length: MESES_GRAFICA }, (_, i) => {
      const mes = primerDiaDelMes(desdeGrafica, i).slice(0, 7);
      return { mes, ingresos: 0, gastos: 0, ...porMes.find(m => m.mes === mes) };
    });
    // Se quitan los meses vacíos del comienzo, cuando la finca todavía no usaba la app
    while (evolucion.length > 1 && !evolucion[0].ingresos && !evolucion[0].gastos) evolucion.shift();
    setData({ totalIngresos: ing.t, totalGastos: gas.t, utilidad: ing.t - gas.t, topGastos, topIngresos, cultivos, animales, cosechas, evolucion });
  }, [usuario.id, periodo]);

  useFocusEffect(useCallback(() => { load().catch(e => console.warn('[reportes]', e.message)); }, [load]));

  const exportarPDF = async () => {
    setGenerando(true);
    try {
      const { uri } = await Print.printToFileAsync({ html: htmlReporte({ data, usuario, periodo: etiquetaPeriodo(periodo) }) });
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Reporte de la finca', UTI: 'com.adobe.pdf' });
    } catch (e) {
      console.warn('[pdf]', e.message);
      Alert.alert('No se pudo crear el PDF', 'Inténtalo de nuevo.');
    } finally { setGenerando(false); }
  };

  const sinDatos = data && !data.totalIngresos && !data.totalGastos && !data.cosechas.length;

  return (
    <View style={styles.container}>
      <FinanzasTabs />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.periodos}>
          {PERIODOS.map(([k, l]) => (
            <TouchableOpacity key={k} style={[styles.periodo, periodo === k && styles.periodoActivo]} onPress={() => setPeriodo(k)}>
              <Text style={[styles.periodoTxt, periodo === k && { color: Colors.white }]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {data && (
          <>
            <View style={styles.resumen}>
              <Text style={styles.resumenLbl}>{data.utilidad >= 0 ? 'Te quedó' : 'Te faltó'}</Text>
              <Text style={[styles.resumenVal, data.utilidad < 0 && { color: Colors.negativoOscuro }]} numberOfLines={1} adjustsFontSizeToFit>
                {formatCurrency(Math.abs(data.utilidad))}
              </Text>
              {data.totalIngresos > 0 && data.utilidad >= 0 && (
                <Text style={styles.resumenLbl}>De cada $100 que entraron, te quedaron ${Math.round((data.utilidad / data.totalIngresos) * 100)}</Text>
              )}
              <View style={styles.resumenFila}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resumenLbl}>Entró</Text>
                  <Text style={[styles.resumenMonto, { color: Colors.positivoOscuro }]}>{formatCurrency(data.totalIngresos)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resumenLbl}>Salió</Text>
                  <Text style={[styles.resumenMonto, { color: Colors.negativoOscuro }]}>{formatCurrency(data.totalGastos)}</Text>
                </View>
              </View>
            </View>

            {sinDatos && <EmptyState icon="stats-chart-outline" title="Aún no hay movimientos" subtitle="Cuando registres gastos e ingresos, aquí verás cómo va la finca." />}

            {data.evolucion.some(m => m.ingresos || m.gastos) && (
              <Seccion titulo="Mes por mes">
                <BarrasMeses datos={data.evolucion.map(m => ({
                  etiqueta: nombreMes(m.mes).slice(0, 3), etiquetaLarga: `Te quedó en ${nombreMes(m.mes)}`, ingresos: m.ingresos, gastos: m.gastos,
                }))} />
              </Seccion>
            )}
            {data.topGastos.length > 0 && (
              <Seccion titulo="¿En qué se fue la plata?">
                <Dona datos={data.topGastos.map(g => ({ etiqueta: g.categoria, valor: g.total }))} />
              </Seccion>
            )}
            {data.topIngresos.length > 0 && (
              <Seccion titulo="¿De dónde entró?">
                <Dona datos={data.topIngresos.map(i => ({ etiqueta: tipoIngresoLabel[i.tipo] || i.tipo, valor: i.total }))} />
              </Seccion>
            )}
            {data.cultivos.length > 0 && (
              <Seccion titulo="Cómo va cada cultivo">
                {data.cultivos.map((c, i) => (
                  <View key={c.id} style={[styles.fila, i > 0 && styles.filaBorde]}>
                    <IconoCaja name={iconoCultivo(c.tipo)} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.filaTit} numberOfLines={1}>{c.nombre}</Text>
                      <Text style={styles.filaSub}>Entró {formatCurrency(c.ingresos)}, salió {formatCurrency(c.gastos)}</Text>
                    </View>
                    <Text style={[styles.filaVal, { color: c.ingresos >= c.gastos ? Colors.success : Colors.danger }]}>{formatCurrency(c.ingresos - c.gastos)}</Text>
                  </View>
                ))}
              </Seccion>
            )}
            {data.cosechas.length > 0 && (
              <Seccion titulo="Cosechas">
                {data.cosechas.map((c, i) => (
                  <View key={c.producto + c.unidad} style={[styles.fila, i > 0 && styles.filaBorde]}>
                    <IconoCaja name={iconoCultivo(c.producto)} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.filaTit}>{c.producto}</Text>
                      <Text style={styles.filaSub}>{formatNumber(c.qty)} {c.unidad}</Text>
                    </View>
                    {c.val > 0 && <Text style={styles.filaVal}>{formatCurrency(c.val)}</Text>}
                  </View>
                ))}
              </Seccion>
            )}
            {data.animales.length > 0 && (
              <Seccion titulo="Animales en la finca">
                {data.animales.map((a, i) => (
                  <View key={a.id} style={[styles.fila, i > 0 && styles.filaBorde]}>
                    <IconoCaja name={iconoEspecie(a.especie)} size={40} />
                    <Text style={[styles.filaTit, { flex: 1 }]} numberOfLines={1}>{a.nombre_lote || a.especie}</Text>
                    <Text style={styles.filaSub}>{plural(a.cantidad, 'animal', 'animales')}</Text>
                  </View>
                ))}
              </Seccion>
            )}
            <Button title={generando ? 'Creando PDF...' : 'Compartir en PDF'} icon="document-text-outline" loading={generando} onPress={exportarPDF} style={{ marginTop: Spacing.xl }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxxl },
  periodos: { flexDirection: 'row', gap: 6, marginBottom: Spacing.md },
  periodo: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: BorderRadius.md, backgroundColor: Colors.surface },
  periodoActivo: { backgroundColor: Colors.primary },
  periodoTxt: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  resumen: { backgroundColor: Colors.primary, borderRadius: BorderRadius.lg, padding: Spacing.lg },
  resumenLbl: { fontSize: 14, color: Colors.secondaryLight },
  resumenVal: { fontSize: 34, fontWeight: '800', color: Colors.white },
  resumenFila: { flexDirection: 'row', marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.16)' },
  resumenMonto: { fontSize: 17, fontWeight: '700', marginTop: 2 },
  seccion: { marginTop: Spacing.xl },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.sm },
  tarjeta: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.base, ...Shadows.small },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  filaBorde: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  filaTit: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  filaSub: { fontSize: 13, color: Colors.textMuted, marginTop: 1 },
  filaVal: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
});
