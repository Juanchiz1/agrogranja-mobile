// src/screens/cultivos/CultivoFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { dbGet, insertRecord, updateRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Colors, Spacing } from '../../utils/theme';
import { todayISO, nowISO } from '../../utils/helpers';

const ESTADOS = [
  { value: 'activo', label: '🌱 Activo' },
  { value: 'cosechado', label: '🌾 Cosechado' },
  { value: 'vendido', label: '💰 Vendido' },
];

const UNIDADES = [
  { value: 'hectareas', label: 'Hectáreas' },
  { value: 'metros2', label: 'Metros cuadrados (m²)' },
  { value: 'fanegadas', label: 'Fanegadas' },
  { value: 'lotes', label: 'Lotes' },
];

const TIPOS = ['Maíz','Yuca','Plátano','Arroz','Cebolla','Tomate','Papa','Frijol','Café','Caña','Otro'];

export default function CultivoFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const editId = route.params?.cultivo?.id || route.params?.id;

  const [form, setForm] = useState({
    tipo: '', nombre: '', fecha_siembra: todayISO(),
    area: '', unidad: 'hectareas', estado: 'activo', notas: '', imagen: null,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editId) loadCultivo();
  }, [editId]);

  const loadCultivo = async () => {
    const c = await dbGet('SELECT * FROM cultivos WHERE id=?', [editId]);
    if (c) setForm({
      tipo: c.tipo || '', nombre: c.nombre || '',
      fecha_siembra: c.fecha_siembra || todayISO(),
      area: c.area ? String(c.area) : '',
      unidad: c.unidad || 'hectareas',
      estado: c.estado || 'activo',
      notas: c.notas || '',
      imagen: c.imagen || null,
    });
  };

  const set = (key) => (val) => setForm(f => ({ ...f, [key]: val }));

  const validate = () => {
    if (!form.tipo.trim()) return 'El tipo de cultivo es requerido.';
    if (!form.nombre.trim()) return 'El nombre es requerido.';
    if (!form.fecha_siembra) return 'La fecha de siembra es requerida.';
    return null;
  };

  const handleSave = async () => {
    const err = validate();
    if (err) { Alert.alert('Validación', err); return; }
    setSaving(true);
    try {
      const data = {
        tipo: form.tipo.trim(),
        nombre: form.nombre.trim(),
        fecha_siembra: form.fecha_siembra,
        area: form.area ? parseFloat(form.area) : null,
        unidad: form.unidad,
        estado: form.estado,
        notas: form.notas.trim() || null,
        imagen: form.imagen,
        pendiente_sync: 1,
        actualizado_en: nowISO(),
      };

      if (editId) {
        await updateRecord('cultivos', editId, data);
      } else {
        await insertRecord('cultivos', { ...data, usuario_id: usuario.id, creado_en: nowISO() });
      }
      await updatePendingCount();
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', 'No se pudo guardar el cultivo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        <CameraButton
          currentPhoto={form.imagen}
          onPhotoSelected={set('imagen')}
          label="Foto del cultivo"
        />

        <SelectField
          label="Tipo de cultivo *"
          value={form.tipo}
          options={TIPOS.map(t => ({ value: t, label: t }))}
          onSelect={set('tipo')}
        />

        <Input label="Nombre / Lote *" value={form.nombre} onChangeText={set('nombre')}
          placeholder="Ej: Maíz Amarillo Lote 1" />

        <Input label="Fecha de siembra *" value={form.fecha_siembra} onChangeText={set('fecha_siembra')}
          placeholder="AAAA-MM-DD" keyboardType="numeric" />

        <View style={styles.row}>
          <Input label="Área" value={form.area} onChangeText={set('area')}
            placeholder="2.5" keyboardType="decimal-pad" style={{ flex: 1 }} />
          <SelectField label="Unidad" value={form.unidad} options={UNIDADES} onSelect={set('unidad')} style={{ flex: 1, marginLeft: 8 }} />
        </View>

        <SelectField label="Estado" value={form.estado} options={ESTADOS} onSelect={set('estado')} />

        <Input label="Notas" value={form.notas} onChangeText={set('notas')}
          placeholder="Observaciones del cultivo..." multiline numberOfLines={3} />

        <Button title={saving ? 'Guardando...' : 'Guardar cultivo'} onPress={handleSave}
          loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.base },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
});
