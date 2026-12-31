// src/screens/onboarding/OnboardingScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { insertRecord, enTransaccion } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common';
import { SelectorLineas } from '../../components/common/SelectorLineas';
import { Colors, Spacing } from '../../utils/theme';

export default function OnboardingScreen() {
  const { usuario, updateProfile } = useAuth();
  const insets = useSafeAreaInsets();
  const [elegidas, setElegidas] = useState([]);
  const [guardando, setGuardando] = useState(false);

  const cambiar = (codigo) => setElegidas(p => (p.includes(codigo) ? p.filter(c => c !== codigo) : [...p, codigo]));

  const terminar = async () => {
    setGuardando(true);
    try {
      await enTransaccion(async () => {
        for (const linea_codigo of elegidas) await insertRecord('usuario_lineas', { usuario_id: usuario.id, linea_codigo });
      });
      await updateProfile({ onboarding_completado: 1 });
    } catch (e) {
      console.warn('[inicio]', e.message);
      Alert.alert('No se pudo guardar', 'Inténtalo de nuevo.');
      setGuardando(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.xl }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.titulo}>¿Qué tienes en {usuario.nombre_finca || 'tu finca'}?</Text>
        <Text style={styles.sub}>Elige todo lo que manejes. Lo puedes cambiar después.</Text>
        <SelectorLineas elegidas={elegidas} onToggle={cambiar} />
      </ScrollView>
      <View style={[styles.pie, { paddingBottom: insets.bottom + Spacing.base }]}>
        <Button title={elegidas.length ? 'Listo, empezar' : 'Elegir después'} variant={elegidas.length ? 'primary' : 'secondary'} loading={guardando} onPress={terminar} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  titulo: { fontSize: 26, lineHeight: 32, fontWeight: '800', color: Colors.textPrimary },
  sub: { fontSize: 15, color: Colors.textSecondary, marginTop: 6, marginBottom: Spacing.lg },
  pie: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.borderLight },
});
