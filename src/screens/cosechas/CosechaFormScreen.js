// src/screens/cosechas/CosechaFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { dbQuery, insertRecord, updateRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Colors, Spacing } from '../../utils/theme';
import { todayISO, nowISO } from '../../utils/helpers';

const CALIDADES = ['excelente','buena','regular','mala'].map(c => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }));
const DESTINOS = [
  { value: 'venta', label: '💰 Venta' }, { value: 'plaza_mercado', label: '🏪 Plaza de mercado' },
  { value: 'autoconsumo', label: '🏠 Autoconsumo' }, { value: 'almacenamiento', label: '📦 Almacenamiento' },
  { value: 'exportacion', label: '✈️ Exportación' }, { value: 'otro', label: '📋 Otro' },
];

export default function CosechaFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const cosecha = route.params?.cosecha;
  const [form, setForm] = useState({
    producto: '', cantidad: '', unidad: 'kg', precio_unitario: '',
    fecha_cosecha: todayISO(), calidad: 'buena', destino: 'venta',
    comprador: '', observaciones: '', foto: null, cultivo_id: null,
    merma_porcentaje: '', almacen_ubicacion: '', almacen_hasta: '',
  });
  const [cultivos, setCultivos] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    loadCultivos();
    if (cosecha) setForm({
      producto: cosecha.producto || '', cantidad: String(cosecha.cantidad || ''),
      unidad: cosecha.unidad || 'kg', precio_unitario: cosecha.precio_unitario ? String(cosecha.precio_unitario) : '',
      fecha_cosecha: cosecha.fecha_cosecha || todayISO(), calidad: cosecha.calidad || 'buena',
      destino: cosecha.destino || 'venta', comprador: cosecha.comprador || '',
      observaciones: cosecha.observaciones || '', foto: cosecha.foto || null,
      cultivo_id: cosecha.cultivo_id || null, merma_porcentaje: cosecha.merma_porcentaje ? String(cosecha.merma_porcentaje) : '',
      almacen_ubicacion: cosecha.almacen_ubicacion || '', almacen_hasta: cosecha.almacen_hasta || '',
    });
  }, []);

  const loadCultivos = async () => {
    const c = await dbQuery('SELECT id, nombre FROM cultivos WHERE usuario_id=?', [usuario.id]);
    setCultivos([{ value: null, label: 'Ninguno (cosecha libre)' }, ...c.map(x => ({ value: x.id, label: x.nombre }))]);
  };

  const handleSave = async () => {
    if (!form.producto.trim()) { Alert.alert('Requerido', 'El producto es requerido.'); return; }
    if (!form.cantidad) { Alert.alert('Requerido', 'La cantidad es requerida.'); return; }
    setSaving(true);
    try {
      const cant = parseFloat(form.cantidad);
      const precio = form.precio_unitario ? parseFloat(form.precio_unitario) : null;
      const data = {
        producto: form.producto.trim(), cantidad: cant, unidad: form.unidad,
        precio_unitario: precio, valor_estimado: precio ? cant * precio : null,
        fecha_cosecha: form.fecha_cosecha, calidad: form.calidad, destino: form.destino,
        comprador: form.comprador.trim() || null, observaciones: form.observaciones.trim() || null,
        foto: form.foto, cultivo_id: form.cultivo_id,
        merma_porcentaje: form.merma_porcentaje ? parseFloat(form.merma_porcentaje) : null,
        almacen_ubicacion: form.almacen_ubicacion.trim() || null,
        almacen_hasta: form.almacen_hasta || null, pendiente_sync: 1,
      };
      if (cosecha?.id) await updateRecord('cosechas', cosecha.id, { ...data, actualizado_en: nowISO() });
      else await insertRecord('cosechas', { ...data, usuario_id: usuario.id, creado_en: nowISO(), actualizado_en: nowISO() });
      await updatePendingCount();
      navigation.goBack();
    } catch { Alert.alert('Error', 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: Spacing.base }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto de cosecha" />
        <Input label="Producto *" value={form.producto} onChangeText={set('producto')} placeholder="Ej: Plátano Dominico" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Input label="Cantidad *" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" style={{ flex: 1 }} />
          <Input label="Unidad" value={form.unidad} onChangeText={set('unidad')} placeholder="kg" style={{ flex: 1 }} />
        </View>
        <Input label="Precio unitario ($)" value={form.precio_unitario} onChangeText={set('precio_unitario')} keyboardType="decimal-pad" placeholder="1200" />
        <Input label="Fecha de cosecha *" value={form.fecha_cosecha} onChangeText={set('fecha_cosecha')} placeholder="AAAA-MM-DD" />
        <SelectField label="Calidad" value={form.calidad} options={CALIDADES} onSelect={set('calidad')} />
        <SelectField label="Destino" value={form.destino} options={DESTINOS} onSelect={set('destino')} />
        {(form.destino === 'venta' || form.destino === 'plaza_mercado') && (
          <Input label="Comprador" value={form.comprador} onChangeText={set('comprador')} placeholder="Nombre del comprador" />
        )}
        <SelectField label="Cultivo asociado" value={form.cultivo_id} options={cultivos} onSelect={set('cultivo_id')} />
        <Input label="% Merma/pérdida" value={form.merma_porcentaje} onChangeText={set('merma_porcentaje')} keyboardType="decimal-pad" placeholder="5" />
        <Input label="Ubicación de almacén" value={form.almacen_ubicacion} onChangeText={set('almacen_ubicacion')} placeholder="Bodega, silo..." />
        <Input label="Almacenado hasta" value={form.almacen_hasta} onChangeText={set('almacen_hasta')} placeholder="AAAA-MM-DD" />
        <Input label="Observaciones" value={form.observaciones} onChangeText={set('observaciones')} multiline numberOfLines={3} />
        <Button title={saving ? 'Guardando...' : 'Guardar cosecha'} onPress={handleSave} loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
