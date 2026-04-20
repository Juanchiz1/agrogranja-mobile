// src/screens/ingresos/IngresoFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { dbQuery, insertRecord, updateRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, SelectField } from '../../components/common';
import { Colors, Spacing } from '../../utils/theme';
import { todayISO, nowISO } from '../../utils/helpers';

const TIPOS = [
  { value: 'venta', label: '💰 Venta general' },
  { value: 'cosecha_propia', label: '🌾 Venta cosecha' },
  { value: 'animal', label: '🐾 Venta animal' },
  { value: 'produccion_animal', label: '🥛 Producción animal' },
  { value: 'otro', label: '📋 Otro' },
];

export default function IngresoFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const ingreso = route.params?.ingreso;
  const [form, setForm] = useState({
    tipo: 'venta', descripcion: '', valor_total: '', cantidad: '',
    unidad: '', precio_unitario: '', fecha: todayISO(), comprador: '', notas: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (ingreso) setForm({
      tipo: ingreso.tipo || 'venta', descripcion: ingreso.descripcion || '',
      valor_total: String(ingreso.valor_total || ''), cantidad: ingreso.cantidad ? String(ingreso.cantidad) : '',
      unidad: ingreso.unidad || '', precio_unitario: ingreso.precio_unitario ? String(ingreso.precio_unitario) : '',
      fecha: ingreso.fecha || todayISO(), comprador: ingreso.comprador || '', notas: ingreso.notas || '',
    });
  }, []);

  const handleSave = async () => {
    if (!form.descripcion.trim()) { Alert.alert('Requerido', 'La descripción es requerida.'); return; }
    if (!form.valor_total || isNaN(parseFloat(form.valor_total))) { Alert.alert('Requerido', 'Ingresa un valor válido.'); return; }
    setSaving(true);
    try {
      const data = {
        tipo: form.tipo, descripcion: form.descripcion.trim(),
        valor_total: parseFloat(form.valor_total),
        cantidad: form.cantidad ? parseFloat(form.cantidad) : null,
        unidad: form.unidad || null, precio_unitario: form.precio_unitario ? parseFloat(form.precio_unitario) : null,
        fecha: form.fecha, comprador: form.comprador.trim() || null,
        notas: form.notas.trim() || null, pendiente_sync: 1,
      };
      if (ingreso?.id) await updateRecord('ingresos', ingreso.id, data);
      else await insertRecord('ingresos', { ...data, usuario_id: usuario.id, creado_en: nowISO() });
      await updatePendingCount();
      navigation.goBack();
    } catch { Alert.alert('Error', 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: Spacing.base }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <SelectField label="Tipo de ingreso *" value={form.tipo} options={TIPOS} onSelect={set('tipo')} />
        <Input label="Descripción *" value={form.descripcion} onChangeText={set('descripcion')} placeholder="Ej: Venta de plátano" />
        <Input label="Valor total ($) *" value={form.valor_total} onChangeText={set('valor_total')} keyboardType="decimal-pad" placeholder="500000" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" style={{ flex: 1 }} />
          <Input label="Unidad" value={form.unidad} onChangeText={set('unidad')} placeholder="kg" style={{ flex: 1 }} />
        </View>
        <Input label="Precio unitario" value={form.precio_unitario} onChangeText={set('precio_unitario')} keyboardType="decimal-pad" placeholder="1200" />
        <Input label="Fecha *" value={form.fecha} onChangeText={set('fecha')} placeholder="AAAA-MM-DD" />
        <Input label="Comprador" value={form.comprador} onChangeText={set('comprador')} placeholder="Nombre del comprador" />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline numberOfLines={3} />
        <Button title={saving ? 'Guardando...' : 'Guardar ingreso'} onPress={handleSave} loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
