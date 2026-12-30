// src/screens/inventario/InventarioScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatNumber, formatCurrency, unidadSingular } from '../../utils/helpers';

const CAT_EMOJI = { Semillas: '🌱', Fertilizantes: '🧪', Plaguicidas: '🌿', Herramientas: '🔧', 'Medicamentos veterinarios': '💊', 'Alimento animal': '🌾', default: '📦' };

export default function InventarioScreen({ navigation }) {
  const { usuario } = useAuth();
  const [items, setItems] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [soloStockBajo, setSoloStockBajo] = useState(false);

  useFocusEffect(useCallback(() => {
    if (!usuario) return;
    let q = 'SELECT * FROM inventario WHERE usuario_id=?';
    const p = [usuario.id];
    if (busqueda.trim()) { q += ' AND (nombre LIKE ? OR categoria LIKE ?)'; p.push(`%${busqueda}%`, `%${busqueda}%`); }
    if (soloStockBajo) q += ' AND cantidad_actual <= stock_minimo AND stock_minimo > 0';
    q += ' ORDER BY categoria, nombre';
    dbQuery(q, p).then(setItems);
  }, [usuario, busqueda, soloStockBajo]));

  const renderItem = ({ item }) => {
    const stockBajo = item.stock_minimo > 0 && item.cantidad_actual <= item.stock_minimo;
    return (
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('InventarioDetail', { id: item.id })} activeOpacity={0.8}>
        <View style={[styles.iconWrap, { backgroundColor: stockBajo ? Colors.danger + '15' : Colors.inventario + '15' }]}>
          <Text style={styles.emoji}>{CAT_EMOJI[item.categoria] || '📦'}</Text>
        </View>
        <View style={styles.body}>
          <Text style={styles.nombre} numberOfLines={1}>{item.nombre}</Text>
          <Text style={styles.cat}>{item.categoria}</Text>
          <View style={styles.stockRow}>
            <Text style={[styles.stock, stockBajo && { color: Colors.danger }]}>
              {formatNumber(item.cantidad_actual)} {item.unidad}
            </Text>
            {stockBajo && <View style={styles.alertBadge}><Text style={styles.alertBadgeText}>⚠️ Stock bajo</Text></View>}
          </View>
        </View>
        {item.precio_unitario > 0 && <Text style={styles.precio}>{formatCurrency(item.precio_unitario)}{'\n'}por {unidadSingular(item.unidad)}</Text>}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <View style={styles.search}>
          <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
          <TextInput style={styles.searchInput} placeholder="Buscar..." placeholderTextColor={Colors.textMuted}
            value={busqueda} onChangeText={setBusqueda} />
        </View>
        <TouchableOpacity style={[styles.filterBtn, soloStockBajo && styles.filterBtnActive]}
          onPress={() => setSoloStockBajo(!soloStockBajo)}>
          <Ionicons name="warning-outline" size={18} color={soloStockBajo ? Colors.white : Colors.warning} />
        </TouchableOpacity>
      </View>
      <FlatList data={items} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState icon="cube-outline" title="Sin productos" subtitle="Agrega productos a tu inventario."
            action={() => navigation.navigate('InventarioForm')} actionLabel="Nuevo producto" />
        }
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('InventarioForm')}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  toolbar: { flexDirection: 'row', gap: 8, padding: Spacing.base },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.surface, borderRadius: BorderRadius.md, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  filterBtn: { width: 44, height: 44, borderRadius: BorderRadius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  filterBtnActive: { backgroundColor: Colors.warning, borderColor: Colors.warning },
  list: { paddingHorizontal: Spacing.base, paddingBottom: 100 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, padding: Spacing.md, ...Shadows.small },
  iconWrap: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 26 },
  body: { flex: 1 },
  nombre: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  cat: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  stock: { fontSize: 14, fontWeight: '600', color: Colors.inventario },
  alertBadge: { backgroundColor: Colors.danger + '15', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  alertBadgeText: { fontSize: 11, color: Colors.danger, fontWeight: '600' },
  precio: { fontSize: 12, color: Colors.textMuted, textAlign: 'right' },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.inventario, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
