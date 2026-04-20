// App.js
import 'react-native-gesture-handler'; // DEBE ser el primer import
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, StatusBar, ActivityIndicator, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { SyncProvider } from './src/context/SyncContext';
import { initDatabase } from './src/database/db';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthNavigator } from './src/navigation/AuthNavigator';

const PRIMARY = '#0D3320';
const SECONDARY = '#2ECC71';
const WHITE = '#FFFFFF';

// Prevenir que el splash desaparezca solo
try { SplashScreen.preventAutoHideAsync(); } catch {}

// ─── Wrapper de error global ──────────────────────────────
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.error}>
          <Text style={styles.errorTitle}>Error al cargar</Text>
          <Text style={styles.errorMsg}>{String(this.state.error?.message || 'Error desconocido')}</Text>
          <TouchableOpacity onPress={() => this.setState({ hasError: false, error: null })}>
            <Text style={styles.retryBtn}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

// ─── Root con auth ────────────────────────────────────────
const Root = () => {
  const { usuario, loading } = useAuth();
  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={SECONDARY} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }
  return usuario ? (
    <SyncProvider>
      <AppNavigator />
    </SyncProvider>
  ) : (
    <AuthNavigator />
  );
};

// ─── App principal ────────────────────────────────────────
export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    const setup = async () => {
      try {
        setError(null);
        await initDatabase();
        if (mounted) setReady(true);
      } catch (err) {
        console.error('[App] initDatabase error:', err);
        if (mounted) setError(err?.message || 'Error al iniciar la base de datos');
      } finally {
        try { await SplashScreen.hideAsync(); } catch {}
      }
    };
    setup();
    return () => { mounted = false; };
  }, [retryKey]);

  if (error) {
    return (
      <View style={styles.error}>
        <StatusBar barStyle="light-content" backgroundColor={PRIMARY} />
        <Text style={styles.errorTitle}>Error al iniciar</Text>
        <Text style={styles.errorMsg}>{error}</Text>
        <TouchableOpacity onPress={() => setRetryKey(k => k + 1)}>
          <Text style={styles.retryBtn}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.splash}>
        <StatusBar barStyle="light-content" backgroundColor={PRIMARY} />
        <ActivityIndicator size="large" color={SECONDARY} />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <StatusBar barStyle="light-content" backgroundColor={PRIMARY} />
          {/* ✅ AuthProvider envuelve a NavigationContainer, no al revés */}
          <AuthProvider>
            <NavigationContainer>
              <Root />
            </NavigationContainer>
          </AuthProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  splash: { flex: 1, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center' },
  loading: { flex: 1, backgroundColor: '#F4F7F5', alignItems: 'center', justifyContent: 'center', gap: 14 },
  loadingText: { fontSize: 15, color: '#4A6E56', marginTop: 12 },
  error: { flex: 1, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorTitle: { fontSize: 22, fontWeight: '700', color: WHITE, marginBottom: 12 },
  errorMsg: { fontSize: 13, color: 'rgba(255,255,255,0.75)', textAlign: 'center', marginBottom: 24 },
  retryBtn: { fontSize: 16, color: SECONDARY, fontWeight: '700', padding: 12 },
});
