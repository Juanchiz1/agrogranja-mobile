// src/screens/ingresos/IngresosScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbGet } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { SyncBar } from '../../components/sync/SyncBar';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate } from '../../utils/helpers';

const TIPO_LABELS = { venta: 'Venta', cosecha_propia: 'Cosecha', animal: 'Animal', produccion_animal: 'Producción', otro: 'Otro' };

export default function IngresosScreen({ navigation }) {
  const { usuario } = useAuth();
  const [ingresos, setIngresos] = useState([]);
  const [totals, setTotals] = useState({ mes: 0, total: 0 });

  const loadData = async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const data = await dbQuery('SELECT * FROM ingresos WHERE usuario_id=? ORDER BY fecha DESC', [uid]);
    setIngresos(data);
    const mes = new Date().toISOString().slice(0, 7);
    const tm = await dbGet('SELECT SUM(valor_total) as t FROM ingresos WHERE usuario_id=? AND fecha LIKE ?', [uid, `${mes}%`]);
    const tt = await dbGet('SELECT SUM(valor_total) as t FROM ingresos WHERE usuario_id=?', [uid]);
    setTotals({ mes: tm?.t || 0, total: tt?.t || 0 });
  };

  useFocusEffect(useCallback(() => { loadData(); }, [usuario]));

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.item} onPress={() => navigation.navigate('IngresoForm', { ingreso: item })} activeOpacity={0.8}>
      <View style={styles.itemIcon}>
        <Text style={styles.emoji}>💰</Text>
      </View>
      <View style={styles.itemBody}>
        <Text style={styles.itemDesc} numberOfLines={1}>{item.descripcion}</Text>
        <Text style={styles.itemMeta}>{TIPO_LABELS[item.tipo] || item.tipo} · {formatDate(item.fecha)}</Text>
        {item.comprador && <Text style={styles.itemSub}>{item.comprador}</Text>}
      </View>
      <Text style={styles.itemValor}>{formatCurrency(item.valor_total)}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <SyncBar />
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Este mes</Text>
          <Text style={[styles.summaryValue, { color: Colors.success }]}>{formatCurrency(totals.mes)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total histórico</Text>
          <Text style={[styles.summaryValue, { color: Colors.success }]}>{formatCurrency(totals.total)}</Text>
        </View>
      </View>
      <FlatList data={ingresos} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState icon="trending-up-outline" title="Sin ingresos" subtitle="Registra tus ingresos de ventas."
            action={() => navigation.navigate('IngresoForm')} actionLabel="Nuevo ingreso" />
        }
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('IngresoForm')}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, padding: Spacing.base, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, gap: 12 },
  summaryItem: { flex: 1 },
  summaryLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '600' },
  summaryValue: { fontSize: 17, fontWeight: '800' },
  summaryDivider: { width: 1, height: 36, backgroundColor: Colors.borderLight },
  list: { paddingHorizontal: Spacing.base, paddingTop: Spacing.md, paddingBottom: 100 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, padding: Spacing.md, ...Shadows.small },
  itemIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.success + '15', alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 22 },
  itemBody: { flex: 1 },
  itemDesc: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  itemMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  itemSub: { fontSize: 12, color: Colors.textMuted },
  itemValor: { fontSize: 15, fontWeight: '800', color: Colors.success },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
