// src/screens/perfil/PerfilScreen.js
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Pares } from '../../components/common/Detalle';
import { PantallaFormulario } from '../../components/common/Registro';
import { SelectorLineas } from '../../components/common/SelectorLineas';
import { cambiarLinea, lineasActivas } from '../../datos/finca';
import { useDatos } from '../../hooks/useDatos';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { numeroATexto, parseNumero } from '../../utils/numeros';
import { Colors, Spacing } from '../../utils/theme';

const TEXTOS = ['nombre', 'nombre_finca', 'departamento', 'municipio', 'telefono'];

export default function PerfilScreen({ navigation }) {
  const { usuario, updateProfile } = useAuth();
  const { form, set } = useFormulario(() => ({
    ...Object.fromEntries(TEXTOS.map(c => [c, usuario[c] || ''])), hectareas_total: numeroATexto(usuario.hectareas_total), foto_perfil: usuario.foto_perfil,
  }));
  const [lineas, recargar] = useDatos(useCallback(async () => (await lineasActivas(usuario.id)).map(l => l.codigo), [usuario.id]), []);
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    if (!form.nombre.trim()) return faltaDato('Falta tu nombre', 'Escríbelo para guardar.');
    setGuardando(true);
    const datos = { ...Object.fromEntries(TEXTOS.map(c => [c, form[c].trim() || null])), hectareas_total: parseNumero(form.hectareas_total), foto_perfil: form.foto_perfil };
    if (await intentar(() => updateProfile(datos))) navigation.goBack(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      <CameraButton currentPhoto={form.foto_perfil} onPhotoSelected={set('foto_perfil')} label="Foto" />
      <Input label="Tu nombre" value={form.nombre} onChangeText={set('nombre')} />
      <Input label="Nombre de la finca" value={form.nombre_finca} onChangeText={set('nombre_finca')} placeholder="Ej: La Esperanza" />
      <Pares>
        <Input label="Municipio" value={form.municipio} onChangeText={set('municipio')} style={{ flex: 1 }} />
        <Input label="Departamento" value={form.departamento} onChangeText={set('departamento')} style={{ flex: 1 }} />
      </Pares>
      <Pares>
        <Input label="Hectáreas" value={form.hectareas_total} onChangeText={set('hectareas_total')} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Input label="Teléfono" value={form.telefono} onChangeText={set('telefono')} keyboardType="phone-pad" style={{ flex: 1 }} />
      </Pares>
      <Text style={styles.titulo}>Lo que produzco</Text>
      <SelectorLineas elegidas={lineas} onToggle={async (codigo) => { await cambiarLinea(usuario.id, codigo, lineas.includes(codigo) ? 0 : 1); recargar(); }} />
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.md, marginBottom: Spacing.sm },
});
