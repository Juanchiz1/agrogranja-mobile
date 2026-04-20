// src/screens/gastos/GastoFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { dbQuery, insertRecord, updateRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Colors, Spacing } from '../../utils/theme';
import { todayISO, nowISO } from '../../utils/helpers';

const CATEGORIAS = [
  'Semillas','Fertilizantes','Plaguicidas','Mano de obra','Veterinario',
  'Alimento animal','Medicamentos animales','Herramientas','Transporte',
  'Servicios','Arriendo','Impuestos','Otro',
].map(c => ({ value: c, label: c }));

export default function GastoFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const { updatePendingCount } = useSync();
  const gasto = route.params?.gasto;

  const [form, setForm] = useState({
    categoria: 'Otro', descripcion: '', valor: '', cantidad: '',
    unidad_cantidad: '', fecha: todayISO(), proveedor: '', notas: '',
    foto_factura: null, cultivo_id: null, animal_id: null,
  });
  const [cultivos, setCultivos] = useState([]);
  const [animales, setAnimales] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    loadRelaciones();
    if (gasto) setForm({
      categoria: gasto.categoria || 'Otro',
      descripcion: gasto.descripcion || '',
      valor: String(gasto.valor || ''),
      cantidad: gasto.cantidad ? String(gasto.cantidad) : '',
      unidad_cantidad: gasto.unidad_cantidad || '',
      fecha: gasto.fecha || todayISO(),
      proveedor: gasto.proveedor || '',
      notas: gasto.notas || '',
      foto_factura: gasto.foto_factura || null,
      cultivo_id: gasto.cultivo_id || null,
      animal_id: gasto.animal_id || null,
    });
  }, []);

  const loadRelaciones = async () => {
    const uid = usuario.id;
    const c = await dbQuery('SELECT id, nombre FROM cultivos WHERE usuario_id=? AND estado="activo"', [uid]);
    const a = await dbQuery('SELECT id, especie, nombre_lote FROM animales WHERE usuario_id=? AND estado="activo"', [uid]);
    setCultivos([{ value: null, label: 'Ninguno' }, ...c.map(x => ({ value: x.id, label: x.nombre }))]);
    setAnimales([{ value: null, label: 'Ninguno' }, ...a.map(x => ({ value: x.id, label: `${x.especie} — ${x.nombre_lote || ''}` }))]);
  };

  const handleSave = async () => {
    if (!form.descripcion.trim()) { Alert.alert('Requerido', 'La descripción es requerida.'); return; }
    if (!form.valor || isNaN(parseFloat(form.valor))) { Alert.alert('Requerido', 'Ingresa un valor válido.'); return; }
    setSaving(true);
    try {
      const data = {
        categoria: form.categoria, descripcion: form.descripcion.trim(),
        valor: parseFloat(form.valor),
        cantidad: form.cantidad ? parseFloat(form.cantidad) : null,
        unidad_cantidad: form.unidad_cantidad || null,
        fecha: form.fecha, proveedor: form.proveedor.trim() || null,
        notas: form.notas.trim() || null, foto_factura: form.foto_factura,
        cultivo_id: form.cultivo_id, animal_id: form.animal_id,
        pendiente_sync: 1,
      };
      if (gasto?.id) await updateRecord('gastos', gasto.id, data);
      else await insertRecord('gastos', { ...data, usuario_id: usuario.id, creado_en: nowISO() });
      await updatePendingCount();
      navigation.goBack();
    } catch { Alert.alert('Error', 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <CameraButton currentPhoto={form.foto_factura} onPhotoSelected={set('foto_factura')} label="Foto de factura (opcional)" />

        <SelectField label="Categoría *" value={form.categoria} options={CATEGORIAS} onSelect={set('categoria')} />
        <Input label="Descripción *" value={form.descripcion} onChangeText={set('descripcion')} placeholder="Ej: Bulto de abono orgánico" />
        <View style={styles.row}>
          <Input label="Valor total ($) *" value={form.valor} onChangeText={set('valor')} keyboardType="decimal-pad" placeholder="50000" style={{ flex: 1 }} />
          <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="5" style={{ flex: 0.6, marginLeft: 8 }} />
          <Input label="Unidad" value={form.unidad_cantidad} onChangeText={set('unidad_cantidad')} placeholder="kg" style={{ flex: 0.6, marginLeft: 8 }} />
        </View>
        <Input label="Fecha *" value={form.fecha} onChangeText={set('fecha')} placeholder="AAAA-MM-DD" />
        <Input label="Proveedor" value={form.proveedor} onChangeText={set('proveedor')} placeholder="Nombre del proveedor" />
        <SelectField label="Cultivo asociado" value={form.cultivo_id} options={cultivos} onSelect={set('cultivo_id')} />
        <SelectField label="Animal asociado" value={form.animal_id} options={animales} onSelect={set('animal_id')} />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline numberOfLines={3} placeholder="Notas adicionales..." />

        <Button title={saving ? 'Guardando...' : 'Guardar gasto'} onPress={handleSave} loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  scroll: { padding: Spacing.base },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
});
