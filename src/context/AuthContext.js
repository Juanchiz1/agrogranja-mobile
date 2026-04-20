// src/context/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dbGet, dbRun, insertRecord } from '../database/db';
import { nowISO } from '../utils/helpers';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSession();
  }, []);

  const loadSession = async () => {
    try {
      const userId = await AsyncStorage.getItem('usuario_id');
      if (userId) {
        const user = await dbGet('SELECT * FROM usuarios WHERE id = ?', [parseInt(userId)]);
        if (user) {
          setUsuario(user);
        }
      }
    } catch (err) {
      console.error('[Auth] Error cargando sesión:', err);
    } finally {
      setLoading(false);
    }
  };

  const login = async ({ email, password }) => {
    // Buscar usuario local por email
    const user = await dbGet('SELECT * FROM usuarios WHERE email = ? AND activo = 1', [email]);
    if (!user) {
      throw new Error('No existe una cuenta con ese correo.');
    }
    // Nota: en app offline simplemente comprobamos que exista el usuario
    // En modo online verificaría contra el servidor con Sanctum
    await AsyncStorage.setItem('usuario_id', String(user.id));
    setUsuario(user);
    return user;
  };

  const register = async ({ nombre, email, password, nombre_finca }) => {
    const existente = await dbGet('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existente) {
      throw new Error('Ya existe una cuenta con ese correo.');
    }
    const now = nowISO();
    const id = await insertRecord('usuarios', {
      nombre,
      email,
      password_hash: password, // en producción se hashearía
      nombre_finca: nombre_finca || null,
      moneda: 'COP',
      tema: 'auto',
      onboarding_completado: 0,
      activo: 1,
      creado_en: now,
      actualizado_en: now,
    });
    const user = await dbGet('SELECT * FROM usuarios WHERE id = ?', [id]);
    await AsyncStorage.setItem('usuario_id', String(id));
    setUsuario(user);
    return user;
  };

  const logout = async () => {
    await AsyncStorage.removeItem('usuario_id');
    await AsyncStorage.removeItem('api_token');
    setUsuario(null);
  };

  const updateProfile = async (data) => {
    if (!usuario) return;
    const sets = Object.keys(data).map(k => `${k} = ?`).join(', ');
    const values = [...Object.values(data), usuario.id];
    await dbRun(
      `UPDATE usuarios SET ${sets}, actualizado_en = datetime('now','localtime') WHERE id = ?`,
      values
    );
    const updated = await dbGet('SELECT * FROM usuarios WHERE id = ?', [usuario.id]);
    setUsuario(updated);
  };

  const setApiToken = async (token, serverUrl) => {
    await AsyncStorage.setItem('api_token', token || '');
    if (serverUrl) await AsyncStorage.setItem('servidor_url', serverUrl);
    if (usuario) {
      await dbRun('UPDATE usuarios SET api_token = ? WHERE id = ?', [token, usuario.id]);
    }
  };

  return (
    <AuthContext.Provider value={{
      usuario,
      loading,
      login,
      register,
      logout,
      updateProfile,
      setApiToken,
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
