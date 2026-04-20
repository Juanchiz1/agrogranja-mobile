// src/screens/animales/AnimalesScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbRun } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { EmptyState, Badge } from '../../components/common';
import { SyncBar } from '../../components/sync/SyncBar';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, estadoAnimalLabel, especieAnimalEmoji, formatNumber } from '../../utils/helpers';

const ESTADOS = ['todos', 'activo', 'vendido', 'muerte'];
const ESTADO_COLORS = { activo: Colors.success, vendido: Colors.info, muerte: Colors.danger };

export default function AnimalesScreen({ navigation }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const [animales, setAnimales] = useState([]);
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  const loadAnimales = async () => {
    if (!usuario) return;
    let q = 'SELECT * FROM animales WHERE usuario_id=?';
    const p = [usuario.id];
    if (filtro !== 'todos') { q += ' AND estado=?'; p.push(filtro); }
    if (busqueda.trim()) { q += ' AND (especie LIKE ? OR nombre_lote LIKE ?)'; p.push(`%${busqueda}%`, `%${busqueda}%`); }
    q += ' ORDER BY favorito DESC, creado_en DESC';
    setAnimales(await dbQuery(q, p));
  };

  useFocusEffect(useCallback(() => { loadAnimales(); }, [usuario, filtro, busqueda]));

  const renderItem = ({ item }) => {
    const estadoColor = ESTADO_COLORS[item.estado] || Colors.primary;
    return (
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('AnimalDetail', { id: item.id })} activeOpacity={0.8}>
        <View style={[styles.cardIcon, { backgroundColor: estadoColor + '18' }]}>
          <Text style={styles.emoji}>{especieAnimalEmoji(item.especie)}</Text>
          {item.favorito === 1 && <Text style={styles.star}>⭐</Text>}
        </View>
        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={styles.nombre} numberOfLines={1}>{item.nombre_lote || item.especie}</Text>
            <Badge label={estadoAnimalLabel[item.estado] || item.estado} color={estadoColor} />
          </View>
          <Text style={styles.especie}>{item.especie}</Text>
          <View style={styles.meta}>
            {item.cantidad > 1 && <Text style={styles.metaText}>👥 {item.cantidad} cabezas</Text>}
            {item.peso_promedio && <Text style={styles.metaText}>⚖️ {formatNumber(item.peso_promedio)} {item.unidad_peso}</Text>}
            {item.ubicacion && <Text style={styles.metaText}>📍 {item.ubicacion}</Text>}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <SyncBar />
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
        <TextInput style={styles.searchInput} placeholder="Buscar animal..." placeholderTextColor={Colors.textMuted}
          value={busqueda} onChangeText={setBusqueda} />
      </View>
      <View style={styles.filtros}>
        {ESTADOS.map(e => (
          <TouchableOpacity key={e} style={[styles.chip, filtro === e && styles.chipActive]} onPress={() => setFiltro(e)}>
            <Text style={[styles.chipText, filtro === e && styles.chipTextActive]}>
              {e === 'todos' ? 'Todos' : estadoAnimalLabel[e]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList data={animales} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState icon="paw-outline" title="Sin animales" subtitle="Registra tu primer animal."
            action={() => navigation.navigate('AnimalForm')} actionLabel="Nuevo animal" />
        }
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AnimalForm')}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.md, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: 15, color: Colors.textPrimary },
  filtros: { flexDirection: 'row', gap: 8, paddingHorizontal: Spacing.base, marginBottom: Spacing.md, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: BorderRadius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: Colors.white },
  list: { paddingHorizontal: Spacing.base, paddingBottom: 100 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, padding: Spacing.md, ...Shadows.small },
  cardIcon: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  emoji: { fontSize: 28 },
  star: { position: 'absolute', top: -4, right: -4, fontSize: 13 },
  cardBody: { flex: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  nombre: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, flex: 1 },
  especie: { fontSize: 13, color: Colors.textMuted, marginBottom: 4 },
  meta: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  metaText: { fontSize: 12, color: Colors.textMuted },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.animales, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
