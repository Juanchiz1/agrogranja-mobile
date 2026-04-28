// src/screens/perfil/PerfilScreen.js
import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';

export default function PerfilScreen() {
  const { usuario, updateProfile, logout } = useAuth();
  const [tab, setTab] = useState('perfil');
  const [form, setForm] = useState({
    nombre: usuario?.nombre || '',
    nombre_finca: usuario?.nombre_finca || '',
    departamento: usuario?.departamento || '',
    municipio: usuario?.municipio || '',
    telefono: usuario?.telefono || '',
    tipo_produccion: usuario?.tipo_produccion || '',
    hectareas_total: usuario?.hectareas_total ? String(usuario.hectareas_total) : '',
    descripcion_finca: usuario?.descripcion_finca || '',
    foto_perfil: usuario?.foto_perfil || null,
    foto_finca: usuario?.foto_finca || null,
    moneda: usuario?.moneda || 'COP',
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.nombre.trim()) { Alert.alert('Requerido', 'El nombre es requerido.'); return; }
    setSaving(true);
    try {
      await updateProfile({
        nombre: form.nombre.trim(),
        nombre_finca: form.nombre_finca.trim() || null,
        departamento: form.departamento.trim() || null,
        municipio: form.municipio.trim() || null,
        telefono: form.telefono.trim() || null,
        tipo_produccion: form.tipo_produccion.trim() || null,
        hectareas_total: form.hectareas_total ? parseFloat(form.hectareas_total) : null,
        descripcion_finca: form.descripcion_finca.trim() || null,
        foto_perfil: form.foto_perfil,
        foto_finca: form.foto_finca,
        moneda: form.moneda,
      });
      Alert.alert('✅ Guardado', 'Perfil actualizado correctamente.');
    } catch { Alert.alert('Error', 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  const handleLogout = () => {
    Alert.alert('Cerrar sesión', '¿Confirmar?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: logout },
    ]);
  };

  const TABS = [['perfil', 'Perfil'], ['finca', 'Finca']];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatarWrap}>
          <Text style={styles.avatarText}>{(usuario?.nombre || 'U').charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.headerNombre}>{usuario?.nombre}</Text>
        <Text style={styles.headerEmail}>{usuario?.email}</Text>
      </View>

      <View style={styles.tabs}>
        {TABS.map(([k, l]) => (
          <TouchableOpacity key={k} style={[styles.tab, tab === k && styles.tabActive]} onPress={() => setTab(k)}>
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {tab === 'perfil' && (
          <>
            <Input label="Nombre *" value={form.nombre} onChangeText={set('nombre')} placeholder="Tu nombre completo" />
            <Input label="Teléfono" value={form.telefono} onChangeText={set('telefono')} keyboardType="phone-pad" />
            <SelectField label="Moneda" value={form.moneda}
              options={[{ value: 'COP', label: '🇨🇴 Peso colombiano (COP)' }, { value: 'USD', label: '🇺🇸 Dólar (USD)' }]}
              onSelect={set('moneda')} />
            <Button title={saving ? 'Guardando...' : 'Guardar perfil'} onPress={handleSave} loading={saving} icon="save-outline" />
          </>
        )}
        {tab === 'finca' && (
          <>
            <CameraButton currentPhoto={form.foto_finca} onPhotoSelected={set('foto_finca')} label="Foto de la finca" />
            <Input label="Nombre de la finca" value={form.nombre_finca} onChangeText={set('nombre_finca')} placeholder="Mi finca feliz" />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Input label="Departamento" value={form.departamento} onChangeText={set('departamento')} style={{ flex: 1 }} />
              <Input label="Municipio" value={form.municipio} onChangeText={set('municipio')} style={{ flex: 1 }} />
            </View>
            <Input label="Tipo de producción" value={form.tipo_produccion} onChangeText={set('tipo_produccion')} placeholder="Agrícola, Ganadera, Mixta..." />
            <Input label="Hectáreas totales" value={form.hectareas_total} onChangeText={set('hectareas_total')} keyboardType="decimal-pad" />
            <Input label="Descripción" value={form.descripcion_finca} onChangeText={set('descripcion_finca')} multiline numberOfLines={3} />
            <Button title={saving ? 'Guardando...' : 'Guardar finca'} onPress={handleSave} loading={saving} icon="save-outline" />
          </>
        )}
        <Button title="Cerrar sesión" variant="danger" icon="log-out-outline" onPress={handleLogout} style={{ marginTop: Spacing.xxl }} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, alignItems: 'center', paddingTop: 24, paddingBottom: 20, gap: 4 },
  avatarWrap: { width: 68, height: 68, borderRadius: 34, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  avatarText: { fontSize: 30, fontWeight: '800', color: Colors.white },
  headerNombre: { fontSize: 20, fontWeight: '800', color: Colors.white },
  headerEmail: { fontSize: 13, color: Colors.secondaryLight },
  tabs: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab: { flex: 1, paddingVertical: 13, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.secondary },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.secondary },
  scroll: { padding: Spacing.base, paddingTop: Spacing.lg },
});
