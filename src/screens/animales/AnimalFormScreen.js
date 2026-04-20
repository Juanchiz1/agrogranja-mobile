// src/screens/animales/AnimalFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { dbGet, insertRecord, updateRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Colors, Spacing } from '../../utils/theme';
import { todayISO, nowISO } from '../../utils/helpers';

const ESTADOS = [
  { value: 'activo', label: '✅ Activo' },
  { value: 'vendido', label: '💰 Vendido' },
  { value: 'muerte', label: '💀 Fallecido' },
];
const ETAPAS = [
  { value: 'cria', label: 'Cría' }, { value: 'juvenil', label: 'Juvenil' },
  { value: 'adulto', label: 'Adulto' }, { value: 'reproductor', label: 'Reproductor' },
];
const UNIDADES_PESO = [{ value: 'kg', label: 'Kilogramos (kg)' }, { value: 'lb', label: 'Libras (lb)' }];

const ESPECIES = ['Ganado bovino','Gallinas','Cerdos','Cabras','Ovejas','Conejos','Patos','Pavos','Peces','Abejas','Otro'];

export default function AnimalFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const editId = route.params?.id;

  const [form, setForm] = useState({
    especie: '', nombre_lote: '', cantidad: '1', fecha_ingreso: todayISO(),
    estado: 'activo', peso_promedio: '', unidad_peso: 'kg', ubicacion: '',
    etapa_vida: 'adulto', produccion: '', notas: '', foto: null,
    favorito: 0, atencion_especial: 0,
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => { if (editId) load(); }, [editId]);

  const load = async () => {
    const a = await dbGet('SELECT * FROM animales WHERE id=?', [editId]);
    if (a) setForm({
      especie: a.especie || '', nombre_lote: a.nombre_lote || '',
      cantidad: String(a.cantidad || 1), fecha_ingreso: a.fecha_ingreso || todayISO(),
      estado: a.estado || 'activo', peso_promedio: a.peso_promedio ? String(a.peso_promedio) : '',
      unidad_peso: a.unidad_peso || 'kg', ubicacion: a.ubicacion || '',
      etapa_vida: a.etapa_vida || 'adulto', produccion: a.produccion || '',
      notas: a.notas || '', foto: a.foto || null,
      favorito: a.favorito || 0, atencion_especial: a.atencion_especial || 0,
    });
  };

  const handleSave = async () => {
    if (!form.especie.trim()) { Alert.alert('Requerido', 'Selecciona la especie.'); return; }
    setSaving(true);
    try {
      const data = {
        especie: form.especie.trim(), nombre_lote: form.nombre_lote.trim() || null,
        cantidad: parseInt(form.cantidad) || 1, fecha_ingreso: form.fecha_ingreso || null,
        estado: form.estado, peso_promedio: form.peso_promedio ? parseFloat(form.peso_promedio) : null,
        unidad_peso: form.unidad_peso, ubicacion: form.ubicacion.trim() || null,
        etapa_vida: form.etapa_vida, produccion: form.produccion.trim() || null,
        notas: form.notas.trim() || null, foto: form.foto,
        pendiente_sync: 1, actualizado_en: nowISO(),
      };
      if (editId) await updateRecord('animales', editId, data);
      else await insertRecord('animales', { ...data, usuario_id: usuario.id, creado_en: nowISO() });
      await updatePendingCount();
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar.');
    } finally { setSaving(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto del animal" />

        <SelectField label="Especie *" value={form.especie} options={ESPECIES.map(e => ({ value: e, label: e }))} onSelect={set('especie')} />
        <Input label="Nombre / Lote" value={form.nombre_lote} onChangeText={set('nombre_lote')} placeholder="Ej: Gallinas Ponedoras Lote A" />
        <View style={styles.row}>
          <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="numeric" style={{ flex: 1 }} />
          <SelectField label="Etapa" value={form.etapa_vida} options={ETAPAS} onSelect={set('etapa_vida')} style={{ flex: 1, marginLeft: 8 }} />
        </View>
        <Input label="Fecha de ingreso" value={form.fecha_ingreso} onChangeText={set('fecha_ingreso')} placeholder="AAAA-MM-DD" />
        <View style={styles.row}>
          <Input label="Peso promedio" value={form.peso_promedio} onChangeText={set('peso_promedio')} keyboardType="decimal-pad" style={{ flex: 1 }} />
          <SelectField label="Unidad" value={form.unidad_peso} options={UNIDADES_PESO} onSelect={set('unidad_peso')} style={{ flex: 1, marginLeft: 8 }} />
        </View>
        <Input label="Ubicación" value={form.ubicacion} onChangeText={set('ubicacion')} placeholder="Corral, estanque, potrero..." />
        <Input label="Producción" value={form.produccion} onChangeText={set('produccion')} placeholder="Leche, Huevos, Carne..." />
        <SelectField label="Estado" value={form.estado} options={ESTADOS} onSelect={set('estado')} />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline numberOfLines={3} placeholder="Observaciones..." />

        <Button title={saving ? 'Guardando...' : 'Guardar animal'} onPress={handleSave} loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.base },
  row: { flexDirection: 'row' },
});
