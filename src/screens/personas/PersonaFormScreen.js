// src/screens/personas/PersonaFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, View, KeyboardAvoidingView, Platform } from 'react-native';
import { dbGet, insertRecord, updateRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Colors, Spacing } from '../../utils/theme';
import { todayISO, nowISO } from '../../utils/helpers';

const TIPOS = [
  { value: 'trabajador', label: '👷 Trabajador' }, { value: 'proveedor', label: '🏪 Proveedor' },
  { value: 'comprador', label: '🤝 Comprador' }, { value: 'vecino', label: '🏠 Vecino' },
  { value: 'familiar', label: '👨‍👩‍👧 Familiar' }, { value: 'contacto', label: '📇 Contacto' },
  { value: 'otro', label: '👤 Otro' },
];
const CONTRATOS = [
  { value: null, label: 'Sin contrato' }, { value: 'jornal', label: 'Jornal' },
  { value: 'mensual', label: 'Mensual' }, { value: 'destajo', label: 'Destajo' },
  { value: 'temporal', label: 'Temporal' }, { value: 'otro', label: 'Otro' },
];

export default function PersonaFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const editId = route.params?.id;
  const [form, setForm] = useState({
    tipo: 'contacto', nombre: '', telefono: '', email: '',
    documento: '', direccion: '', foto: null, cargo: '',
    tipo_contrato: null, valor_jornal: '', valor_mensual: '',
    fecha_ingreso: '', labores: '', notas: '', activo: 1,
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (editId) dbGet('SELECT * FROM personas WHERE id=?', [editId]).then(p => {
      if (p) setForm({
        tipo: p.tipo || 'contacto', nombre: p.nombre || '', telefono: p.telefono || '',
        email: p.email || '', documento: p.documento || '', direccion: p.direccion || '',
        foto: p.foto || null, cargo: p.cargo || '', tipo_contrato: p.tipo_contrato || null,
        valor_jornal: p.valor_jornal ? String(p.valor_jornal) : '',
        valor_mensual: p.valor_mensual ? String(p.valor_mensual) : '',
        fecha_ingreso: p.fecha_ingreso || '', labores: p.labores || '',
        notas: p.notas || '', activo: p.activo ?? 1,
      });
    });
  }, [editId]);

  const handleSave = async () => {
    if (!form.nombre.trim()) { Alert.alert('Requerido', 'El nombre es requerido.'); return; }
    setSaving(true);
    try {
      const data = {
        tipo: form.tipo, nombre: form.nombre.trim(), telefono: form.telefono.trim() || null,
        email: form.email.trim() || null, documento: form.documento.trim() || null,
        direccion: form.direccion.trim() || null, foto: form.foto, cargo: form.cargo.trim() || null,
        tipo_contrato: form.tipo_contrato || null,
        valor_jornal: form.valor_jornal ? parseFloat(form.valor_jornal) : null,
        valor_mensual: form.valor_mensual ? parseFloat(form.valor_mensual) : null,
        fecha_ingreso: form.fecha_ingreso || null,
        labores: form.labores.trim() || null, notas: form.notas.trim() || null,
        activo: form.activo, pendiente_sync: 1, actualizado_en: nowISO(),
      };
      if (editId) await updateRecord('personas', editId, data);
      else await insertRecord('personas', { ...data, usuario_id: usuario.id, creado_en: nowISO() });
      await updatePendingCount();
      navigation.goBack();
    } catch { Alert.alert('Error', 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: Spacing.base }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto de la persona" />
        <SelectField label="Tipo *" value={form.tipo} options={TIPOS} onSelect={set('tipo')} />
        <Input label="Nombre completo *" value={form.nombre} onChangeText={set('nombre')} placeholder="Juan García" />
        <Input label="Teléfono" value={form.telefono} onChangeText={set('telefono')} keyboardType="phone-pad" placeholder="3001234567" />
        <Input label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" placeholder="correo@ejemplo.com" />
        <Input label="Documento (CC/NIT)" value={form.documento} onChangeText={set('documento')} keyboardType="numeric" />
        <Input label="Dirección" value={form.direccion} onChangeText={set('direccion')} placeholder="Vereda El Progreso" />
        {form.tipo === 'trabajador' && (
          <>
            <Input label="Cargo" value={form.cargo} onChangeText={set('cargo')} placeholder="Jornalero, Ordeñador..." />
            <SelectField label="Tipo de contrato" value={form.tipo_contrato} options={CONTRATOS} onSelect={set('tipo_contrato')} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Input label="Valor jornal ($)" value={form.valor_jornal} onChangeText={set('valor_jornal')} keyboardType="decimal-pad" style={{ flex: 1 }} />
              <Input label="Salario mensual ($)" value={form.valor_mensual} onChangeText={set('valor_mensual')} keyboardType="decimal-pad" style={{ flex: 1 }} />
            </View>
            <Input label="Fecha de ingreso" value={form.fecha_ingreso} onChangeText={set('fecha_ingreso')} placeholder="AAAA-MM-DD" />
            <Input label="Labores que realiza" value={form.labores} onChangeText={set('labores')} placeholder="Siembra, fumigación, ordeño..." />
          </>
        )}
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline numberOfLines={3} placeholder="Observaciones..." />
        <Button title={saving ? 'Guardando...' : 'Guardar persona'} onPress={handleSave} loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
