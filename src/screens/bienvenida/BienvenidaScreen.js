// src/screens/bienvenida/BienvenidaScreen.js
import React, { useEffect, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Input, Button } from '../../components/common';
import { Icono, IconoCaja } from '../../components/common/Icono';
import { listarFincas } from '../../datos/finca';
import { useFormulario } from '../../hooks/useFormulario';
import { elegirCopia, restaurarCopia } from '../../utils/archivos';
import { faltaDato } from '../../utils/avisos';
import { Colors, Spacing, BorderRadius } from '../../utils/theme';

export default function BienvenidaScreen() {
  const { abrirFinca, crearFinca, abrirDemo } = useAuth();
  const insets = useSafeAreaInsets();
  const [fincas, setFincas] = useState([]);
  const { form, set } = useFormulario({ nombre: '', nombre_finca: '' });
  const [ocupado, setOcupado] = useState(null);

  useEffect(() => { listarFincas().then(setFincas).catch(e => console.warn('[bienvenida]', e.message)); }, []);

  const hacer = async (cual, tarea) => {
    setOcupado(cual);
    try { await tarea(); } catch (e) {
      console.warn('[bienvenida]', e.message);
      Alert.alert('No se pudo continuar', e.message);
      setOcupado(null);
    }
  };

  const empezar = () => {
    if (!form.nombre.trim()) return faltaDato('Falta tu nombre', 'Escríbelo para continuar.');
    return hacer('crear', () => crearFinca(form));
  };

  const restaurar = () => hacer('copia', async () => {
    const copia = await elegirCopia();
    if (!copia) { setOcupado(null); return; }
    await abrirFinca(await restaurarCopia(copia.respaldo));
  });

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.portada, { paddingTop: insets.top + 28 }]}>
          <Image source={require('../../../assets/bienvenida.jpg')} style={styles.escena} accessibilityLabel="Flor del Campo saluda desde la finca" />
          <Text style={styles.lema}>Soy Flor y te ayudo con la finca</Text>
          <Text style={styles.sub}>Funciona sin internet y sin crear cuentas.</Text>
        </View>

        <View style={[styles.hoja, { paddingBottom: insets.bottom + Spacing.xl }]}>
          {fincas.length > 0 && (
            <View style={{ marginBottom: Spacing.lg }}>
              <Text style={styles.titulo}>Abrir mi finca</Text>
              {fincas.map(f => (
                <TouchableOpacity key={f.id} style={styles.finca} onPress={() => hacer('abrir', () => abrirFinca(f.id))}>
                  <IconoCaja name="granero" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fincaNom}>{f.nombre_finca || 'Mi finca'}</Text>
                    <Text style={styles.fincaSub}>{f.nombre}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.titulo}>{fincas.length ? 'Agregar otra finca' : 'Empecemos'}</Text>
          <Input label="¿Cómo te llamas?" value={form.nombre} onChangeText={set('nombre')} placeholder="Tu nombre" />
          <Input label="¿Cómo se llama tu finca?" value={form.nombre_finca} onChangeText={set('nombre_finca')} placeholder="Ej: La Esperanza" />
          <Button title="Comenzar" onPress={empezar} loading={ocupado === 'crear'} disabled={Boolean(ocupado)} />

          <View style={styles.otras}>
            <TouchableOpacity style={styles.otra} disabled={Boolean(ocupado)} onPress={() => hacer('demo', abrirDemo)}>
              <Icono name="granero" size={26} />
              <Text style={styles.otraTxt}>{ocupado === 'demo' ? 'Preparando...' : 'Ver finca de ejemplo'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.otra} disabled={Boolean(ocupado)} onPress={restaurar}>
              <Icono name="copia" size={26} />
              <Text style={styles.otraTxt}>{ocupado === 'copia' ? 'Restaurando...' : 'Tengo una copia guardada'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  portada: { width: '100%', aspectRatio: 1080 / 1155, paddingHorizontal: Spacing.xl, backgroundColor: '#FBD3A0' },
  escena: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  lema: { fontSize: 29, lineHeight: 35, fontWeight: '800', color: Colors.primary },
  sub: { fontSize: 16, color: Colors.primaryLight, marginTop: 6 },
  hoja: { flexGrow: 1, backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -24, padding: Spacing.xl },
  titulo: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.md },
  finca: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  fincaNom: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  fincaSub: { fontSize: 13, color: Colors.textMuted },
  otras: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg },
  otra: { flex: 1, alignItems: 'center', gap: 6, padding: Spacing.md, backgroundColor: Colors.surfaceAlt, borderRadius: BorderRadius.lg },
  otraTxt: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, textAlign: 'center' },
});
