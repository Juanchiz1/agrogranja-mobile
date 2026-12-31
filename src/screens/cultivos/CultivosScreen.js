// src/screens/cultivos/CultivosScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Image, TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, eliminarConHistorial } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { IconoCaja, iconoCultivo } from '../../components/common/Icono';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, formatNumber, unidadCultivoLabel } from '../../utils/helpers';

const ESTADOS = ['todos','activo','cosechado','vendido'];
const ESTADO_LBL = { todos:'Todos', activo:'Activo', cosechado:'Cosechado', vendido:'Vendido' };
const ESTADO_COLOR = { activo:Colors.success, cosechado:Colors.warning, vendido:Colors.info };

export default function CultivosScreen({ navigation }) {
  const { usuario } = useAuth();
  const isMounted = useRef(true);
  const [cultivos, setCultivos] = useState([]);
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    isMounted.current = true;
    load();
    const unsub = navigation.addListener('focus', load);
    return () => { isMounted.current = false; unsub && unsub(); };
  }, [filtro, busqueda]);

  const load = async () => {
    if (!usuario) return;
    try {
      let q = 'SELECT * FROM cultivos WHERE usuario_id=?';
      const p = [usuario.id];
      if (filtro !== 'todos') { q += ' AND estado=?'; p.push(filtro); }
      if (busqueda.trim()) {
        q += ' AND (nombre LIKE ? OR tipo LIKE ?)';
        p.push(`%${busqueda}%`, `%${busqueda}%`);
      }
      q += ' ORDER BY creado_en DESC';
      const data = await dbQuery(q, p);
      if (isMounted.current) setCultivos(data || []);
    } catch (e) {
      if (isMounted.current) setCultivos([]);
    }
  };

  const eliminar = (id, nombre) => Alert.alert('Eliminar cultivo', `¿Eliminar "${nombre}"?`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => {
      await eliminarConHistorial('cultivos', id);
      load();
    }},
  ]);

  const renderItem = ({ item }) => {
    const ec = ESTADO_COLOR[item.estado] || Colors.primary;
    return (
      <TouchableOpacity style={styles.card}
        onPress={() => navigation.navigate('CultivoDetail', { id: item.id })}
        onLongPress={() => eliminar(item.id, item.nombre)}
        activeOpacity={0.8}>
        {item.imagen
          ? <Image source={{ uri: item.imagen }} style={styles.cardImg} />
          : <IconoCaja name={iconoCultivo(item.tipo)} size={48} style={{ alignSelf: 'center', marginLeft: Spacing.md }} />
        }
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.nombre} numberOfLines={1}>{item.nombre}</Text>
            <View style={[styles.badge, { backgroundColor: ec + '20' }]}>
              <Text style={[styles.badgeTxt, { color: ec }]}>{ESTADO_LBL[item.estado] || item.estado}</Text>
            </View>
          </View>
          <Text style={styles.tipo}>{item.tipo}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={12} color={Colors.textMuted} />
            <Text style={styles.meta}>Siembra: {formatDate(item.fecha_siembra)}</Text>
            {item.area ? <>
              <Ionicons name="expand-outline" size={12} color={Colors.textMuted} />
              <Text style={styles.meta}>{formatNumber(item.area, 1)} {unidadCultivoLabel[item.unidad] || item.unidad}</Text>
            </> : null}
          </View>
          {item.notas ? <Text style={styles.notas} numberOfLines={1}>{item.notas}</Text> : null}
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.editBtn}
            onPress={() => navigation.navigate('CultivoForm', { id: item.id })}>
            <Ionicons name="pencil-outline" size={16} color={Colors.secondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.delBtn} onPress={() => eliminar(item.id, item.nombre)}>
            <Ionicons name="trash-outline" size={16} color={Colors.danger} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Búsqueda */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={17} color={Colors.textMuted} />
        <TextInput style={styles.searchInput}
          placeholder="Buscar cultivo..." placeholderTextColor={Colors.textMuted}
          value={busqueda} onChangeText={setBusqueda} />
        {busqueda ? (
          <TouchableOpacity onPress={() => setBusqueda('')}>
            <Ionicons name="close-circle" size={17} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
      {/* Filtros */}
      <View style={styles.filtros}>
        {ESTADOS.map(e => (
          <TouchableOpacity key={e} style={[styles.chip, filtro === e && styles.chipActive]}
            onPress={() => setFiltro(e)}>
            <Text style={[styles.chipTxt, filtro === e && styles.chipTxtActive]}>{ESTADO_LBL[e]}</Text>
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
          <View style={styles.empty}>
            <Ionicons name="leaf-outline" size={52} color={Colors.secondary} />
            <Text style={styles.emptyTit}>Sin cultivos</Text>
            <Text style={styles.emptySub}>Toca + para registrar tu primer cultivo</Text>
          </View>
        }
      />
      <TouchableOpacity style={styles.fab}
        onPress={() => navigation.navigate('CultivoForm', {})}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    margin: Spacing.base, marginBottom: 0,
    backgroundColor: Colors.surface, borderRadius: BorderRadius.md,
    paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1, borderColor: Colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: Spacing.base, paddingTop: Spacing.md },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  chipTxtActive: { color: Colors.white },
  list: { paddingHorizontal: Spacing.base, paddingBottom: 100 },
  card: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg, marginBottom: Spacing.md,
    ...Shadows.small, overflow: 'hidden',
  },
  cardImg: { width: 76, backgroundColor: Colors.borderLight },
  cardAccent: { width: 5 },
  body: { flex: 1, padding: Spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  nombre: { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  badgeTxt: { fontSize: 11, fontWeight: '700' },
  tipo: { fontSize: 13, color: Colors.textMuted, marginBottom: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  meta: { fontSize: 12, color: Colors.textMuted, marginRight: 8 },
  notas: { fontSize: 12, color: Colors.textMuted, marginTop: 4 },
  actions: { justifyContent: 'center', paddingRight: Spacing.sm, gap: 4 },
  editBtn: { padding: 8 },
  delBtn: { padding: 8 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyTit: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  emptySub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
  fab: {
    position: 'absolute', right: Spacing.base, bottom: Spacing.xl,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center',
    ...Shadows.large,
  },
});
