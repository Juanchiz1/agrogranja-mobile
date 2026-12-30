// src/screens/cosechas/CosechasScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { FinanzasTabs } from '../../components/common/FinanzasTabs';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate, formatNumber, destinoCosechaLabel } from '../../utils/helpers';

const CAL_COLORS = { excelente: Colors.success, buena: Colors.info, regular: Colors.warning, mala: Colors.danger };

export default function CosechasScreen({ navigation }) {
  const { usuario } = useAuth();
  const [cosechas, setCosechas] = useState([]);
  const route = useRoute();
  // Detectar si estamos dentro de MasStack
  const formScreen = route.name === 'CosechasMas' ? 'CosechaFormMas' : 'CosechaForm';

  useFocusEffect(useCallback(() => {
    if (!usuario) return;
    dbQuery('SELECT * FROM cosechas WHERE usuario_id=? ORDER BY fecha_cosecha DESC', [usuario.id])
      .then(setCosechas).catch(() => setCosechas([]));
  }, [usuario]));

  const renderItem = ({ item }) => {
    const cc = CAL_COLORS[item.calidad] || Colors.info;
    return (
      <TouchableOpacity style={styles.card}
        onPress={() => navigation.navigate(formScreen, { cosecha: item })} activeOpacity={0.8}>
        {item.foto ? (
          <Image source={{ uri: item.foto }} style={styles.foto} />
        ) : (
          <View style={[styles.accent, { backgroundColor: cc }]} />
        )}
        <View style={styles.body}>
          <Text style={styles.producto} numberOfLines={1}>{item.producto}</Text>
          <Text style={styles.meta}>{formatNumber(item.cantidad)} {item.unidad} · {formatDate(item.fecha_cosecha)}</Text>
          {(item.destino || item.comprador) ? <Text style={styles.sub}>{[destinoCosechaLabel[item.destino] || item.destino, item.comprador].filter(Boolean).join(' · ')}</Text> : null}
          {item.valor_estimado ? <Text style={styles.valor}>{formatCurrency(item.valor_estimado)}</Text> : null}
        </View>
        <View style={styles.right}>
          <View style={[styles.calBadge, { backgroundColor: cc + '20' }]}>
            <Text style={[styles.calTxt, { color: cc }]}>{item.calidad}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FinanzasTabs />
      <FlatList data={cosechas} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState icon="leaf-outline" title="Sin cosechas"
          subtitle="Registra tu primera cosecha."
          action={() => navigation.navigate(formScreen)} actionLabel="Nueva cosecha" />}
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate(formScreen)}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { padding: Spacing.base, paddingBottom: 100 },
  card: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, overflow: 'hidden', ...Shadows.small },
  foto: { width: 72, height: 80, backgroundColor: Colors.borderLight },
  accent: { width: 5 },
  body: { flex: 1, padding: Spacing.md },
  producto: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: 13, color: Colors.textMuted, marginTop: 3 },
  sub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  valor: { fontSize: 15, fontWeight: '800', color: Colors.cosechas, marginTop: 4 },
  right: { padding: Spacing.md, alignItems: 'flex-end', justifyContent: 'center' },
  calBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  calTxt: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
