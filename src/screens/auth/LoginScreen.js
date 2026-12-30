// src/screens/auth/LoginScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity,
  KeyboardAvoidingView, ScrollView, Platform, Alert,
  Dimensions, StatusBar,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Input, Button } from '../../components/common';
import { Icono } from '../../components/common/Icono';
import { Colors, Spacing, BorderRadius } from '../../utils/theme';

const { width, height } = Dimensions.get('window');

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const entrar = async (credenciales) => {
    setLoading(true);
    try {
      await login(credenciales);
    } catch (err) {
      Alert.alert('No pudimos entrar', err.message || 'Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos requeridos', 'Ingresa tu correo y contraseña.');
      return;
    }
    entrar({ email: email.trim().toLowerCase(), password });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Collage de fotos de fondo */}
      <View style={styles.bgContainer}>
        <View style={styles.bgGrid}>
          <Image source={require('../../../assets/finca.jpg')} style={styles.bgImg} resizeMode="cover" />
          <Image source={require('../../../assets/farmer.jpg')} style={styles.bgImg} resizeMode="cover" />
          <Image source={require('../../../assets/gallina.jpg')} style={styles.bgImg} resizeMode="cover" />
          <Image source={require('../../../assets/vaca.jpg')} style={styles.bgImg} resizeMode="cover" />
        </View>
        <View style={styles.bgOverlay} />
      </View>

      {/* Tagline sobre las fotos */}
      <View style={styles.taglineWrap}>
        <Text style={styles.taglineSmall}>PARA PEQUEÑOS PRODUCTORES</Text>
        <Text style={styles.tagline}>Gestiona tu finca{'\n'}como nunca antes</Text>
        <View style={styles.chips}>
          {[['sprout','Cultivos'],['cow','Animales'],['cash','Finanzas'],['calendar-check','Tareas']].map(([icono, texto]) => (
            <View key={texto} style={styles.chip}>
              <Icono name={icono} size={14} color={Colors.white} />
              <Text style={styles.chipText}>{texto}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Card de login */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.cardWrap}>
        <ScrollView contentContainerStyle={styles.card} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Logo + nombre */}
          <View style={styles.logoRow}>
            <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
            <Text style={styles.appName}>AgroGranja</Text>
          </View>

          <Text style={styles.cardTitle}>Iniciar sesión</Text>
          <Text style={styles.cardSub}>Accede a tu cuenta</Text>

          <Input
            label="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            placeholder="tu@correo.com"
            keyboardType="email-address"
          />
          <Input
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry={!showPass}
            rightIcon={showPass ? 'eye-off-outline' : 'eye-outline'}
            onRightIconPress={() => setShowPass(!showPass)}
          />

          <Button title="Ingresar" onPress={handleLogin} loading={loading} style={styles.btn} />

          <Button title="Probar con datos de ejemplo" variant="secondary" icon="play-circle-outline" disabled={loading}
            onPress={() => entrar({ email: 'demo@demo.com', password: 'demo' })} style={{ marginTop: Spacing.sm }} />

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>¿No tienes cuenta?</Text>
            <View style={styles.line} />
          </View>

          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.registerLink}>
            <Text style={styles.registerText}>Regístrate</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },

  // Fondo collage
  bgContainer: { position: 'absolute', top: 0, left: 0, right: 0, height: height * 0.52 },
  bgGrid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap' },
  bgImg: { width: width / 2, height: height * 0.26 },
  bgOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(13,51,32,0.68)' },

  // Tagline
  taglineWrap: { paddingTop: 56, paddingHorizontal: Spacing.base, paddingBottom: Spacing.lg },
  taglineSmall: { fontSize: 11, color: Colors.secondaryLight, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8 },
  tagline: { fontSize: 26, fontWeight: '800', color: Colors.white, lineHeight: 32, marginBottom: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: BorderRadius.full, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { color: Colors.white, fontSize: 12, fontWeight: '600' },

  // Card
  cardWrap: { flex: 1 },
  card: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: Spacing.xl, flexGrow: 1,
    paddingBottom: 40,
    minHeight: height * 0.55,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.lg },
  logo: { width: 32, height: 32 },
  appName: { fontSize: 18, fontWeight: '800', color: Colors.primary },
  cardTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginBottom: 4 },
  cardSub: { fontSize: 14, color: Colors.textMuted, marginBottom: Spacing.lg },
  btn: { marginTop: Spacing.sm },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: Spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { fontSize: 13, color: Colors.textMuted },
  registerLink: { alignItems: 'center' },
  registerText: { fontSize: 15, color: Colors.secondary, fontWeight: '700' },
});
