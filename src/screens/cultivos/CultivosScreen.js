// src/screens/cultivos/CultivosScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity, Image,
  TextInput, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbRun } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { EmptyState, Badge } from '../../components/common';
import { SyncBar } from '../../components/sync/SyncBar';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, estadoCultivoLabel, unidadCultivoLabel, formatNumber } from '../../utils/helpers';

const ESTADOS = ['todos', 'activo', 'cosechado', 'vendido'];
const ESTADO_COLORS = { activo: Colors.success, cosechado: Colors.warning, vendido: Colors.info };

export default function CultivosScreen({ navigation }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const [cultivos, setCultivos] = useState([]);
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  const loadCultivos = async () => {
    if (!usuario) return;
    let query = 'SELECT * FROM cultivos WHERE usuario_id=?';
    const params = [usuario.id];
    if (filtro !== 'todos') { query += ' AND estado=?'; params.push(filtro); }
    if (busqueda.trim()) { query += ' AND (nombre LIKE ? OR tipo LIKE ?)'; params.push(`%${busqueda}%`, `%${busqueda}%`); }
    query += ' ORDER BY creado_en DESC';
    const data = await dbQuery(query, params);
    setCultivos(data);
  };

  useFocusEffect(useCallback(() => { loadCultivos(); }, [usuario, filtro, busqueda]));

  const handleDelete = (id) => {
    Alert.alert('Eliminar cultivo', '¿Estás seguro? Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive', onPress: async () => {
          await dbRun('DELETE FROM cultivos WHERE id=?', [id]);
          loadCultivos();
        },
      },
    ]);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('CultivoDetail', { id: item.id })}
      activeOpacity={0.8}
    >
      <View style={[styles.cardAccent, { backgroundColor: ESTADO_COLORS[item.estado] || Colors.primary }]} />
      <View style={styles.cardBody}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombre} numberOfLines={1}>{item.nombre}</Text>
            <Text style={styles.tipo}>{item.tipo}</Text>
          </View>
          <Badge
            label={estadoCultivoLabel[item.estado] || item.estado}
            color={ESTADO_COLORS[item.estado] || Colors.primary}
          />
        </View>
        <View style={styles.cardMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.metaText}>Siembra: {formatDate(item.fecha_siembra)}</Text>
          </View>
          {item.area && (
            <View style={styles.metaItem}>
              <Ionicons name="expand-outline" size={13} color={Colors.textMuted} />
              <Text style={styles.metaText}>{formatNumber(item.area, 2)} {unidadCultivoLabel[item.unidad] || item.unidad}</Text>
            </View>
          )}
          {item.pendiente_sync === 1 && (
            <View style={styles.metaItem}>
              <Ionicons name="cloud-upload-outline" size={13} color={Colors.pendingSync} />
              <Text style={[styles.metaText, { color: Colors.pendingSync }]}>Pendiente sync</Text>
            </View>
          )}
        </View>
      </View>
      <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
        <Ionicons name="trash-outline" size={18} color={Colors.danger} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <SyncBar />

      {/* Buscador */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar cultivo..."
          placeholderTextColor={Colors.textMuted}
          value={busqueda}
          onChangeText={setBusqueda}
        />
        {busqueda ? (
          <TouchableOpacity onPress={() => setBusqueda('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filtros */}
      <View style={styles.filtros}>
        {ESTADOS.map(e => (
          <TouchableOpacity
            key={e}
            style={[styles.filtroChip, filtro === e && styles.filtroChipActive]}
            onPress={() => setFiltro(e)}
          >
            <Text style={[styles.filtroText, filtro === e && styles.filtroTextActive]}>
              {e === 'todos' ? 'Todos' : estadoCultivoLabel[e]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={cultivos}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="leaf-outline"
            title="Sin cultivos"
            subtitle="Registra tu primer cultivo para empezar."
            action={() => navigation.navigate('CultivoForm')}
            actionLabel="Nuevo cultivo"
          />
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('CultivoForm')}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    margin: Spacing.base,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1, borderColor: Colors.border,
  },
  searchInput: { flex: 1, fontSize: 15, color: Colors.textPrimary },
  filtros: {
    flexDirection: 'row', gap: 8, paddingHorizontal: Spacing.base, marginBottom: Spacing.md,
  },
  filtroChip: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.border,
  },
  filtroChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filtroText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  filtroTextActive: { color: Colors.white },
  list: { paddingHorizontal: Spacing.base, paddingBottom: 100 },
  cardFoto: { width: 6, borderRadius: 0 },
  card: {
    flexDirection: 'row', alignItems: 'stretch',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    ...Shadows.small,
  },
  cardAccent: { width: 4 },
  cardBody: { flex: 1, padding: Spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  nombre: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  tipo: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  cardMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: Colors.textMuted },
  deleteBtn: { padding: Spacing.md, justifyContent: 'center' },
  fab: {
    position: 'absolute', right: Spacing.base, bottom: Spacing.xl,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.secondary,
    alignItems: 'center', justifyContent: 'center',
    ...Shadows.large,
  },
});
