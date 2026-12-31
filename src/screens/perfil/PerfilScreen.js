// src/screens/perfil/PerfilScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { dbQuery, dbRun, insertRecord } from '../../database/db';
import { Input, Button } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { PantallaFormulario } from '../../components/common/Registro';
import { SelectorLineas } from '../../components/common/SelectorLineas';
import { Colors, Spacing } from '../../utils/theme';
import { nowISO, parseNumero, numeroATexto } from '../../utils/helpers';

const CAMPOS = ['nombre', 'nombre_finca', 'departamento', 'municipio', 'telefono'];

export default function PerfilScreen({ navigation }) {
  const { usuario, updateProfile } = useAuth();
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(CAMPOS.map(c => [c, usuario[c] || ''])),
    hectareas_total: numeroATexto(usuario.hectareas_total), foto_perfil: usuario.foto_perfil,
  }));
  const [lineas, setLineas] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    dbQuery('SELECT linea_codigo FROM usuario_lineas WHERE usuario_id=? AND activa=1', [usuario.id])
      .then(r => setLineas(r.map(l => l.linea_codigo))).catch(() => {});
  }, [usuario.id]);

  const cambiarLinea = async (codigo) => {
    const activa = !lineas.includes(codigo);
    setLineas(p => (activa ? [...p, codigo] : p.filter(c => c !== codigo)));
    const r = await dbRun('UPDATE usuario_lineas SET activa=?, actualizado_en=? WHERE usuario_id=? AND linea_codigo=?', [activa, nowISO(), usuario.id, codigo]);
    if (activa && !r.changes) await insertRecord('usuario_lineas', { usuario_id: usuario.id, linea_codigo: codigo });
  };

  const guardar = async () => {
    if (!form.nombre.trim()) { Alert.alert('Falta tu nombre', 'Escríbelo para guardar.'); return; }
    setSaving(true);
    try {
      await updateProfile({
        ...Object.fromEntries(CAMPOS.map(c => [c, form[c].trim() || null])),
        hectareas_total: parseNumero(form.hectareas_total), foto_perfil: form.foto_perfil,
      });
      navigation.goBack();
    } catch { Alert.alert('No se pudo guardar', 'Inténtalo de nuevo.'); setSaving(false); }
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={saving} onPress={guardar} style={{ flex: 1 }} />}>
      <CameraButton currentPhoto={form.foto_perfil} onPhotoSelected={set('foto_perfil')} label="Foto" />
      <Input label="Tu nombre" value={form.nombre} onChangeText={set('nombre')} />
      <Input label="Nombre de la finca" value={form.nombre_finca} onChangeText={set('nombre_finca')} placeholder="Ej: La Esperanza" />
      <View style={styles.fila}>
        <Input label="Municipio" value={form.municipio} onChangeText={set('municipio')} style={{ flex: 1 }} />
        <Input label="Departamento" value={form.departamento} onChangeText={set('departamento')} style={{ flex: 1 }} />
      </View>
      <View style={styles.fila}>
        <Input label="Hectáreas" value={form.hectareas_total} onChangeText={set('hectareas_total')} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Input label="Teléfono" value={form.telefono} onChangeText={set('telefono')} keyboardType="phone-pad" style={{ flex: 1 }} />
      </View>
      <Text style={styles.titulo}>Lo que produzco</Text>
      <SelectorLineas elegidas={lineas} onToggle={cambiarLinea} />
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 8 },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.md, marginBottom: Spacing.sm },
});
