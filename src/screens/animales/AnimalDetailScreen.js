// src/screens/animales/AnimalDetailScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, dbQuery, dbRun, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, Button, Input, SelectField } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, estadoAnimalLabel, especieAnimalEmoji, formatCurrency, formatNumber, todayISO, nowISO } from '../../utils/helpers';

const ESTADO_COLORS = { activo: Colors.success, vendido: Colors.info, muerte: Colors.danger };

export default function AnimalDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [animal, setAnimal] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [pesos, setPesos] = useState([]);
  const [showAddPeso, setShowAddPeso] = useState(false);
  const [nuevoPeso, setNuevoPeso] = useState('');
  const [nuevaFechaPeso, setNuevaFechaPeso] = useState(todayISO());

  useFocusEffect(useCallback(() => { loadData(); }, [id]));

  const loadData = async () => {
    const a = await dbGet('SELECT * FROM animales WHERE id=?', [id]);
    setAnimal(a);
    const evts = await dbQuery('SELECT * FROM animal_eventos WHERE animal_id=? ORDER BY fecha DESC LIMIT 15', [id]);
    setEventos(evts);
    const ps = await dbQuery('SELECT * FROM animal_pesos WHERE animal_id=? ORDER BY fecha DESC LIMIT 10', [id]);
    setPesos(ps);
  };

  const handleDelete = () => {
    Alert.alert('Eliminar animal', '¿Confirmar eliminación?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive', onPress: async () => {
          await dbRun('DELETE FROM animales WHERE id=?', [id]);
          navigation.goBack();
        },
      },
    ]);
  };

  const guardarPeso = async () => {
    if (!nuevoPeso) return;
    await insertRecord('animal_pesos', {
      animal_id: id, usuario_id: usuario.id,
      peso: parseFloat(nuevoPeso), unidad: animal?.unidad_peso || 'kg',
      fecha: nuevaFechaPeso, pendiente_sync: 1, creado_en: nowISO(),
    });
    await dbRun('UPDATE animales SET peso_promedio=?, pendiente_sync=1 WHERE id=?', [parseFloat(nuevoPeso), id]);
    setNuevoPeso(''); setShowAddPeso(false);
    loadData();
  };

  if (!animal) return null;
  const ec = ESTADO_COLORS[animal.estado] || Colors.primary;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.banner, { backgroundColor: ec }]}>
        <Text style={styles.bannerEmoji}>{especieAnimalEmoji(animal.especie)}</Text>
        {animal.favorito === 1 && <Text style={styles.star}>⭐ Favorito</Text>}
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombre}>{animal.nombre_lote || animal.especie}</Text>
            <Text style={styles.especie}>{animal.especie} · {animal.etapa_vida}</Text>
          </View>
          <View style={[styles.estadoBadge, { backgroundColor: ec + '20' }]}>
            <Text style={[styles.estadoText, { color: ec }]}>{estadoAnimalLabel[animal.estado]}</Text>
          </View>
        </View>

        <View style={styles.infoGrid}>
          {[
            { l: 'Cantidad', v: `${animal.cantidad} cabeza${animal.cantidad !== 1 ? 's' : ''}`, i: 'layers-outline' },
            { l: 'Peso promedio', v: animal.peso_promedio ? `${formatNumber(animal.peso_promedio)} ${animal.unidad_peso}` : '—', i: 'barbell-outline' },
            { l: 'Ubicación', v: animal.ubicacion || '—', i: 'location-outline' },
            { l: 'Ingreso', v: formatDate(animal.fecha_ingreso), i: 'calendar-outline' },
            ...(animal.produccion ? [{ l: 'Producción', v: animal.produccion, i: 'egg-outline' }] : []),
            ...(animal.valor_venta ? [{ l: 'Valor venta', v: formatCurrency(animal.valor_venta), i: 'cash-outline' }] : []),
          ].map((item, i) => (
            <View key={i} style={styles.infoItem}>
              <Ionicons name={item.i} size={15} color={Colors.textMuted} />
              <View>
                <Text style={styles.infoLabel}>{item.l}</Text>
                <Text style={styles.infoValue}>{item.v}</Text>
              </View>
            </View>
          ))}
        </View>

        {animal.notas ? (
          <Card style={{ marginBottom: Spacing.md }}>
            <Text style={styles.notasLabel}>📝 Notas</Text>
            <Text style={styles.notasText}>{animal.notas}</Text>
          </Card>
        ) : null}

        {animal.atencion_especial === 1 && animal.atencion_motivo && (
          <View style={styles.alertBox}>
            <Ionicons name="alert-circle" size={18} color={Colors.warning} />
            <Text style={styles.alertText}>{animal.atencion_motivo}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <Button title="Editar" icon="pencil-outline" variant="outline" style={{ flex: 1 }}
            onPress={() => navigation.navigate('AnimalForm', { id })} />
          <Button title="Eliminar" icon="trash-outline" variant="danger" style={{ flex: 1 }} onPress={handleDelete} />
        </View>

        {/* Pesos */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Registro de pesos</Text>
          <TouchableOpacity onPress={() => setShowAddPeso(!showAddPeso)}>
            <Ionicons name="add-circle" size={26} color={Colors.secondary} />
          </TouchableOpacity>
        </View>
        {showAddPeso && (
          <Card>
            <Input label="Peso (kg)" value={nuevoPeso} onChangeText={setNuevoPeso} keyboardType="decimal-pad" placeholder="125.5" />
            <Input label="Fecha" value={nuevaFechaPeso} onChangeText={setNuevaFechaPeso} placeholder="AAAA-MM-DD" />
            <Button title="Guardar peso" onPress={guardarPeso} size="sm" />
          </Card>
        )}
        {pesos.map(p => (
          <View key={p.id} style={styles.pesoItem}>
            <Ionicons name="barbell-outline" size={16} color={Colors.animales} />
            <Text style={styles.pesoVal}>{formatNumber(p.peso)} {p.unidad}</Text>
            <Text style={styles.pesoFecha}>{formatDate(p.fecha)}</Text>
          </View>
        ))}

        {/* Historial */}
        <Text style={[styles.sectionTitle, { marginTop: Spacing.lg }]}>Historial</Text>
        {eventos.map((e, i) => (
          <View key={e.id} style={styles.evtItem}>
            <Text style={styles.evtTitulo}>{e.titulo}</Text>
            {e.descripcion ? <Text style={styles.evtDesc}>{e.descripcion}</Text> : null}
            <Text style={styles.evtFecha}>{formatDate(e.fecha)}</Text>
          </View>
        ))}
        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  banner: { height: 130, alignItems: 'center', justifyContent: 'center', gap: 6 },
  bannerEmoji: { fontSize: 54 },
  star: { fontSize: 13, color: 'rgba(255,255,255,0.9)', fontWeight: '700' },
  content: { padding: Spacing.base },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: Spacing.lg },
  nombre: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  especie: { fontSize: 14, color: Colors.textMuted, marginTop: 2, textTransform: 'capitalize' },
  estadoBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: BorderRadius.full },
  estadoText: { fontSize: 12, fontWeight: '700' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.md },
  infoItem: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', width: '47%', backgroundColor: Colors.surface, borderRadius: BorderRadius.md, padding: Spacing.md, ...Shadows.small },
  infoLabel: { fontSize: 11, color: Colors.textMuted },
  infoValue: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  notasLabel: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginBottom: 4 },
  notasText: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  alertBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.warning + '15', borderRadius: BorderRadius.md, padding: Spacing.md, marginBottom: Spacing.md, borderLeftWidth: 3, borderLeftColor: Colors.warning },
  alertText: { fontSize: 13, color: Colors.warning, fontWeight: '600', flex: 1 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.xl },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  pesoItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pesoVal: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  pesoFecha: { fontSize: 12, color: Colors.textMuted },
  evtItem: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  evtTitulo: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  evtDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  evtFecha: { fontSize: 12, color: Colors.textMuted, marginTop: 3 },
});
