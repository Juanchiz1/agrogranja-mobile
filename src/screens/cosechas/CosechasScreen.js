// src/screens/cosechas/CosechasScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate, formatNumber } from '../../utils/helpers';

const CALIDAD_COLORS = { excelente: Colors.success, buena: Colors.info, regular: Colors.warning, mala: Colors.danger };

export default function CosechasScreen({ navigation }) {
  const { usuario } = useAuth();
  const [cosechas, setCosechas] = useState([]);

  useFocusEffect(useCallback(() => {
    if (!usuario) return;
    dbQuery('SELECT * FROM cosechas WHERE usuario_id=? ORDER BY fecha_cosecha DESC', [usuario.id])
      .then(setCosechas);
  }, [usuario]));

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('CosechaForm', { cosecha: item })} activeOpacity={0.8}>
      <View style={[styles.cardAccent, { backgroundColor: CALIDAD_COLORS[item.calidad] || Colors.cosechas }]} />
      <View style={styles.cardBody}>
        <Text style={styles.producto} numberOfLines={1}>{item.producto}</Text>
        <Text style={styles.meta}>{formatNumber(item.cantidad)} {item.unidad} · {formatDate(item.fecha_cosecha)}</Text>
        {item.comprador && <Text style={styles.sub}>{item.destino} → {item.comprador}</Text>}
        {item.valor_estimado && <Text style={styles.valor}>{formatCurrency(item.valor_estimado)}</Text>}
      </View>
      <View style={styles.right}>
        <View style={[styles.calidad, { backgroundColor: (CALIDAD_COLORS[item.calidad] || Colors.info) + '20' }]}>
          <Text style={[styles.calidadText, { color: CALIDAD_COLORS[item.calidad] || Colors.info }]}>{item.calidad}</Text>
        </View>
        {item.foto && <Ionicons name="image" size={14} color={Colors.textMuted} />}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList data={cosechas} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState icon="leaf-outline" title="Sin cosechas" subtitle="Registra tu primera cosecha."
            action={() => navigation.navigate('CosechaForm')} actionLabel="Nueva cosecha" />
        }
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('CosechaForm')}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { padding: Spacing.base, paddingBottom: 100 },
  card: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, overflow: 'hidden', ...Shadows.small },
  cardAccent: { width: 4 },
  cardBody: { flex: 1, padding: Spacing.md },
  producto: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 3 },
  sub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  valor: { fontSize: 15, fontWeight: '800', color: Colors.cosechas, marginTop: 4 },
  right: { padding: Spacing.md, alignItems: 'flex-end', gap: 6 },
  calidad: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  calidadText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.cosechas, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
