// src/screens/bienvenida/BienvenidaScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ImageBackground, TouchableOpacity, KeyboardAvoidingView, ScrollView, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Input, Button } from '../../components/common';
import { Icono, IconoCaja } from '../../components/common/Icono';
import { elegirCopia, restaurarCopia } from '../../utils/archivos';
import { Colors, Spacing, BorderRadius } from '../../utils/theme';

export default function BienvenidaScreen() {
  const { abrirFinca, crearFinca, abrirDemo } = useAuth();
  const insets = useSafeAreaInsets();
  const [fincas, setFincas] = useState([]);
  const [form, setForm] = useState({ nombre: '', nombre_finca: '' });
  const [ocupado, setOcupado] = useState(null);

  useEffect(() => {
    dbQuery('SELECT id, nombre, nombre_finca FROM usuarios WHERE es_demo = 0 ORDER BY actualizado_en DESC').then(setFincas).catch(() => {});
  }, []);

  const hacer = async (cual, tarea) => {
    setOcupado(cual);
    try { await tarea(); } catch (e) {
      console.warn('[bienvenida]', e.message);
      Alert.alert('No se pudo continuar', e.message);
      setOcupado(null);
    }
  };

  const empezar = () => {
    if (!form.nombre.trim()) { Alert.alert('Falta tu nombre', 'Escríbelo para continuar.'); return; }
    hacer('crear', () => crearFinca(form));
  };

  const restaurar = () => hacer('copia', async () => {
    const copia = await elegirCopia();
    if (!copia) { setOcupado(null); return; }
    await abrirFinca(await restaurarCopia(copia.respaldo));
  });

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <ImageBackground source={require('../../../assets/finca.jpg')} style={[styles.portada, { paddingTop: insets.top + 40 }]}>
          <View style={styles.velo} />
          <Image source={require('../../../assets/logo-marca.png')} style={styles.logo} />
          <Text style={styles.lema}>Las cuentas de tu finca, en tu bolsillo</Text>
          <Text style={styles.sub}>Funciona sin internet y sin crear cuentas.</Text>
        </ImageBackground>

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
          <Input label="¿Cómo te llamas?" value={form.nombre} onChangeText={v => setForm(f => ({ ...f, nombre: v }))} placeholder="Tu nombre" />
          <Input label="¿Cómo se llama tu finca?" value={form.nombre_finca} onChangeText={v => setForm(f => ({ ...f, nombre_finca: v }))} placeholder="Ej: La Esperanza" />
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
  portada: { paddingHorizontal: Spacing.xl, paddingBottom: 48, backgroundColor: Colors.primary },
  velo: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(10,42,26,0.72)' },
  logo: { width: 64, height: 64, marginBottom: Spacing.base },
  lema: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: Colors.white },
  sub: { fontSize: 15, color: Colors.secondaryLight, marginTop: 6 },
  hoja: { flexGrow: 1, backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -24, padding: Spacing.xl },
  titulo: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.md },
  finca: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  fincaNom: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  fincaSub: { fontSize: 13, color: Colors.textMuted },
  otras: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg },
  otra: { flex: 1, alignItems: 'center', gap: 6, padding: Spacing.md, backgroundColor: Colors.surfaceAlt, borderRadius: BorderRadius.lg },
  otraTxt: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, textAlign: 'center' },
});
