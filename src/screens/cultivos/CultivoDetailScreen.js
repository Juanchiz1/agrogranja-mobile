// src/screens/cultivos/CultivoDetailScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, dbQuery, dbRun } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge, Button } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, formatDatetime, estadoCultivoLabel, unidadCultivoLabel, formatNumber } from '../../utils/helpers';

const ESTADO_COLORS = { activo: Colors.success, cosechado: Colors.warning, vendido: Colors.info };
const TIPO_EVENTO_EMOJI = {
  nota: '📝', aplicacion: '🧪', riego: '💧', poda: '✂️',
  cambio_estado: '🔄', foto: '📷', gasto: '💸', cosecha: '🌾',
  tarea_completada: '✅', otro: '📋',
};

export default function CultivoDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [cultivo, setCultivo] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [gastos, setGastos] = useState({ total: 0 });

  useFocusEffect(useCallback(() => {
    loadData();
  }, [id]));

  const loadData = async () => {
    const c = await dbGet('SELECT * FROM cultivos WHERE id=?', [id]);
    setCultivo(c);

    const evts = await dbQuery(
      'SELECT * FROM cultivo_eventos WHERE cultivo_id=? ORDER BY fecha DESC, creado_en DESC LIMIT 20',
      [id]
    );
    setEventos(evts);

    const g = await dbGet('SELECT SUM(valor) as total FROM gastos WHERE cultivo_id=? AND usuario_id=?', [id, usuario.id]);
    setGastos({ total: g?.total || 0 });
  };

  const handleDelete = () => {
    Alert.alert('Eliminar cultivo', '¿Eliminar este cultivo y todos sus registros?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive', onPress: async () => {
          await dbRun('DELETE FROM cultivos WHERE id=?', [id]);
          navigation.goBack();
        },
      },
    ]);
  };

  if (!cultivo) return null;

  const estadoColor = ESTADO_COLORS[cultivo.estado] || Colors.primary;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Foto o banner */}
      {cultivo.imagen ? (
        <Image source={{ uri: cultivo.imagen }} style={styles.foto} resizeMode="cover" />
      ) : (
        <View style={[styles.banner, { backgroundColor: estadoColor }]}>
          <Text style={styles.bannerEmoji}>🌱</Text>
        </View>
      )}

      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombre}>{cultivo.nombre}</Text>
            <Text style={styles.tipo}>{cultivo.tipo}</Text>
          </View>
          <Badge
            label={estadoCultivoLabel[cultivo.estado] || cultivo.estado}
            color={estadoColor}
          />
        </View>

        {/* Info grid */}
        <View style={styles.infoGrid}>
          {[
            { label: 'Siembra', value: formatDate(cultivo.fecha_siembra), icon: 'calendar-outline' },
            { label: 'Área', value: cultivo.area ? `${formatNumber(cultivo.area, 2)} ${unidadCultivoLabel[cultivo.unidad] || ''}` : '—', icon: 'expand-outline' },
            { label: 'Gastos', value: `$${formatNumber(gastos.total, 0)}`, icon: 'cash-outline' },
            { label: 'Registrado', value: formatDate(cultivo.creado_en), icon: 'time-outline' },
          ].map((item, i) => (
            <View key={i} style={styles.infoItem}>
              <Ionicons name={item.icon} size={16} color={Colors.textMuted} />
              <View>
                <Text style={styles.infoLabel}>{item.label}</Text>
                <Text style={styles.infoValue}>{item.value}</Text>
              </View>
            </View>
          ))}
        </View>

        {cultivo.notas ? (
          <Card style={styles.notasCard}>
            <Text style={styles.notasLabel}>📝 Notas</Text>
            <Text style={styles.notasText}>{cultivo.notas}</Text>
          </Card>
        ) : null}

        {/* Acciones */}
        <View style={styles.actions}>
          <Button
            title="Editar"
            icon="pencil-outline"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => navigation.navigate('CultivoForm', { id: cultivo.id })}
          />
          <Button
            title="Eliminar"
            icon="trash-outline"
            variant="danger"
            style={{ flex: 1 }}
            onPress={handleDelete}
          />
        </View>

        {/* Historial de eventos */}
        <Text style={styles.sectionTitle}>Historial</Text>
        {eventos.length === 0 ? (
          <View style={styles.emptyEvts}>
            <Text style={styles.emptyEvtsText}>Sin eventos registrados</Text>
          </View>
        ) : (
          <View style={styles.timeline}>
            {eventos.map((evt, i) => (
              <View key={evt.id} style={styles.timelineItem}>
                <View style={styles.timelineDot}>
                  <Text style={styles.timelineDotEmoji}>
                    {TIPO_EVENTO_EMOJI[evt.tipo] || '📋'}
                  </Text>
                </View>
                {i < eventos.length - 1 && <View style={styles.timelineLine} />}
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>{evt.titulo}</Text>
                  {evt.descripcion ? (
                    <Text style={styles.timelineDesc}>{evt.descripcion}</Text>
                  ) : null}
                  <Text style={styles.timelineDate}>{formatDate(evt.fecha)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  foto: { width: '100%', height: 220 },
  banner: {
    width: '100%', height: 140,
    alignItems: 'center', justifyContent: 'center',
  },
  bannerEmoji: { fontSize: 60 },
  content: { padding: Spacing.base },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: Spacing.lg },
  nombre: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  tipo: { fontSize: 14, color: Colors.textMuted, marginTop: 2 },
  infoGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10,
    marginBottom: Spacing.lg,
  },
  infoItem: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start',
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Shadows.small,
  },
  infoLabel: { fontSize: 11, color: Colors.textMuted },
  infoValue: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  notasCard: { marginBottom: Spacing.md },
  notasLabel: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginBottom: 6 },
  notasText: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.xl },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.md },
  emptyEvts: { padding: Spacing.lg, alignItems: 'center' },
  emptyEvtsText: { color: Colors.textMuted, fontSize: 14 },
  timeline: { gap: 0 },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 16,
  },
  timelineDotWrap: { alignItems: 'center' },
  timelineDot: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.secondary + '20',
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  timelineDotEmoji: { fontSize: 18 },
  timelineLine: {
    position: 'absolute',
    left: 17, top: 36,
    width: 2, height: '100%',
    backgroundColor: Colors.borderLight,
  },
  timelineContent: { flex: 1, paddingTop: 6 },
  timelineTitle: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  timelineDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  timelineDate: { fontSize: 12, color: Colors.textMuted, marginTop: 4 },
});
