// src/screens/MasScreen.js
import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSync } from '../context/SyncContext';
import { useAuth } from '../context/AuthContext';
import { SyncBar } from '../components/sync/SyncBar';
import { Colors, Spacing, BorderRadius, Shadows } from '../utils/theme';

const MODULOS = [
  { label: 'Inventario', desc: 'Insumos, herramientas y productos', icon: '📦', color: Colors.inventario, screen: 'Inventario' },
  { label: 'Tareas', desc: 'Agenda y recordatorios', icon: '📋', color: Colors.tareas, screen: 'Tareas' },
  { label: 'Personas', desc: 'Trabajadores, proveedores, compradores', icon: '👥', color: Colors.personas, screen: 'Personas' },
  { label: 'Cosechas', desc: 'Registro de cosechas', icon: '🌾', color: Colors.cosechas, screen: 'Cosechas' },
  { label: 'Ingresos', desc: 'Ventas y entradas de dinero', icon: '💰', color: Colors.ingresos, screen: 'Ingresos' },
  { label: 'Reportes', desc: 'Análisis y rentabilidad', icon: '📊', color: Colors.reportes, screen: 'Reportes' },
  { label: 'Mi perfil', desc: 'Datos, finca y sincronización', icon: '⚙️', color: Colors.primary, screen: 'Perfil' },
];

export default function MasScreen({ navigation }) {
  const { pendingCount, online, syncing, handleSync } = useSync();
  const { usuario } = useAuth();

  return (
    <View style={styles.container}>
      <SyncBar />

      {/* Estado de usuario */}
      <View style={styles.userCard}>
        <View style={styles.userAvatar}>
          <Text style={styles.userAvatarText}>{(usuario?.nombre || 'U').charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{usuario?.nombre}</Text>
          <Text style={styles.userFinca}>{usuario?.nombre_finca || 'Mi finca'}</Text>
        </View>
        <View style={[styles.onlineDot, { backgroundColor: online ? Colors.success : Colors.offline }]} />
      </View>

      {/* Sync status */}
      {pendingCount > 0 && (
        <TouchableOpacity style={styles.syncAlert} onPress={handleSync} disabled={syncing}>
          <Ionicons name="cloud-upload-outline" size={20} color={Colors.pendingSync} />
          <View style={{ flex: 1 }}>
            <Text style={styles.syncAlertTitle}>{pendingCount} registros pendientes de sincronizar</Text>
            <Text style={styles.syncAlertSub}>{online ? 'Toca para sincronizar ahora' : 'Esperando conexión...'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.pendingSync} />
        </TouchableOpacity>
      )}

      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {MODULOS.map((m, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.moduleCard, { borderTopColor: m.color }]}
            onPress={() => navigation.navigate(m.screen)}
            activeOpacity={0.8}
          >
            <Text style={styles.moduleEmoji}>{m.icon}</Text>
            <Text style={styles.moduleLabel}>{m.label}</Text>
            <Text style={styles.moduleDesc}>{m.desc}</Text>
            <View style={[styles.moduleArrow, { backgroundColor: m.color + '15' }]}>
              <Ionicons name="arrow-forward" size={14} color={m.color} />
            </View>
          </TouchableOpacity>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.primary, padding: Spacing.base,
  },
  userAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: Colors.secondary,
    alignItems: 'center', justifyContent: 'center',
  },
  userAvatarText: { fontSize: 20, fontWeight: '800', color: Colors.white },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: '700', color: Colors.white },
  userFinca: { fontSize: 12, color: Colors.secondaryLight, marginTop: 1 },
  onlineDot: { width: 10, height: 10, borderRadius: 5 },
  syncAlert: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.pendingSync + '12',
    borderBottomWidth: 1, borderBottomColor: Colors.pendingSync + '30',
    paddingHorizontal: Spacing.base, paddingVertical: 12,
  },
  syncAlertTitle: { fontSize: 13, fontWeight: '700', color: Colors.pendingSync },
  syncAlertSub: { fontSize: 12, color: Colors.pendingSync + 'AA' },
  grid: {
    padding: Spacing.base,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  moduleCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.base,
    borderTopWidth: 3,
    ...Shadows.small,
    minHeight: 120,
    justifyContent: 'space-between',
  },
  moduleEmoji: { fontSize: 30, marginBottom: 6 },
  moduleLabel: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginBottom: 3 },
  moduleDesc: { fontSize: 11, color: Colors.textMuted, lineHeight: 15, flex: 1 },
  moduleArrow: { alignSelf: 'flex-end', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
});
