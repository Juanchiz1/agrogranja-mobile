// src/context/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dbGet, dbRun, insertRecord } from '../database/db';

const AUTH_KEY = '@agrogranja_session';
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading]  = useState(true);

  // ── Restaurar sesión al abrir la app ───────────────
  useEffect(() => {
    const restore = async () => {
      try {
        const stored = await AsyncStorage.getItem(AUTH_KEY);
        if (stored) {
          const { userId } = JSON.parse(stored);
          const u = await dbGet('SELECT * FROM usuarios WHERE id=? AND activo=1', [userId]);
          if (u) setUsuario(u);
        }
      } catch {}
      setLoading(false);
    };
    restore();
  }, []);

  const saveSession = async (userId) => {
    try { await AsyncStorage.setItem(AUTH_KEY, JSON.stringify({ userId })); } catch {}
  };
  const clearSession = async () => {
    try { await AsyncStorage.removeItem(AUTH_KEY); } catch {}
  };

  const login = async ({ email, password }) => {
    const u = await dbGet(
      'SELECT * FROM usuarios WHERE email=? AND password_hash=?',
      [email.toLowerCase().trim(), password]
    );
    if (!u) throw new Error('Correo o contraseña incorrectos.');
    if (!u.activo) throw new Error('Esta cuenta está desactivada.');
    await saveSession(u.id);
    setUsuario(u);
  };

  const register = async ({ nombre, email, password, nombre_finca }) => {
    const existe = await dbGet('SELECT id FROM usuarios WHERE email=?', [email.toLowerCase().trim()]);
    if (existe) throw new Error('Ya existe una cuenta con ese correo.');
    const id = await insertRecord('usuarios', {
      nombre: nombre.trim(),
      email: email.toLowerCase().trim(),
      password_hash: password,
      nombre_finca: nombre_finca?.trim() || null,
      onboarding_completado: 0,
      diagnostico_completado: 0,
      moneda: 'COP', activo: 1,
      creado_en: new Date().toISOString(),
      actualizado_en: new Date().toISOString(),
    });
    const u = await dbGet('SELECT * FROM usuarios WHERE id=?', [id]);
    await saveSession(u.id);
    setUsuario(u);
  };

  const logout = async () => {
    await clearSession();
    setUsuario(null);
  };

  const updateProfile = async (data) => {
    if (!usuario) return;
    const sets = Object.keys(data).map(k => `${k}=?`).join(',');
    const vals = [...Object.values(data), usuario.id];
    await dbRun(
      `UPDATE usuarios SET ${sets},actualizado_en=datetime('now','localtime') WHERE id=?`,
      vals
    );
    const u = await dbGet('SELECT * FROM usuarios WHERE id=?', [usuario.id]);
    setUsuario(u);
  };

  return (
    <AuthContext.Provider value={{ usuario, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
};
