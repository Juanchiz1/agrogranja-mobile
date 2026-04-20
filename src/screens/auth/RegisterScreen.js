// src/screens/auth/RegisterScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity,
  KeyboardAvoidingView, ScrollView, Platform, Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Input, Button } from '../../components/common';
import { Colors, Spacing } from '../../utils/theme';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    nombre: '', email: '', password: '', nombre_finca: '',
  });
  const [loading, setLoading] = useState(false);

  const set = (key) => (val) => setForm(f => ({ ...f, [key]: val }));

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
      Alert.alert('Error', err.message || 'No se pudo crear la cuenta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          </View>
          <Text style={styles.appName}>AgroGranja</Text>
          <Text style={styles.tagline}>Crea tu cuenta gratuita</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.formTitle}>Registro</Text>

          <Input label="Tu nombre *" value={form.nombre} onChangeText={set('nombre')} placeholder="Juan Pérez" />
          <Input label="Correo electrónico *" value={form.email} onChangeText={set('email')}
            placeholder="correo@ejemplo.com" keyboardType="email-address" />
          <Input label="Contraseña *" value={form.password} onChangeText={set('password')}
            placeholder="Mínimo 4 caracteres" secureTextEntry />
          <Input label="Nombre de la finca (opcional)" value={form.nombre_finca}
            onChangeText={set('nombre_finca')} placeholder="Mi finca feliz" />

          <Button title="Crear cuenta" onPress={handleRegister} loading={loading}
            icon="person-add-outline" style={styles.btn} />

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backLink}>
            <Text style={styles.backText}>Ya tengo cuenta — Iniciar sesión</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1 },
  header: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 32,
  },
  logoWrap: { width: 70, height: 70, borderRadius: 16, overflow: 'hidden', marginBottom: 10 },
  logo: { width: '100%', height: '100%' },
  appName: { fontSize: 26, fontWeight: '800', color: Colors.white },
  tagline: { fontSize: 13, color: Colors.secondaryLight, marginTop: 3 },
  form: { flex: 1, padding: Spacing.xl, paddingTop: Spacing.xxl },
  formTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.xl },
  btn: { marginTop: Spacing.sm },
  backLink: { marginTop: Spacing.lg, alignItems: 'center' },
  backText: { fontSize: 14, color: Colors.secondary, fontWeight: '600' },
});
