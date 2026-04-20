// src/context/SyncContext.js
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as Network from 'expo-network';
import { syncAll, countPendingSync, isOnline } from '../database/sync';
import { useAuth } from './AuthContext';

const SyncContext = createContext(null);

export const SyncProvider = ({ children }) => {
  const { usuario } = useAuth();
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSync, setLastSync] = useState(null);

  // Verificar conectividad
  useEffect(() => {
    checkConnection();
    const interval = setInterval(checkConnection, 10000); // cada 10s
    return () => clearInterval(interval);
  }, []);

  // Actualizar conteo de pendientes
  useEffect(() => {
    if (usuario) {
      updatePendingCount();
      const interval = setInterval(updatePendingCount, 15000);
      return () => clearInterval(interval);
    }
  }, [usuario]);

  // Auto-sync cuando vuelve la conexión
  useEffect(() => {
    if (online && usuario && pendingCount > 0) {
      handleSync();
    }
  }, [online]);

  const checkConnection = async () => {
    try {
      const connected = await isOnline();
      setOnline(connected);
    } catch {
      setOnline(false);
    }
  };

  const updatePendingCount = async () => {
    if (!usuario) return;
    const count = await countPendingSync(usuario.id);
    setPendingCount(count);
  };

  const handleSync = useCallback(async () => {
    if (!usuario || syncing) return;
    setSyncing(true);
    try {
      const result = await syncAll(usuario.id);
      if (result.success) {
        setLastSync(new Date());
        await updatePendingCount();
      }
    } finally {
      setSyncing(false);
    }
  }, [usuario, syncing]);

  return (
    <SyncContext.Provider value={{
      online,
      syncing,
      pendingCount,
      lastSync,
      handleSync,
      updatePendingCount,
    }}>
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync debe usarse dentro de SyncProvider');
  return ctx;
};
