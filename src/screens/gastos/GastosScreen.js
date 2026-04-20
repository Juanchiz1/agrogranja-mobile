// src/screens/gastos/GastosScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbRun, dbGet } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, Card } from '../../components/common';
import { SyncBar } from '../../components/sync/SyncBar';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate, categoriaGastoEmoji } from '../../utils/helpers';

export default function GastosScreen({ navigation }) {
  const { usuario } = useAuth();
  const [gastos, setGastos] = useState([]);
  const [totals, setTotals] = useState({ mes: 0, total: 0 });

  const loadData = async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const g = await dbQuery('SELECT * FROM gastos WHERE usuario_id=? ORDER BY fecha DESC', [uid]);
    setGastos(g);
    const mes = new Date().toISOString().slice(0, 7);
    const tm = await dbGet('SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha LIKE ?', [uid, `${mes}%`]);
    const tt = await dbGet('SELECT SUM(valor) as t FROM gastos WHERE usuario_id=?', [uid]);
    setTotals({ mes: tm?.t || 0, total: tt?.t || 0 });
  };

  useFocusEffect(useCallback(() => { loadData(); }, [usuario]));

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => navigation.navigate('GastoForm', { gasto: item })}
      activeOpacity={0.8}
    >
      <View style={styles.itemIcon}>
        <Text style={styles.emoji}>{categoriaGastoEmoji[item.categoria] || '📦'}</Text>
      </View>
      <View style={styles.itemBody}>
        <Text style={styles.itemDesc} numberOfLines={1}>{item.descripcion}</Text>
        <Text style={styles.itemCat}>{item.categoria} · {formatDate(item.fecha)}</Text>
        {item.proveedor && <Text style={styles.itemSub}>{item.proveedor}</Text>}
      </View>
      <View style={styles.itemRight}>
        <Text style={styles.itemValor}>{formatCurrency(item.valor)}</Text>
        {item.pendiente_sync === 1 && (
          <Ionicons name="cloud-upload-outline" size={14} color={Colors.pendingSync} />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <SyncBar />
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Este mes</Text>
          <Text style={[styles.summaryValue, { color: Colors.danger }]}>{formatCurrency(totals.mes)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total histórico</Text>
          <Text style={[styles.summaryValue, { color: Colors.danger }]}>{formatCurrency(totals.total)}</Text>
        </View>
        <TouchableOpacity style={styles.ingresoBtn} onPress={() => navigation.navigate('Ingresos')}>
          <Ionicons name="trending-up-outline" size={16} color={Colors.success} />
          <Text style={styles.ingresoBtnText}>Ver Ingresos</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={gastos} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState icon="cash-outline" title="Sin gastos" subtitle="Registra gastos de tu finca."
            action={() => navigation.navigate('GastoForm')} actionLabel="Nuevo gasto" />
        }
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('GastoForm')}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  summary: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, padding: Spacing.base,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    gap: 12,
  },
  summaryItem: { flex: 1 },
  summaryLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '600' },
  summaryValue: { fontSize: 17, fontWeight: '800' },
  summaryDivider: { width: 1, height: 36, backgroundColor: Colors.borderLight },
  ingresoBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.success + '15', paddingHorizontal: 10, paddingVertical: 6, borderRadius: BorderRadius.full },
  ingresoBtnText: { fontSize: 12, color: Colors.success, fontWeight: '700' },
  list: { paddingHorizontal: Spacing.base, paddingTop: Spacing.md, paddingBottom: 100 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, padding: Spacing.md, ...Shadows.small },
  itemIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.danger + '12', alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 22 },
  itemBody: { flex: 1 },
  itemDesc: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  itemCat: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  itemSub: { fontSize: 12, color: Colors.textMuted },
  itemRight: { alignItems: 'flex-end', gap: 4 },
  itemValor: { fontSize: 15, fontWeight: '800', color: Colors.danger },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.danger, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
