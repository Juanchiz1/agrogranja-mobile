// src/screens/tareas/TareasScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbRun } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { EmptyState } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, prioridadColor, tipoTareaLabel, nowISO, todayISO } from '../../utils/helpers';

export default function TareasScreen({ navigation }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const [tareas, setTareas] = useState([]);
  const [filtro, setFiltro] = useState('pendiente');

  const loadTareas = async () => {
    if (!usuario) return;
    let q = 'SELECT * FROM tareas WHERE usuario_id=?';
    const p = [usuario.id];
    if (filtro === 'pendiente') { q += ' AND completada=0'; }
    else if (filtro === 'completada') { q += ' AND completada=1'; }
    q += ' ORDER BY fecha ASC, prioridad DESC';
    setTareas(await dbQuery(q, p));
  };

  useFocusEffect(useCallback(() => { loadTareas(); }, [usuario, filtro]));

  const toggleCompletar = async (tarea) => {
    const nuevaCompletada = tarea.completada === 0 ? 1 : 0;
    await dbRun(
      'UPDATE tareas SET completada=?, fecha_completada=?, pendiente_sync=1, actualizado_en=? WHERE id=?',
      [nuevaCompletada, nuevaCompletada === 1 ? nowISO() : null, nowISO(), tarea.id]
    );
    await updatePendingCount();
    loadTareas();
  };

  const handleDelete = (id) => {
    Alert.alert('Eliminar tarea', '¿Confirmar eliminación?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await dbRun('DELETE FROM tareas WHERE id=?', [id]); loadTareas(); } },
    ]);
  };

  const hoy = todayISO();

  const renderItem = ({ item }) => {
    const pColor = prioridadColor[item.prioridad] || Colors.primary;
    const vencida = !item.completada && item.fecha < hoy;
    const esHoy = item.fecha === hoy;
    return (
      <View style={[styles.card, item.completada && styles.cardDone, vencida && styles.cardVencida]}>
        <TouchableOpacity style={styles.checkbox} onPress={() => toggleCompletar(item)}>
          <View style={[styles.check, item.completada && styles.checkDone]}>
            {item.completada && <Ionicons name="checkmark" size={14} color={Colors.white} />}
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cardBody} onPress={() => navigation.navigate('TareaForm', { tarea: item })} activeOpacity={0.7}>
          <View style={styles.cardHeader}>
            <Text style={[styles.titulo, item.completada && styles.tituloDone]} numberOfLines={1}>{item.titulo}</Text>
            <View style={[styles.prioBadge, { backgroundColor: pColor + '20' }]}>
              <Text style={[styles.prioText, { color: pColor }]}>{item.prioridad}</Text>
            </View>
          </View>
          <View style={styles.meta}>
            <Text style={styles.tipo}>{tipoTareaLabel[item.tipo] || item.tipo}</Text>
            <View style={styles.fechaWrap}>
              {esHoy && <View style={styles.hoyBadge}><Text style={styles.hoyText}>Hoy</Text></View>}
              {vencida && <View style={styles.vencidaBadge}><Text style={styles.vencidaText}>Vencida</Text></View>}
              <Text style={[styles.fecha, vencida && { color: Colors.danger }]}>
                {formatDate(item.fecha)}{item.hora ? ` · ${item.hora.slice(0, 5)}` : ''}
              </Text>
            </View>
          </View>
          {item.responsable && <Text style={styles.responsable}>👤 {item.responsable}</Text>}
          {item.notas && <Text style={styles.notas} numberOfLines={1}>{item.notas}</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={16} color={Colors.danger} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {[['pendiente', 'Pendientes'], ['completada', 'Completadas'], ['todas', 'Todas']].map(([k, l]) => (
          <TouchableOpacity key={k} style={[styles.tab, filtro === k && styles.tabActive]} onPress={() => setFiltro(k)}>
            <Text style={[styles.tabText, filtro === k && styles.tabTextActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList data={tareas} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState icon="calendar-outline" title="Sin tareas" subtitle="Agrega tareas y recordatorios."
          action={() => navigation.navigate('TareaForm')} actionLabel="Nueva tarea" />}
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('TareaForm')}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  tabs: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.tareas },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.tareas },
  list: { padding: Spacing.base, paddingBottom: 100 },
  card: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, ...Shadows.small, overflow: 'hidden' },
  cardDone: { opacity: 0.6 },
  cardVencida: { borderLeftWidth: 3, borderLeftColor: Colors.danger },
  checkbox: { padding: Spacing.md, paddingRight: 8 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  cardBody: { flex: 1, paddingVertical: Spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  titulo: { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  tituloDone: { textDecorationLine: 'line-through', color: Colors.textMuted },
  prioBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  prioText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  tipo: { fontSize: 12, color: Colors.textMuted },
  fechaWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hoyBadge: { backgroundColor: Colors.tareas + '20', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 999 },
  hoyText: { fontSize: 10, color: Colors.tareas, fontWeight: '700' },
  vencidaBadge: { backgroundColor: Colors.danger + '20', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 999 },
  vencidaText: { fontSize: 10, color: Colors.danger, fontWeight: '700' },
  fecha: { fontSize: 12, color: Colors.textMuted },
  responsable: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  notas: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  deleteBtn: { padding: Spacing.md },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.tareas, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
