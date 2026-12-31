// App.js
import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { BloqueoProvider } from './src/context/BloqueoContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { initDatabase } from './src/database/db';
import BienvenidaScreen from './src/screens/bienvenida/BienvenidaScreen';
import OnboardingScreen from './src/screens/onboarding/OnboardingScreen';
import { Colors } from './src/utils/theme';

const Cargando = () => (
  <View style={styles.centro}><ActivityIndicator size="large" color={Colors.white} /></View>
);

const Raiz = () => {
  const { usuario, loading } = useAuth();
  if (loading) return <Cargando />;
  if (!usuario) return <BienvenidaScreen />;
  if (!usuario.onboarding_completado) return <OnboardingScreen />;
  // La clave reinicia la navegación al cambiar de finca
  return <NavigationContainer key={usuario.id}><AppNavigator /></NavigationContainer>;
};

export default function App() {
  const [estado, setEstado] = useState('cargando');

  useEffect(() => {
    initDatabase().then(() => setEstado('lista')).catch(e => {
      console.error('[base de datos]', e.message);
      setEstado('error');
    });
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {estado === 'cargando' && <Cargando />}
      {estado === 'error' && (
        <View style={styles.centro}>
          <Text style={styles.error}>No pudimos abrir tus datos. Cierra la app y vuelve a abrirla. No la desinstales: se borraría la información.</Text>
        </View>
      )}
      {estado === 'lista' && (
        <BloqueoProvider>
          <AuthProvider><Raiz /></AuthProvider>
        </BloqueoProvider>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: Colors.primary },
  error: { fontSize: 17, lineHeight: 25, textAlign: 'center', color: Colors.white },
});
