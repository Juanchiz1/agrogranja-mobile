import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { SyncProvider } from './src/context/SyncContext';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import { AppNavigator } from './src/navigation/AppNavigator';
import { initDatabase, seedDemoData } from './src/database/db';

const Spinner = () => (
  <View style={{ flex: 1, backgroundColor: '#0D3320', alignItems: 'center', justifyContent: 'center' }}>
    <ActivityIndicator size="large" color="#2ECC71" />
  </View>
);

function RootNavigator() {
  const { usuario, loading } = useAuth();
  if (loading) return <Spinner />;
  return usuario ? <AppNavigator /> : <AuthNavigator />;
}

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    const setup = async () => {
      try {
        await initDatabase();   // Crear tablas
        await seedDemoData();   // Insertar datos demo si no existen
        setDbReady(true);
      } catch (err) {
        console.error('[App] Error BD:', err);
        Alert.alert('Error', err.message);
        setDbReady(true);
      }
    };
    setup();
  }, []);

  if (!dbReady) return <Spinner />;

  return (
    <AuthProvider>
      <SyncProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <RootNavigator />
        </NavigationContainer>
      </SyncProvider>
    </AuthProvider>
  );
}
