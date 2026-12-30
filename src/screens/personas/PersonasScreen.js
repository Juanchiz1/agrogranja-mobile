// src/screens/personas/PersonasScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, TextInput, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { tipoPersonaLabel } from '../../utils/helpers';

const TIPO_COLORS = { trabajador: Colors.personas, proveedor: Colors.inventario, comprador: Colors.success, vecino: Colors.textMuted, familiar: Colors.accent, contacto: Colors.tareas, otro: Colors.textMuted };
const TIPO_EMOJI = { trabajador: '👷', proveedor: '🏪', comprador: '🤝', vecino: '🏠', familiar: '👨‍👩‍👧', contacto: '📇', otro: '👤' };

export default function PersonasScreen({ navigation }) {
  const { usuario } = useAuth();
  const [personas, setPersonas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');

  const load = useCallback(async () => {
    if (!usuario) return;
    try {
      let q = 'SELECT * FROM personas WHERE usuario_id=?';
      const p = [usuario.id];
      if (filtroTipo !== 'todos') { q += ' AND tipo=?'; p.push(filtroTipo); }
      if (busqueda.trim()) { q += ' AND (nombre LIKE ? OR telefono LIKE ?)'; p.push(`%${busqueda}%`, `%${busqueda}%`); }
      q += ' ORDER BY favorito DESC, nombre ASC';
      setPersonas(await dbQuery(q, p));
    } catch { setPersonas([]); }
  }, [usuario, filtroTipo, busqueda]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const TIPOS = ['todos','trabajador','proveedor','comprador','vecino'];

  const renderItem = ({ item }) => {
    const color = TIPO_COLORS[item.tipo] || Colors.primary;
    return (
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('PersonaDetail', { id: item.id })} activeOpacity={0.8}>
        {item.foto ? (
          <Image source={{ uri: item.foto }} style={styles.foto} />
        ) : (
          <View style={[styles.avatar, { backgroundColor: color + '20' }]}>
            <Text style={styles.avatarEmoji}>{TIPO_EMOJI[item.tipo] || '👤'}</Text>
          </View>
        )}
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.nombre} numberOfLines={1}>{item.nombre}</Text>
            {item.favorito === 1 && <Text>⭐</Text>}
          </View>
          <View style={[styles.tipoBadge, { backgroundColor: color + '15' }]}>
            <Text style={[styles.tipoTxt, { color }]}>{tipoPersonaLabel[item.tipo] || item.tipo}</Text>
          </View>
          {item.telefono ? <Text style={styles.tel}>📞 {item.telefono}</Text> : null}
          {item.cargo ? <Text style={styles.cargo}>{item.cargo}</Text> : null}
        </View>
        {!item.activo && <View style={styles.inactivo}><Text style={styles.inactivoTxt}>Inactivo</Text></View>}
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.search}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
        <TextInput style={styles.searchInput} placeholder="Buscar persona..." placeholderTextColor={Colors.textMuted}
          value={busqueda} onChangeText={setBusqueda} />
      </View>
      <View style={styles.filtros}>
        {TIPOS.map(t => (
          <TouchableOpacity key={t} style={[styles.chip, filtroTipo===t && styles.chipActive]} onPress={() => setFiltroTipo(t)}>
            <Text style={[styles.chipTxt, filtroTipo===t && styles.chipTxtActive]}>
              {t==='todos'?'Todos':tipoPersonaLabel[t]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList data={personas} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState icon="people-outline" title="Sin personas"
          subtitle="Registra trabajadores, proveedores y contactos."
          action={() => navigation.navigate('PersonaForm')} actionLabel="Nueva persona" />}
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('PersonaForm')}>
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
  chipActive: { backgroundColor: Colors.personas, borderColor: Colors.personas },
  chipTxt: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  chipTxtActive: { color: Colors.white },
  list: { paddingHorizontal: Spacing.base, paddingBottom: 100 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, padding: Spacing.md, ...Shadows.small },
  foto: { width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.borderLight },
  avatar: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 26 },
  body: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nombre: { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  tipoBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  tipoTxt: { fontSize: 11, fontWeight: '700' },
  tel: { fontSize: 12, color: Colors.textMuted },
  cargo: { fontSize: 12, color: Colors.textSecondary },
  inactivo: { backgroundColor: Colors.textMuted+'20', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, marginRight: 4 },
  inactivoTxt: { fontSize: 11, color: Colors.textMuted, fontWeight: '600' },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.personas, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
