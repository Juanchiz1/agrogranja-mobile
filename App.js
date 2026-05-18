import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { SyncProvider } from './src/context/SyncContext';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import { AppNavigator } from './src/navigation/AppNavigator';
import { initDatabase, initDatabaseV2, seedDemoData } from './src/database/db';
import OnboardingScreen from './src/screens/onboarding/OnboardingScreen';
import DiagnosticoScreen from './src/screens/onboarding/DiagnosticoScreen';

const Spinner = () => (
  <View style={{ flex: 1, backgroundColor: '#0D3320', alignItems: 'center', justifyContent: 'center' }}>
    <ActivityIndicator size="large" color="#2ECC71" />
  </View>
);

function RootNavigator() {
  const { usuario, loading, updateProfile } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showDiagnostico, setShowDiagnostico] = useState(false);

  useEffect(() => {
    if (!loading && usuario) {
      const needsOnboarding = !usuario.onboarding_completado;
      const needsDiagnostico = usuario.onboarding_completado && !usuario.diagnostico_completado;
      setShowOnboarding(needsOnboarding);
      setShowDiagnostico(needsDiagnostico);
    }
  }, [loading, usuario?.id, usuario?.onboarding_completado, usuario?.diagnostico_completado]);

  if (loading) return <Spinner />;
  if (!usuario) return <AuthNavigator />;

  if (showOnboarding) {
    return (
      <OnboardingScreen
        onComplete={async () => {
          await updateProfile({ onboarding_completado: 1 });
          setShowOnboarding(false);
          setShowDiagnostico(true);
        }}
        onSkip={async () => {
          await updateProfile({ onboarding_completado: 1, diagnostico_completado: 1 });
          setShowOnboarding(false);
        }}
      />
    );
  }

  if (showDiagnostico) {
    return (
      <DiagnosticoScreen
        onComplete={async () => {
          await updateProfile({ diagnostico_completado: 1 });
          setShowDiagnostico(false);
        }}
        onSkip={async () => {
          await updateProfile({ diagnostico_completado: 1 });
          setShowDiagnostico(false);
        }}
      />
    );
  }

  return (
    <SyncProvider>
      <AppNavigator />
    </SyncProvider>
  );
}

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    const setup = async () => {
      try {
        await initDatabase();
        await initDatabaseV2();
        await seedDemoData();
      } catch (e) {
        console.error('[App setup]', e.message);
      } finally {
        setDbReady(true);
      }
    };
    setup();
  }, []);

  if (!dbReady) return <Spinner />;

  return (
    <AuthProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
