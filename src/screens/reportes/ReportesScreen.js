// src/screens/reportes/ReportesScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbGet } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, StatBox, SectionHeader } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatNumber, formatDate } from '../../utils/helpers';

const { width } = Dimensions.get('window');

export default function ReportesScreen() {
  const { usuario } = useAuth();
  const [periodo, setPeriodo] = useState('mes');
  const [data, setData] = useState({
    totalIngresos: 0, totalGastos: 0, utilidad: 0, margen: 0,
    topGastos: [], topIngresos: [], cultivos: [], porCategoria: [],
  });

  const getPeriodoFecha = () => {
    const hoy = new Date();
    if (periodo === 'mes') {
      return new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().slice(0, 10);
    } else if (periodo === 'trimestre') {
      const m = hoy.getMonth() - 2;
      return new Date(hoy.getFullYear(), m < 0 ? 0 : m, 1).toISOString().slice(0, 10);
    } else if (periodo === 'año') {
      return `${hoy.getFullYear()}-01-01`;
    }
    return '2020-01-01';
  };

  const loadData = async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const desde = getPeriodoFecha();

    const [ingTot, gastTot] = await Promise.all([
      dbGet('SELECT SUM(valor_total) as t FROM ingresos WHERE usuario_id=? AND fecha>=?', [uid, desde]),
      dbGet('SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha>=?', [uid, desde]),
    ]);

    const totalIngresos = ingTot?.t || 0;
    const totalGastos = gastTot?.t || 0;
    const utilidad = totalIngresos - totalGastos;
    const margen = totalIngresos > 0 ? (utilidad / totalIngresos) * 100 : 0;

    const topGastos = await dbQuery(
      'SELECT categoria, SUM(valor) as total FROM gastos WHERE usuario_id=? AND fecha>=? GROUP BY categoria ORDER BY total DESC LIMIT 6',
      [uid, desde]
    );

    const topIngresos = await dbQuery(
      'SELECT tipo, SUM(valor_total) as total FROM ingresos WHERE usuario_id=? AND fecha>=? GROUP BY tipo ORDER BY total DESC LIMIT 5',
      [uid, desde]
    );

    const cultivosData = await dbQuery(
      `SELECT c.nombre, c.tipo,
        COALESCE((SELECT SUM(g.valor) FROM gastos g WHERE g.cultivo_id=c.id AND g.fecha>=?),0) as gastos,
        COALESCE((SELECT SUM(i.valor_total) FROM ingresos i WHERE i.cultivo_id=c.id AND i.fecha>=?),0) as ingresos
       FROM cultivos c WHERE c.usuario_id=? ORDER BY ingresos DESC LIMIT 6`,
      [desde, desde, uid]
    );

    setData({ totalIngresos, totalGastos, utilidad, margen, topGastos, topIngresos, cultivos: cultivosData });
  };

  useFocusEffect(useCallback(() => { loadData(); }, [usuario, periodo]));

  const TIPO_ING_LABEL = { venta: 'Venta', cosecha_propia: 'Cosecha', animal: 'Animal', produccion_animal: 'Producción', otro: 'Otro' };

  const maxGasto = data.topGastos.length > 0 ? Math.max(...data.topGastos.map(g => g.total)) : 1;
  const maxIngreso = data.topIngresos.length > 0 ? Math.max(...data.topIngresos.map(i => i.total)) : 1;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Selector de período */}
      <View style={styles.periodos}>
        {[['mes', 'Este mes'], ['trimestre', 'Trimestre'], ['año', 'Este año'], ['total', 'Total']].map(([k, l]) => (
          <TouchableOpacity key={k} style={[styles.periodoBtn, periodo === k && styles.periodoBtnActive]} onPress={() => setPeriodo(k)}>
            <Text style={[styles.periodoText, periodo === k && styles.periodoTextActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.content}>
        {/* Resumen principal */}
        <View style={styles.resumenCard}>
          <Text style={styles.resumenTitle}>Resumen financiero</Text>
          <View style={styles.resumenRow}>
            <View style={styles.resumenItem}>
              <Text style={styles.resumenLabel}>Ingresos</Text>
              <Text style={[styles.resumenValue, { color: Colors.success }]}>{formatCurrency(data.totalIngresos)}</Text>
            </View>
            <View style={styles.resumenDivider} />
            <View style={styles.resumenItem}>
              <Text style={styles.resumenLabel}>Gastos</Text>
              <Text style={[styles.resumenValue, { color: Colors.danger }]}>{formatCurrency(data.totalGastos)}</Text>
            </View>
          </View>
          <View style={styles.utilidadRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.utilidadLabel}>Utilidad neta</Text>
              <Text style={[styles.utilidadValue, { color: data.utilidad >= 0 ? Colors.success : Colors.danger }]}>
                {formatCurrency(data.utilidad)}
              </Text>
            </View>
            <View style={styles.margenWrap}>
              <Text style={styles.margenLabel}>Margen</Text>
              <Text style={[styles.margenValue, { color: data.margen >= 0 ? Colors.success : Colors.danger }]}>
                {formatNumber(data.margen, 1)}%
              </Text>
            </View>
          </View>
          {/* Barra de utilidad */}
          <View style={styles.barraContainer}>
            <View style={styles.barra}>
              {data.totalIngresos > 0 && (
                <View style={[styles.barraGasto, { width: `${Math.min((data.totalGastos / data.totalIngresos) * 100, 100)}%` }]} />
              )}
            </View>
            <View style={styles.barraLabels}>
              <Text style={[styles.barraLabel, { color: Colors.danger }]}>Gastos {formatNumber((data.totalIngresos > 0 ? (data.totalGastos / data.totalIngresos) * 100 : 0), 0)}%</Text>
              <Text style={[styles.barraLabel, { color: Colors.success }]}>Margen {formatNumber(data.margen, 0)}%</Text>
            </View>
          </View>
        </View>

        {/* Gastos por categoría */}
        {data.topGastos.length > 0 && (
          <>
            <SectionHeader title="Gastos por categoría" />
            <Card>
              {data.topGastos.map((g, i) => (
                <View key={i} style={styles.barItem}>
                  <Text style={styles.barLabel} numberOfLines={1}>{g.categoria}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${(g.total / maxGasto) * 100}%`, backgroundColor: Colors.danger }]} />
                  </View>
                  <Text style={styles.barValue}>{formatCurrency(g.total)}</Text>
                </View>
              ))}
            </Card>
          </>
        )}

        {/* Ingresos por tipo */}
        {data.topIngresos.length > 0 && (
          <>
            <SectionHeader title="Ingresos por tipo" />
            <Card>
              {data.topIngresos.map((ing, i) => (
                <View key={i} style={styles.barItem}>
                  <Text style={styles.barLabel} numberOfLines={1}>{TIPO_ING_LABEL[ing.tipo] || ing.tipo}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${(ing.total / maxIngreso) * 100}%`, backgroundColor: Colors.success }]} />
                  </View>
                  <Text style={[styles.barValue, { color: Colors.success }]}>{formatCurrency(ing.total)}</Text>
                </View>
              ))}
            </Card>
          </>
        )}

        {/* Rentabilidad por cultivo */}
        {data.cultivos.length > 0 && (
          <>
            <SectionHeader title="Rentabilidad por cultivo" />
            {data.cultivos.map((c, i) => {
              const roi = c.gastos > 0 ? ((c.ingresos - c.gastos) / c.gastos) * 100 : 0;
              const positivo = c.ingresos >= c.gastos;
              return (
                <View key={i} style={styles.cultivoCard}>
                  <View style={styles.cultivoHeader}>
                    <Text style={styles.cultivoNombre} numberOfLines={1}>{c.nombre}</Text>
                    <Text style={[styles.cultivoRoi, { color: positivo ? Colors.success : Colors.danger }]}>
                      ROI: {formatNumber(roi, 1)}%
                    </Text>
                  </View>
                  <View style={styles.cultivoRow}>
                    <Text style={styles.cultivoLabel}>Gastos: <Text style={{ color: Colors.danger }}>{formatCurrency(c.gastos)}</Text></Text>
                    <Text style={styles.cultivoLabel}>Ingresos: <Text style={{ color: Colors.success }}>{formatCurrency(c.ingresos)}</Text></Text>
                    <Text style={styles.cultivoLabel}>Utilidad: <Text style={{ color: positivo ? Colors.success : Colors.danger }}>{formatCurrency(c.ingresos - c.gastos)}</Text></Text>
                  </View>
                </View>
              );
            })}
          </>
        )}

        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  periodos: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  periodoBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  periodoBtnActive: { borderBottomColor: Colors.secondary },
  periodoText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  periodoTextActive: { color: Colors.secondary },
  content: { padding: Spacing.base },
  resumenCard: { backgroundColor: Colors.primary, borderRadius: BorderRadius.xl, padding: Spacing.lg, marginBottom: Spacing.lg, ...Shadows.medium },
  resumenTitle: { fontSize: 12, color: Colors.secondaryLight, fontWeight: '700', marginBottom: 14, textTransform: 'uppercase', letterSpacing: 1 },
  resumenRow: { flexDirection: 'row', marginBottom: Spacing.md },
  resumenItem: { flex: 1, alignItems: 'center' },
  resumenLabel: { fontSize: 12, color: Colors.secondaryLight, marginBottom: 4 },
  resumenValue: { fontSize: 18, fontWeight: '800' },
  resumenDivider: { width: 1, backgroundColor: Colors.primaryLight, marginHorizontal: Spacing.md },
  utilidadRow: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.primaryLight },
  utilidadLabel: { fontSize: 12, color: Colors.secondaryLight },
  utilidadValue: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  margenWrap: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.lg, padding: Spacing.md },
  margenLabel: { fontSize: 11, color: Colors.secondaryLight },
  margenValue: { fontSize: 20, fontWeight: '800' },
  barraContainer: { marginTop: Spacing.md },
  barra: { height: 8, backgroundColor: Colors.primaryLight, borderRadius: 4, overflow: 'hidden' },
  barraGasto: { height: '100%', backgroundColor: Colors.danger, borderRadius: 4 },
  barraLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  barraLabel: { fontSize: 11, fontWeight: '600' },
  barItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  barLabel: { width: 100, fontSize: 12, color: Colors.textSecondary },
  barTrack: { flex: 1, height: 8, backgroundColor: Colors.borderLight, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  barValue: { width: 80, fontSize: 12, fontWeight: '700', color: Colors.textPrimary, textAlign: 'right' },
  cultivoCard: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadows.small },
  cultivoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cultivoNombre: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1 },
  cultivoRoi: { fontSize: 14, fontWeight: '800' },
  cultivoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cultivoLabel: { fontSize: 12, color: Colors.textSecondary },
});
