// src/components/sync/SyncBar.js
import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSync } from '../../context/SyncContext';
import { Colors, Spacing } from '../../utils/theme';

export const SyncBar = () => {
  const { online, syncing, pendingCount, handleSync, lastSync } = useSync();

  if (online && pendingCount === 0 && !syncing) return null;

  if (!online) {
    return (
      <View style={[styles.bar, styles.offline]}>
        <Ionicons name="cloud-offline-outline" size={15} color={Colors.white} />
        <Text style={styles.text}>
          Sin conexión — los datos se guardan localmente
        </Text>
      </View>
    );
  }

  if (syncing) {
    return (
      <View style={[styles.bar, styles.syncing]}>
        <ActivityIndicator size="small" color={Colors.white} />
        <Text style={styles.text}>Sincronizando con el servidor...</Text>
      </View>
    );
  }

  if (pendingCount > 0) {
    return (
      <TouchableOpacity style={[styles.bar, styles.pending]} onPress={handleSync}>
        <Ionicons name="cloud-upload-outline" size={15} color={Colors.white} />
        <Text style={styles.text}>
          {pendingCount} registro{pendingCount !== 1 ? 's' : ''} por sincronizar — Toca para enviar
        </Text>
      </TouchableOpacity>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: 8,
    gap: 8,
  },
  offline: { backgroundColor: Colors.offline },
  syncing: { backgroundColor: Colors.info },
  pending: { backgroundColor: Colors.pendingSync },
  text: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
});
