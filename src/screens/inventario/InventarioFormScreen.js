// src/screens/inventario/InventarioFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, View, KeyboardAvoidingView, Platform } from 'react-native';
import { dbGet, insertRecord, updateRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Colors, Spacing } from '../../utils/theme';
import { todayISO, nowISO } from '../../utils/helpers';

const CATEGORIAS = ['Semillas','Fertilizantes','Plaguicidas','Herramientas','Medicamentos veterinarios','Alimento animal','Equipos','Otro'].map(c => ({ value: c, label: c }));
const USOS = [{ value: 'cultivo', label: '🌱 Cultivo' }, { value: 'animal', label: '🐾 Animal' }, { value: 'general', label: '📦 General' }];

export default function InventarioFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const editId = route.params?.id;
  const [form, setForm] = useState({
    nombre: '', categoria: 'Semillas', cantidad_actual: '', stock_minimo: '', unidad: '',
    precio_unitario: '', proveedor: '', fecha_vencimiento: '', notas: '', foto: null,
    ubicacion: '', uso_principal: 'cultivo',
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (editId) dbGet('SELECT * FROM inventario WHERE id=?', [editId]).then(item => {
      if (item) setForm({
        nombre: item.nombre || '', categoria: item.categoria || 'Semillas',
        cantidad_actual: String(item.cantidad_actual || ''),
        stock_minimo: String(item.stock_minimo || ''), unidad: item.unidad || '',
        precio_unitario: item.precio_unitario ? String(item.precio_unitario) : '',
        proveedor: item.proveedor || '', fecha_vencimiento: item.fecha_vencimiento || '',
        notas: item.notas || '', foto: item.foto || null, ubicacion: item.ubicacion || '',
        uso_principal: item.uso_principal || 'cultivo',
      });
    });
  }, [editId]);

  const handleSave = async () => {
    if (!form.nombre.trim()) { Alert.alert('Requerido', 'El nombre es requerido.'); return; }
    if (!form.unidad.trim()) { Alert.alert('Requerido', 'La unidad de medida es requerida.'); return; }
    setSaving(true);
    try {
      const data = {
        nombre: form.nombre.trim(), categoria: form.categoria,
        cantidad_actual: parseFloat(form.cantidad_actual) || 0,
        stock_minimo: parseFloat(form.stock_minimo) || 0, unidad: form.unidad.trim(),
        precio_unitario: form.precio_unitario ? parseFloat(form.precio_unitario) : null,
        proveedor: form.proveedor.trim() || null,
        fecha_vencimiento: form.fecha_vencimiento || null,
        notas: form.notas.trim() || null, foto: form.foto,
        ubicacion: form.ubicacion.trim() || null, uso_principal: form.uso_principal,
        pendiente_sync: 1, actualizado_en: nowISO(),
      };
      if (editId) await updateRecord('inventario', editId, data);
      else await insertRecord('inventario', { ...data, usuario_id: usuario.id, creado_en: nowISO() });
      await updatePendingCount();
      navigation.goBack();
    } catch { Alert.alert('Error', 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: Spacing.base }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto del producto" />
        <Input label="Nombre del producto *" value={form.nombre} onChangeText={set('nombre')} placeholder="Ej: Semilla de Maíz Híbrido" />
        <SelectField label="Categoría *" value={form.categoria} options={CATEGORIAS} onSelect={set('categoria')} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Input label="Stock actual *" value={form.cantidad_actual} onChangeText={set('cantidad_actual')} keyboardType="decimal-pad" style={{ flex: 1 }} />
          <Input label="Stock mínimo" value={form.stock_minimo} onChangeText={set('stock_minimo')} keyboardType="decimal-pad" style={{ flex: 1 }} />
          <Input label="Unidad *" value={form.unidad} onChangeText={set('unidad')} placeholder="kg" style={{ flex: 1 }} />
        </View>
        <Input label="Precio unitario ($)" value={form.precio_unitario} onChangeText={set('precio_unitario')} keyboardType="decimal-pad" placeholder="8500" />
        <Input label="Proveedor" value={form.proveedor} onChangeText={set('proveedor')} placeholder="AgroSemillas SAS" />
        <Input label="Fecha de vencimiento" value={form.fecha_vencimiento} onChangeText={set('fecha_vencimiento')} placeholder="AAAA-MM-DD" />
        <Input label="Ubicación" value={form.ubicacion} onChangeText={set('ubicacion')} placeholder="Bodega, estante A..." />
        <SelectField label="Uso principal" value={form.uso_principal} options={USOS} onSelect={set('uso_principal')} />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline numberOfLines={3} />
        <Button title={saving ? 'Guardando...' : 'Guardar producto'} onPress={handleSave} loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
