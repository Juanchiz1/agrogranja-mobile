// src/screens/onboarding/OnboardingScreen.js
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common';
import { FlorRedonda } from '../../components/common/Flor';
import { SelectorLineas } from '../../components/common/SelectorLineas';
import { elegirLineas } from '../../datos/finca';
import { intentar } from '../../utils/avisos';
import { Colors, Spacing } from '../../utils/theme';

export default function OnboardingScreen() {
  const { usuario, updateProfile } = useAuth();
  const insets = useSafeAreaInsets();
  const [elegidas, setElegidas] = useState([]);
  const [guardando, setGuardando] = useState(false);

  const cambiar = (codigo) => setElegidas(p => (p.includes(codigo) ? p.filter(c => c !== codigo) : [...p, codigo]));

  const terminar = async () => {
    setGuardando(true);
    const listo = await intentar(async () => {
      await elegirLineas(usuario.id, elegidas);
      await updateProfile({ onboarding_completado: 1 });
    });
    if (!listo) setGuardando(false);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.xl }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <FlorRedonda size={84} animo="feliz" />
          <Text style={styles.titulo}>¿Qué tienes en {usuario.nombre_finca || 'tu finca'}?</Text>
        </View>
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
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.base },
  titulo: { flex: 1, fontSize: 25, lineHeight: 31, fontWeight: '800', color: Colors.textPrimary },
  sub: { fontSize: 15, color: Colors.textSecondary, marginTop: Spacing.md, marginBottom: Spacing.lg },
  pie: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.borderLight },
});
