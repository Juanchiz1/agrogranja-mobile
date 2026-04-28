// src/context/SyncContext.js
// Sync desactivado - la app funciona 100% offline por ahora
import React, { createContext, useContext } from 'react';

const SyncContext = createContext(null);

export const SyncProvider = ({ children }) => {
  return (
    <SyncContext.Provider value={{
      online: true,
      syncing: false,
      pendingCount: 0,
      lastSync: null,
      handleSync: () => {},
      updatePendingCount: () => {},
    }}>
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => {
  const ctx = useContext(SyncContext);
  // Si no hay provider, retornar valores por defecto en vez de crashear
  if (!ctx) {
    return {
      online: true,
      syncing: false,
      pendingCount: 0,
      lastSync: null,
      handleSync: () => {},
      updatePendingCount: () => {},
    };
  }
  return ctx;
};
