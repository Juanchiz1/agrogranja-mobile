// src/context/BloqueoContext.js
// Bloqueo opcional con la huella, la cara o el PIN del celular.
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AppState, View, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { Button } from '../components/common';
import { Icono } from '../components/common/Icono';
import { Colors, Spacing } from '../utils/theme';

const CLAVE = '@agrogranja_bloqueo';
const MINUTO = 60 * 1000;
const BloqueoContext = createContext(null);

const pedirDesbloqueo = async () => {
  const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Abrir AgroGranja', cancelLabel: 'Cancelar' });
  return r.success;
};

export const BloqueoProvider = ({ children }) => {
  const [activo, setActivo] = useState(false);
  const [bloqueada, setBloqueada] = useState(false);
  const [lista, setLista] = useState(false);
  const salida = useRef(null);

  const desbloquear = useCallback(async () => {
    if (await pedirDesbloqueo()) setBloqueada(false);
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE).then(v => {
      if (v === '1') { setActivo(true); setBloqueada(true); desbloquear(); }
    }).catch(() => {}).finally(() => setLista(true));
  }, [desbloquear]);

  // Al volver después de un minuto se pide otra vez; menos que eso molesta al tomar una foto
  useEffect(() => {
    if (!activo) return undefined;
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'background') salida.current = Date.now();
      if (estado === 'active' && salida.current) {
        const fuera = Date.now() - salida.current;
        salida.current = null;
        if (fuera > MINUTO) { setBloqueada(true); desbloquear(); }
      }
    });
    return () => sub.remove();
  }, [activo, desbloquear]);

  // Devuelve un mensaje si no se pudo cambiar
  const cambiarBloqueo = async (nuevo) => {
    if (nuevo) {
      const nivel = await LocalAuthentication.getEnrolledLevelAsync();
      if (nivel === LocalAuthentication.SecurityLevel.NONE) return 'Primero configura un PIN, patrón o huella en los ajustes del celular.';
    }
    if (!(await pedirDesbloqueo())) return null;
    await AsyncStorage.setItem(CLAVE, nuevo ? '1' : '0');
    setActivo(nuevo);
    return null;
  };

  if (!lista) return null;

  return (
    <BloqueoContext.Provider value={{ bloqueoActivo: activo, cambiarBloqueo }}>
      {bloqueada ? (
        <View style={styles.pantalla}>
          <Icono name="lock-outline" size={56} color={Colors.white} />
          <Text style={styles.titulo}>AgroGranja está bloqueada</Text>
          <Button title="Desbloquear" icon="finger-print" onPress={desbloquear} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : children}
    </BloqueoContext.Provider>
  );
};

export const useBloqueo = () => useContext(BloqueoContext);

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.lg },
  titulo: { fontSize: 20, fontWeight: '700', color: Colors.white },
});
