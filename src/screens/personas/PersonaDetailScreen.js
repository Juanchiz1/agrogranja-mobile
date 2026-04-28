// src/screens/personas/PersonaDetailScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Linking, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, dbQuery, dbRun, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, Button, Input, SelectField } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate, tipoPersonaLabel, nowISO, todayISO } from '../../utils/helpers';

export default function PersonaDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [persona, setPersona] = useState(null);
  const [labores, setLabores] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [totalPagado, setTotalPagado] = useState(0);
  const [showPago, setShowPago] = useState(false);
  const [pagoForm, setPagoForm] = useState({ tipo_pago: 'jornal', valor: '', dias: '', concepto: '', fecha: todayISO() });

  useFocusEffect(useCallback(() => { loadData(); }, [id]));

  const loadData = async () => {
    const p = await dbGet('SELECT * FROM personas WHERE id=?', [id]);
    setPersona(p);
    const l = await dbQuery('SELECT * FROM persona_labores WHERE persona_id=? ORDER BY fecha DESC LIMIT 10', [id]);
    setLabores(l);
    const pg = await dbQuery('SELECT * FROM persona_pagos WHERE persona_id=? ORDER BY fecha DESC LIMIT 10', [id]);
    setPagos(pg);
    const tot = await dbGet('SELECT SUM(valor) as t FROM persona_pagos WHERE persona_id=?', [id]);
    setTotalPagado(tot?.t || 0);
  };

  const handleDelete = () => {
    Alert.alert('Eliminar persona', '¿Confirmar eliminación?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await dbRun('DELETE FROM personas WHERE id=?', [id]); navigation.goBack(); } },
    ]);
  };

  const guardarPago = async () => {
    if (!pagoForm.valor) return;
    await insertRecord('persona_pagos', {
      persona_id: id, usuario_id: usuario.id,
      tipo_pago: pagoForm.tipo_pago, valor: parseFloat(pagoForm.valor),
      dias: pagoForm.dias ? parseFloat(pagoForm.dias) : null,
      concepto: pagoForm.concepto || null, fecha: pagoForm.fecha,
      pendiente_sync: 1, creado_en: nowISO(),
    });
    // Crear gasto automático
    await insertRecord('gastos', {
      usuario_id: usuario.id, persona_id: id,
      categoria: 'Mano de obra',
      descripcion: `Pago a ${persona.nombre} — ${pagoForm.concepto || pagoForm.tipo_pago}`,
      valor: parseFloat(pagoForm.valor), fecha: pagoForm.fecha,
      notas: 'Generado automáticamente desde Personas', pendiente_sync: 1, creado_en: nowISO(),
    });
    setPagoForm({ tipo_pago: 'jornal', valor: '', dias: '', concepto: '', fecha: todayISO() });
    setShowPago(false);
    loadData();
  };

  const llamar = () => {
    if (persona?.telefono) Linking.openURL(`tel:${persona.telefono}`);
  };

  if (!persona) return null;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { backgroundColor: Colors.personas }]}>
        {persona.foto ? (
          <Image source={{ uri: persona.foto }} style={styles.headerFoto} />
        ) : (
          <View style={styles.headerAvatar}>
            <Text style={styles.headerEmoji}>👤</Text>
          </View>
        )}
        <Text style={styles.headerNombre}>{persona.nombre}</Text>
        <Text style={styles.headerTipo}>{tipoPersonaLabel[persona.tipo] || persona.tipo}</Text>
        {persona.telefono && (
          <TouchableOpacity style={styles.llamarBtn} onPress={llamar}>
            <Ionicons name="call" size={16} color={Colors.personas} />
            <Text style={styles.llamarText}>{persona.telefono}</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.infoGrid}>
          {[
            persona.cargo && { l: 'Cargo', v: persona.cargo, i: 'briefcase-outline' },
            persona.email && { l: 'Email', v: persona.email, i: 'mail-outline' },
            persona.documento && { l: 'Documento', v: persona.documento, i: 'card-outline' },
            persona.direccion && { l: 'Dirección', v: persona.direccion, i: 'location-outline' },
            persona.fecha_ingreso && { l: 'Ingreso', v: formatDate(persona.fecha_ingreso), i: 'calendar-outline' },
            persona.valor_jornal && { l: 'Valor jornal', v: formatCurrency(persona.valor_jornal), i: 'cash-outline' },
          ].filter(Boolean).map((x, i) => (
            <View key={i} style={styles.infoItem}>
              <Ionicons name={x.i} size={14} color={Colors.textMuted} />
              <View><Text style={styles.infoLabel}>{x.l}</Text><Text style={styles.infoValue} numberOfLines={1}>{x.v}</Text></View>
            </View>
          ))}
        </View>

        {persona.notas ? <Card style={{ marginBottom: Spacing.md }}><Text style={styles.notas}>{persona.notas}</Text></Card> : null}

        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total pagado</Text>
          <Text style={styles.totalValue}>{formatCurrency(totalPagado)}</Text>
        </View>

        <View style={styles.actions}>
          <Button title="Editar" icon="pencil-outline" variant="outline" style={{ flex: 1 }}
            onPress={() => navigation.navigate('PersonaForm', { id })} />
          <Button title="Registrar pago" icon="cash" style={{ flex: 1 }}
            onPress={() => setShowPago(!showPago)} />
        </View>

        {showPago && (
          <Card>
            <Text style={styles.sectionTitle}>Registrar pago</Text>
            <SelectField label="Tipo" value={pagoForm.tipo_pago}
              options={[{ value: 'jornal', label: '📅 Jornal' }, { value: 'mensual', label: '📆 Mensual' }, { value: 'bono', label: '🎁 Bono' }, { value: 'anticipo', label: '💵 Anticipo' }, { value: 'otro', label: '📋 Otro' }]}
              onSelect={v => setPagoForm(f => ({ ...f, tipo_pago: v }))} />
            <Input label="Valor ($)" value={pagoForm.valor} onChangeText={v => setPagoForm(f => ({ ...f, valor: v }))} keyboardType="decimal-pad" />
            <Input label="Días trabajados" value={pagoForm.dias} onChangeText={v => setPagoForm(f => ({ ...f, dias: v }))} keyboardType="decimal-pad" />
            <Input label="Concepto" value={pagoForm.concepto} onChangeText={v => setPagoForm(f => ({ ...f, concepto: v }))} placeholder="Ej: trabajó el lote 1" />
            <Input label="Fecha" value={pagoForm.fecha} onChangeText={v => setPagoForm(f => ({ ...f, fecha: v }))} placeholder="AAAA-MM-DD" />
            <Button title="Guardar pago" onPress={guardarPago} size="sm" icon="checkmark-circle" />
          </Card>
        )}

        {pagos.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Pagos recientes</Text>
            {pagos.map(p => (
              <View key={p.id} style={styles.pagoItem}>
                <View style={styles.pagoIcon}><Ionicons name="cash-outline" size={16} color={Colors.success} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pagoConcepto}>{p.concepto || p.tipo_pago}</Text>
                  {p.dias && <Text style={styles.pagoDias}>{p.dias} día{p.dias !== 1 ? 's' : ''}</Text>}
                  <Text style={styles.pagoFecha}>{formatDate(p.fecha)}</Text>
                </View>
                <Text style={styles.pagoValor}>{formatCurrency(p.valor)}</Text>
              </View>
            ))}
          </>
        )}

        {labores.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: Spacing.lg }]}>Labores registradas</Text>
            {labores.map(l => (
              <View key={l.id} style={styles.laborItem}>
                <Text style={styles.laborDesc}>{l.descripcion}</Text>
                {l.horas && <Text style={styles.laborMeta}>{l.horas}h — {formatDate(l.fecha)}</Text>}
              </View>
            ))}
          </>
        )}

        <Button title="Eliminar persona" variant="danger" icon="trash-outline" onPress={handleDelete} style={{ marginTop: Spacing.xl }} />
        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerFoto: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)', marginBottom: 8 },
  header: { paddingTop: 40, paddingBottom: 28, alignItems: 'center', gap: 6 },
  headerAvatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  headerEmoji: { fontSize: 36 },
  headerNombre: { fontSize: 22, fontWeight: '800', color: Colors.white },
  headerTipo: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  llamarBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.white, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, marginTop: 4 },
  llamarText: { fontSize: 14, color: Colors.personas, fontWeight: '700' },
  content: { padding: Spacing.base },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.md },
  infoItem: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', width: '47%', backgroundColor: Colors.surface, borderRadius: BorderRadius.md, padding: Spacing.md, ...Shadows.small },
  infoLabel: { fontSize: 11, color: Colors.textMuted },
  infoValue: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  notas: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  totalCard: { backgroundColor: Colors.personas, borderRadius: BorderRadius.lg, padding: Spacing.lg, alignItems: 'center', marginBottom: Spacing.md },
  totalLabel: { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  totalValue: { fontSize: 28, fontWeight: '800', color: Colors.white, marginTop: 4 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.md, marginTop: Spacing.sm },
  pagoItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pagoIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.success + '15', alignItems: 'center', justifyContent: 'center' },
  pagoConcepto: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary, textTransform: 'capitalize' },
  pagoDias: { fontSize: 12, color: Colors.textMuted },
  pagoFecha: { fontSize: 12, color: Colors.textMuted },
  pagoValor: { fontSize: 15, fontWeight: '800', color: Colors.success },
  laborItem: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  laborDesc: { fontSize: 14, color: Colors.textPrimary, fontWeight: '500' },
  laborMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
});
