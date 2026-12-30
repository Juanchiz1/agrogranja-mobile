// src/screens/auth/RegisterScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity,
  KeyboardAvoidingView, ScrollView, Platform, Alert,
  Dimensions, StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Input, Button } from '../../components/common';
import { Colors, Spacing } from '../../utils/theme';

const { width, height } = Dimensions.get('window');

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({ nombre: '', email: '', password: '', nombre_finca: '' });
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  const handleRegister = async () => {
    if (!form.nombre.trim() || !form.email.trim() || !form.password.trim()) {
      Alert.alert('Campos requeridos', 'Nombre, correo y contraseña son obligatorios.');
      return;
    }
    if (form.password.length < 4) {
      Alert.alert('Contraseña muy corta', 'Mínimo 4 caracteres.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
    } catch (err) {
      Alert.alert('No pudimos crear la cuenta', err.message || 'No se pudo crear la cuenta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Fondo */}
      <View style={styles.bgContainer}>
        <View style={styles.bgGrid}>
          <Image source={require('../../../assets/finca.jpg')} style={styles.bgImg} resizeMode="cover" />
          <Image source={require('../../../assets/vaca.jpg')} style={styles.bgImg} resizeMode="cover" />
        </View>
        <View style={styles.bgOverlay} />
      </View>

      {/* Tagline */}
      <View style={styles.taglineWrap}>
        <Text style={styles.tagline}>Crea tu cuenta{'\n'}gratuita</Text>
        <Text style={styles.taglineSub}>Gestiona tu finca desde el campo, sin internet.</Text>
      </View>

      {/* Card */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.cardWrap}>
        <ScrollView contentContainerStyle={styles.card} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.logoRow}>
            <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
            <Text style={styles.appName}>AgroGranja</Text>
          </View>

          <Text style={styles.cardTitle}>Registro</Text>

          <Input label="Tu nombre *" value={form.nombre} onChangeText={set('nombre')} placeholder="Juan García" />
          <Input label="Correo electrónico *" value={form.email} onChangeText={set('email')}
            placeholder="correo@ejemplo.com" keyboardType="email-address" />
          <Input label="Contraseña *" value={form.password} onChangeText={set('password')}
            placeholder="Mínimo 4 caracteres" secureTextEntry />
          <Input label="Nombre de la finca (opcional)" value={form.nombre_finca}
            onChangeText={set('nombre_finca')} placeholder="Ej: Finca La Esperanza" />

          <Button title="Crear cuenta" onPress={handleRegister} loading={loading}
            icon="person-add-outline" style={styles.btn} />

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backLink}>
            <Text style={styles.backText}>Ya tengo cuenta</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  bgContainer: { position: 'absolute', top: 0, left: 0, right: 0, height: height * 0.35 },
  bgGrid: { flex: 1, flexDirection: 'row' },
  bgImg: { width: width / 2, height: height * 0.35 },
  bgOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(13,51,32,0.6)' },
  taglineWrap: { paddingTop: 56, paddingHorizontal: Spacing.base, paddingBottom: Spacing.lg },
  tagline: { fontSize: 26, fontWeight: '800', color: Colors.white, lineHeight: 32, marginBottom: 6 },
  taglineSub: { fontSize: 14, color: Colors.secondaryLight },
  cardWrap: { flex: 1 },
  card: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: Spacing.xl, paddingBottom: 40, flexGrow: 1,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.lg },
  logo: { width: 28, height: 28 },
  appName: { fontSize: 17, fontWeight: '800', color: Colors.primary },
  cardTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.lg },
  btn: { marginTop: Spacing.sm },
  backLink: { alignItems: 'center', marginTop: Spacing.lg },
  backText: { fontSize: 14, color: Colors.secondary, fontWeight: '700' },
});
