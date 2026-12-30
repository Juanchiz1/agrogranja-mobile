// src/screens/animales/AnimalesScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, TextInput, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { IconoCaja, iconoEspecie } from '../../components/common/Icono';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { estadoAnimalLabel, formatNumber, plural } from '../../utils/helpers';

const ESTADO_COLORS = { activo: Colors.success, vendido: Colors.info, muerte: Colors.danger };

export default function AnimalesScreen({ navigation }) {
  const { usuario } = useAuth();
  const [animales, setAnimales] = useState([]);
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  const load = useCallback(async () => {
    if (!usuario) return;
    try {
      let q = 'SELECT * FROM animales WHERE usuario_id=?';
      const p = [usuario.id];
      if (filtro !== 'todos') { q += ' AND estado=?'; p.push(filtro); }
      if (busqueda.trim()) { q += ' AND (especie LIKE ? OR nombre_lote LIKE ?)'; p.push(`%${busqueda}%`, `%${busqueda}%`); }
      q += ' ORDER BY favorito DESC, creado_en DESC';
      setAnimales(await dbQuery(q, p));
    } catch (e) { setAnimales([]); }
  }, [usuario, filtro, busqueda]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const renderItem = ({ item }) => {
    const ec = ESTADO_COLORS[item.estado] || Colors.primary;
    return (
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('AnimalDetail', { id: item.id })} activeOpacity={0.8}>
        {/* Foto o emoji */}
        {item.foto ? (
          <Image source={{ uri: item.foto }} style={styles.foto} />
        ) : (
          <IconoCaja name={iconoEspecie(item.especie)} size={52} />
        )}
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.nombre} numberOfLines={1}>{item.nombre_lote || item.especie}</Text>
            {item.favorito === 1 && <Ionicons name="star" size={14} color={Colors.accent} />}
            <View style={[styles.badge, { backgroundColor: ec + '20' }]}>
              <Text style={[styles.badgeTxt, { color: ec }]}>{estadoAnimalLabel[item.estado] || item.estado}</Text>
            </View>
          </View>
          <Text style={styles.especie}>{item.especie}</Text>
          <View style={styles.meta}>
            <Text style={styles.metaTxt} numberOfLines={1}>
              {[
                item.cantidad > 1 && plural(item.cantidad, 'animal', 'animales'),
                item.peso_promedio && `${formatNumber(item.peso_promedio)} ${item.unidad_peso}`,
                item.ubicacion,
              ].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      </TouchableOpacity>
    );
  };

  const ESTADOS = ['todos','activo','vendido','muerte'];

  return (
    <View style={styles.container}>
      <View style={styles.search}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
        <TextInput style={styles.searchInput} placeholder="Buscar animal..." placeholderTextColor={Colors.textMuted}
          value={busqueda} onChangeText={setBusqueda} />
        {busqueda ? <TouchableOpacity onPress={() => setBusqueda('')}><Ionicons name="close-circle" size={18} color={Colors.textMuted} /></TouchableOpacity> : null}
      </View>
      <View style={styles.filtros}>
        {ESTADOS.map(e => (
          <TouchableOpacity key={e} style={[styles.chip, filtro===e && styles.chipActive]} onPress={() => setFiltro(e)}>
            <Text style={[styles.chipTxt, filtro===e && styles.chipTxtActive]}>
              {e==='todos'?'Todos':estadoAnimalLabel[e]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList data={animales} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState icon="paw-outline" title="Sin animales"
          subtitle="Registra tu primer animal."
          action={() => navigation.navigate('AnimalForm')} actionLabel="Nuevo animal" />}
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AnimalForm')}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.md, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: 15, color: Colors.textPrimary },
  filtros: { flexDirection: 'row', gap: 8, paddingHorizontal: Spacing.base, marginBottom: Spacing.md, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: BorderRadius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  chipTxtActive: { color: Colors.white },
  list: { paddingHorizontal: Spacing.base, paddingBottom: 100 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, padding: Spacing.md, ...Shadows.small },
  foto: { width: 54, height: 54, borderRadius: 12, backgroundColor: Colors.borderLight },
  iconWrap: { width: 54, height: 54, borderRadius: 12, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  emoji: { fontSize: 28 },
  star: { position: 'absolute', top: -4, right: -4, fontSize: 12 },
  body: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  nombre: { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  badgeTxt: { fontSize: 11, fontWeight: '700' },
  especie: { fontSize: 13, color: Colors.textMuted, marginBottom: 4 },
  meta: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaTxt: { fontSize: 12, color: Colors.textMuted },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
