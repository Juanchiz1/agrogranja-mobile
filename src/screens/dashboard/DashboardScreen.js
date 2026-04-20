// src/screens/dashboard/DashboardScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, RefreshControl, StatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { dbQuery, dbGet } from '../../database/db';
import { SyncBar } from '../../components/sync/SyncBar';
import { Card, StatBox, SectionHeader } from '../../components/common';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate, todayISO } from '../../utils/helpers';

export default function DashboardScreen({ navigation }) {
  const { usuario } = useAuth();
  const { online, pendingCount } = useSync();
  const [stats, setStats] = useState({
    cultivos: 0, animales: 0, tareasPendientes: 0,
    gastosMes: 0, ingresosMes: 0, inventarioBajo: 0,
  });
  const [alertas, setAlertas] = useState([]);
  const [tareasHoy, setTareasHoy] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const hoy = todayISO();
    const mesInicio = hoy.slice(0, 7) + '-01';

    const [cultivos, animales, tareasPend, gastosMes, ingresosMes, stockBajo] = await Promise.all([
      dbGet('SELECT COUNT(*) as c FROM cultivos WHERE usuario_id=? AND estado="activo"', [uid]),
      dbGet('SELECT COUNT(*) as c FROM animales WHERE usuario_id=? AND estado="activo"', [uid]),
      dbGet('SELECT COUNT(*) as c FROM tareas WHERE usuario_id=? AND completada=0', [uid]),
      dbGet('SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha>=?', [uid, mesInicio]),
      dbGet('SELECT SUM(valor_total) as t FROM ingresos WHERE usuario_id=? AND fecha>=?', [uid, mesInicio]),
      dbGet('SELECT COUNT(*) as c FROM inventario WHERE usuario_id=? AND cantidad_actual<=stock_minimo AND stock_minimo>0', [uid]),
    ]);

    setStats({
      cultivos: cultivos?.c || 0,
      animales: animales?.c || 0,
      tareasPendientes: tareasPend?.c || 0,
      gastosMes: gastosMes?.t || 0,
      ingresosMes: ingresosMes?.t || 0,
      inventarioBajo: stockBajo?.c || 0,
    });

    // Tareas de hoy
    const hoyTareas = await dbQuery(
      'SELECT * FROM tareas WHERE usuario_id=? AND fecha=? AND completada=0 ORDER BY prioridad DESC',
      [uid, hoy]
    );
    setTareasHoy(hoyTareas);

    // Alertas
    const nuevasAlertas = [];
    if (stockBajo?.c > 0)
      nuevasAlertas.push({ tipo: 'stock', msg: `${stockBajo.c} productos con stock bajo`, icon: 'warning', color: Colors.warning });
    if (tareasPend?.c > 0)
      nuevasAlertas.push({ tipo: 'tareas', msg: `${tareasPend.c} tareas pendientes`, icon: 'calendar', color: Colors.info });
    if (pendingCount > 0)
      nuevasAlertas.push({ tipo: 'sync', msg: `${pendingCount} registros sin sincronizar`, icon: 'cloud-upload', color: Colors.pendingSync });
    setAlertas(nuevasAlertas);
  };

  useFocusEffect(useCallback(() => { loadDashboard(); }, [usuario]));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const utilidad = stats.ingresosMes - stats.gastosMes;
  const hoy = new Date();
  const greeting = hoy.getHours() < 12 ? 'Buenos días' : hoy.getHours() < 18 ? 'Buenas tardes' : 'Buenas noches';

  const quickActions = [
    { label: 'Gasto', icon: '💸', screen: 'Finanzas', sub: 'GastoForm', color: Colors.danger },
    { label: 'Ingreso', icon: '💰', screen: 'Finanzas', sub: 'IngresoForm', color: Colors.success },
    { label: 'Cosecha', icon: '🌾', screen: 'Finanzas', sub: 'CosechaForm', color: Colors.cosechas },
    { label: 'Tarea', icon: '📋', screen: 'Mas', sub: 'TareaForm', color: Colors.tareas },
    { label: 'Cultivo', icon: '🌱', screen: 'Cultivos', sub: 'CultivoForm', color: Colors.cultivos },
    { label: 'Animal', icon: '🐾', screen: 'AnimalesTab', sub: 'AnimalForm', color: Colors.animales },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.userName}>{usuario?.nombre?.split(' ')[0] || 'Productor'}</Text>
          {usuario?.nombre_finca && (
            <Text style={styles.fincaName}>🌿 {usuario.nombre_finca}</Text>
          )}
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('Mas', { screen: 'Perfil' })}
          style={styles.avatarBtn}
        >
          {usuario?.foto_perfil ? (
            <Image source={{ uri: usuario.foto_perfil }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarText}>
                {(usuario?.nombre || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <SyncBar />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.secondary} />}
        contentContainerStyle={styles.scroll}
      >
        {/* Alertas */}
        {alertas.length > 0 && (
          <View style={styles.alertsSection}>
            {alertas.map((a, i) => (
              <View key={i} style={[styles.alertItem, { borderLeftColor: a.color }]}>
                <Ionicons name={`${a.icon}-outline`} size={16} color={a.color} />
                <Text style={[styles.alertText, { color: a.color }]}>{a.msg}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Resumen financiero del mes */}
        <View style={styles.finanzasCard}>
          <Text style={styles.finanzasTitle}>Este mes</Text>
          <View style={styles.finanzasRow}>
            <View style={styles.finanzasItem}>
              <Text style={styles.finanzasLabel}>Ingresos</Text>
              <Text style={[styles.finanzasValue, { color: Colors.success }]}>
                {formatCurrency(stats.ingresosMes)}
              </Text>
            </View>
            <View style={styles.finanzasDivider} />
            <View style={styles.finanzasItem}>
              <Text style={styles.finanzasLabel}>Gastos</Text>
              <Text style={[styles.finanzasValue, { color: Colors.danger }]}>
                {formatCurrency(stats.gastosMes)}
              </Text>
            </View>
            <View style={styles.finanzasDivider} />
            <View style={styles.finanzasItem}>
              <Text style={styles.finanzasLabel}>Utilidad</Text>
              <Text style={[styles.finanzasValue, { color: utilidad >= 0 ? Colors.success : Colors.danger }]}>
                {formatCurrency(utilidad)}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats generales */}
        <SectionHeader title="Resumen general" />
        <View style={styles.statsGrid}>
          <StatBox label="Cultivos activos" value={stats.cultivos} icon="leaf" color={Colors.cultivos} />
          <StatBox label="Animales activos" value={stats.animales} icon="paw" color={Colors.animales} />
        </View>
        <View style={styles.statsGrid}>
          <StatBox label="Tareas pendientes" value={stats.tareasPendientes} icon="calendar" color={Colors.tareas} />
          <StatBox label="Stock bajo" value={stats.inventarioBajo} icon="warning" color={Colors.warning} />
        </View>

        {/* Acciones rápidas */}
        <SectionHeader title="Acceso rápido" style={{ marginTop: Spacing.lg }} />
        <View style={styles.quickGrid}>
          {quickActions.map((a, i) => (
            <TouchableOpacity
              key={i}
              style={styles.quickBtn}
              onPress={() => navigation.navigate(a.screen, { screen: a.sub })}
              activeOpacity={0.75}
            >
              <View style={[styles.quickIcon, { backgroundColor: a.color + '18' }]}>
                <Text style={styles.quickEmoji}>{a.icon}</Text>
              </View>
              <Text style={styles.quickLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tareas de hoy */}
        {tareasHoy.length > 0 && (
          <>
            <SectionHeader
              title="Tareas de hoy"
              action={() => navigation.navigate('Mas', { screen: 'Tareas' })}
              actionLabel="Ver todas"
              actionIcon="chevron-forward"
            />
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {tareasHoy.slice(0, 4).map((t, i) => {
                const prioColor = t.prioridad === 'alta' ? Colors.danger : t.prioridad === 'media' ? Colors.warning : Colors.success;
                return (
                  <View key={t.id} style={[styles.tareaItem, i < tareasHoy.length - 1 && styles.tareaItemBorder]}>
                    <View style={[styles.tareaDot, { backgroundColor: prioColor }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.tareaTitulo} numberOfLines={1}>{t.titulo}</Text>
                      {t.hora && <Text style={styles.tareaHora}>{t.hora.slice(0, 5)}</Text>}
                    </View>
                    <Text style={[styles.tareaPrio, { color: prioColor }]}>{t.prioridad}</Text>
                  </View>
                );
              })}
            </Card>
          </>
        )}

        {/* Módulos */}
        <SectionHeader title="Módulos" style={{ marginTop: Spacing.md }} />
        <View style={styles.modulesGrid}>
          {[
            { label: 'Cosechas', icon: '🌾', screen: 'Finanzas', sub: 'Cosechas', color: Colors.cosechas },
            { label: 'Inventario', icon: '📦', screen: 'Mas', sub: 'Inventario', color: Colors.inventario },
            { label: 'Personas', icon: '👥', screen: 'Mas', sub: 'Personas', color: Colors.personas },
            { label: 'Reportes', icon: '📊', screen: 'Finanzas', sub: 'Reportes', color: Colors.reportes },
          ].map((m, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.moduleCard, { borderTopColor: m.color }]}
              onPress={() => navigation.navigate(m.screen, { screen: m.sub })}
              activeOpacity={0.8}
            >
              <Text style={styles.moduleEmoji}>{m.icon}</Text>
              <Text style={styles.moduleLabel}>{m.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingBottom: 20,
    paddingHorizontal: Spacing.base,
  },
  greeting: { fontSize: 13, color: Colors.secondaryLight, fontWeight: '500' },
  userName: { fontSize: 24, fontWeight: '800', color: Colors.white },
  fincaName: { fontSize: 13, color: Colors.secondaryLight, marginTop: 2 },
  avatarBtn: { padding: 2 },
  avatar: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: Colors.secondary },
  avatarFallback: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: Colors.secondary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: Colors.white },

  scroll: { padding: Spacing.base },

  alertsSection: { marginBottom: Spacing.md, gap: 6 },
  alertItem: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 3,
    paddingHorizontal: 12, paddingVertical: 8,
    ...Shadows.small,
  },
  alertText: { fontSize: 13, fontWeight: '600', flex: 1 },

  finanzasCard: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.medium,
  },
  finanzasTitle: { fontSize: 12, color: Colors.secondaryLight, fontWeight: '700', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
  finanzasRow: { flexDirection: 'row', alignItems: 'center' },
  finanzasItem: { flex: 1, alignItems: 'center' },
  finanzasLabel: { fontSize: 11, color: Colors.secondaryLight, marginBottom: 4 },
  finanzasValue: { fontSize: 16, fontWeight: '800' },
  finanzasDivider: { width: 1, height: 36, backgroundColor: Colors.primaryLight },

  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },

  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  quickBtn: {
    width: '30.5%',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Shadows.small,
  },
  quickIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  quickEmoji: { fontSize: 24 },
  quickLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },

  tareaItem: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: Spacing.base, paddingVertical: 12,
  },
  tareaItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  tareaDot: { width: 8, height: 8, borderRadius: 4 },
  tareaTitulo: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  tareaHora: { fontSize: 12, color: Colors.textMuted },
  tareaPrio: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },

  modulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  moduleCard: {
    width: '47.5%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'flex-start',
    borderTopWidth: 3,
    ...Shadows.small,
  },
  moduleEmoji: { fontSize: 28, marginBottom: 6 },
  moduleLabel: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
});
