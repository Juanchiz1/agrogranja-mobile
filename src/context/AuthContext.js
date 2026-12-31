// src/context/AuthContext.js
// Finca abierta en este momento. No hay cuentas ni contraseñas: los datos viven en el celular.
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dbGet, insertRecord, updateRecord } from '../database/db';
import { borrarFinca } from '../database/respaldo';
import { crearFincaDemo } from '../database/demo';
import { limpiarFotosSinUso } from '../utils/archivos';
import { cancelarRecordatorios } from '../utils/recordatorios';
import { nowISO } from '../utils/helpers';

const CLAVE = '@agrogranja_session';
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);

  const abrirFinca = useCallback(async (id) => {
    const finca = await dbGet('SELECT * FROM usuarios WHERE id = ?', [id]);
    if (!finca) return false;
    await AsyncStorage.setItem(CLAVE, JSON.stringify({ userId: id })).catch(() => {});
    setUsuario(finca);
    return true;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const guardada = await AsyncStorage.getItem(CLAVE);
        if (guardada) await abrirFinca(JSON.parse(guardada).userId);
      } catch (e) { console.warn('[sesión]', e.message); }
      setLoading(false);
    })();
  }, [abrirFinca]);

  const crearFinca = async ({ nombre, nombre_finca }) =>
    abrirFinca(await insertRecord('usuarios', { nombre: nombre.trim(), nombre_finca: nombre_finca.trim() || null }));

  const abrirDemo = async () => abrirFinca(await crearFincaDemo());

  const cerrarFinca = async () => {
    await AsyncStorage.removeItem(CLAVE).catch(() => {});
    cancelarRecordatorios();
    setUsuario(null);
  };

  const eliminarFinca = async () => {
    await borrarFinca(usuario.id);
    await limpiarFotosSinUso();
    await cerrarFinca();
  };

  const updateProfile = async (datos) => {
    await updateRecord('usuarios', usuario.id, { ...datos, actualizado_en: nowISO() });
    setUsuario(await dbGet('SELECT * FROM usuarios WHERE id = ?', [usuario.id]));
  };

  const recargar = async () => setUsuario(await dbGet('SELECT * FROM usuarios WHERE id = ?', [usuario.id]));

  return (
    <AuthContext.Provider value={{
      usuario, loading, abrirFinca, crearFinca, abrirDemo, cerrarFinca, eliminarFinca, updateProfile, recargar,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
};
