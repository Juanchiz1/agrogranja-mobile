// src/screens/dashboard/DashboardScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, RefreshControl, StatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { dbQuery, dbGet } from '../../database/db';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, todayISO } from '../../utils/helpers';

export default function DashboardScreen({ navigation }) {
  const { usuario } = useAuth();
  const [stats, setStats] = useState({ cultivos: 0, animales: 0, tareasPend: 0, stockBajo: 0, gastosMes: 0, ingresosMes: 0 });
  const [tareasHoy, setTareasHoy] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const hoy = todayISO();
    const mes = hoy.slice(0, 7);

    const [c, a, t, sb, gm, im] = await Promise.all([
      dbGet('SELECT COUNT(*) as n FROM cultivos WHERE usuario_id=? AND estado="activo"', [uid]),
      dbGet('SELECT COUNT(*) as n FROM animales WHERE usuario_id=? AND estado="activo"', [uid]),
      dbGet('SELECT COUNT(*) as n FROM tareas WHERE usuario_id=? AND completada=0', [uid]),
      dbGet('SELECT COUNT(*) as n FROM inventario WHERE usuario_id=? AND cantidad_actual<=stock_minimo AND stock_minimo>0', [uid]),
      dbGet(`SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha LIKE '${mes}%'`, [uid]),
      dbGet(`SELECT SUM(valor_total) as t FROM ingresos WHERE usuario_id=? AND fecha LIKE '${mes}%'`, [uid]),
    ]);
    setStats({ cultivos: c?.n||0, animales: a?.n||0, tareasPend: t?.n||0, stockBajo: sb?.n||0, gastosMes: gm?.t||0, ingresosMes: im?.t||0 });

    const tt = await dbQuery('SELECT * FROM tareas WHERE usuario_id=? AND fecha=? AND completada=0 ORDER BY prioridad DESC LIMIT 3', [uid, hoy]);
    setTareasHoy(tt);
  };

  useFocusEffect(useCallback(() => { load(); }, [usuario]));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 18 ? 'Buenas tardes' : 'Buenas noches';
  const utilidad = stats.ingresosMes - stats.gastosMes;

  const MODULOS = [
    { label: 'Cultivos',   icon: '🌱', color: Colors.cultivos,   nav: () => navigation.navigate('Cultivos') },
    { label: 'Animales',   icon: '🐾', color: Colors.animales,   nav: () => navigation.navigate('Animales') },
    { label: 'Gastos',     icon: '💸', color: Colors.danger,     nav: () => navigation.navigate('Finanzas', { screen: 'Gastos' }) },
    { label: 'Ingresos',   icon: '💰', color: Colors.success,    nav: () => navigation.navigate('Finanzas', { screen: 'Ingresos' }) },
    { label: 'Cosechas',   icon: '🌾', color: Colors.cosechas,   nav: () => navigation.navigate('Finanzas', { screen: 'Cosechas' }) },
    { label: 'Inventario', icon: '📦', color: Colors.inventario, nav: () => navigation.navigate('Mas', { screen: 'Inventario' }) },
    { label: 'Tareas',     icon: '📋', color: Colors.tareas,     nav: () => navigation.navigate('Mas', { screen: 'Tareas' }) },
    { label: 'Personas',   icon: '👥', color: Colors.personas,   nav: () => navigation.navigate('Mas', { screen: 'Personas' }) },
    { label: 'Reportes',   icon: '📊', color: Colors.reportes,   nav: () => navigation.navigate('Mas', { screen: 'ReportesMas' }) },
    { label: 'Perfil',     icon: '⚙️', color: Colors.primary,   nav: () => navigation.navigate('Mas', { screen: 'Perfil' }) },
  ];

  const PRIO_COLOR = { alta: Colors.danger, media: Colors.warning, baja: Colors.success };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.saludo}>{saludo},</Text>
          <Text style={styles.nombre}>{usuario?.nombre?.split(' ')[0] || 'Productor'}</Text>
          {usuario?.nombre_finca && <Text style={styles.finca}>🌿 {usuario.nombre_finca}</Text>}
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Mas', { screen: 'Perfil' })}>
          {usuario?.foto_perfil
            ? <Image source={{ uri: usuario.foto_perfil }} style={styles.avatar} />
            : <View style={styles.avatarFallback}><Text style={styles.avatarTxt}>{(usuario?.nombre||'U').charAt(0).toUpperCase()}</Text></View>
          }
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.secondary} />}
        contentContainerStyle={styles.scroll}
      >
        {/* Finanzas del mes */}
        <View style={styles.finCard}>
          <Text style={styles.finLabel}>ESTE MES</Text>
          <View style={styles.finRow}>
            <View style={styles.finItem}>
              <Text style={styles.finItemLabel}>Ingresos</Text>
              <Text style={[styles.finItemVal, { color: Colors.success }]}>{formatCurrency(stats.ingresosMes)}</Text>
            </View>
            <View style={styles.finDiv} />
            <View style={styles.finItem}>
              <Text style={styles.finItemLabel}>Gastos</Text>
              <Text style={[styles.finItemVal, { color: Colors.danger }]}>{formatCurrency(stats.gastosMes)}</Text>
            </View>
            <View style={styles.finDiv} />
            <View style={styles.finItem}>
              <Text style={styles.finItemLabel}>Utilidad</Text>
              <Text style={[styles.finItemVal, { color: utilidad >= 0 ? Colors.success : Colors.danger }]}>{formatCurrency(utilidad)}</Text>
            </View>
          </View>
        </View>

        {/* Stats rápidos */}
        <View style={styles.statsRow}>
          {[
            { n: stats.cultivos,   l: 'Cultivos',  i: 'leaf',     c: Colors.cultivos },
            { n: stats.animales,   l: 'Animales',  i: 'paw',      c: Colors.animales },
            { n: stats.tareasPend, l: 'Tareas',    i: 'calendar', c: Colors.tareas },
            { n: stats.stockBajo,  l: 'Stock bajo', i: 'warning',  c: Colors.warning },
          ].map((s, i) => (
            <View key={i} style={[styles.statBox, { borderTopColor: s.c }]}>
              <Ionicons name={`${s.i}-outline`} size={18} color={s.c} />
              <Text style={styles.statN}>{s.n}</Text>
              <Text style={styles.statL}>{s.l}</Text>
            </View>
          ))}
        </View>

        {/* Tareas de hoy */}
        {tareasHoy.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📅 Tareas de hoy</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Mas', { screen: 'Tareas' })}>
                <Text style={styles.sectionLink}>Ver todas →</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.tareasList}>
              {tareasHoy.map(t => (
                <View key={t.id} style={styles.tareaItem}>
                  <View style={[styles.tareaDot, { backgroundColor: PRIO_COLOR[t.prioridad] }]} />
                  <Text style={styles.tareaTxt} numberOfLines={1}>{t.titulo}</Text>
                  {t.hora && <Text style={styles.tareaHora}>{t.hora.slice(0,5)}</Text>}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Banner encuesta */}
        <TouchableOpacity style={styles.encuestaBanner}
          onPress={() => navigation.navigate('Mas', { screen: 'Encuesta' })}
          activeOpacity={0.85}>
          <View style={styles.encuestaLeft}>
            <Text style={styles.encuestaEmoji}>📋</Text>
            <View>
              <Text style={styles.encuestaTit}>¿Cómo te ha ido con AgroGranja?</Text>
              <Text style={styles.encuestaSub}>Responde una encuesta rápida · solo 5 minutos</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.secondary} />
        </TouchableOpacity>

        {/* Todos los módulos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Módulos</Text>
          <View style={styles.modulesGrid}>
            {MODULOS.map((m, i) => (
              <TouchableOpacity key={i} style={[styles.moduleCard, { borderTopColor: m.color }]} onPress={m.nav} activeOpacity={0.8}>
                <Text style={styles.moduleEmoji}>{m.icon}</Text>
                <Text style={styles.moduleLabel}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center',
    paddingTop: 50, paddingBottom: 18, paddingHorizontal: Spacing.base,
  },
  saludo: { fontSize: 13, color: Colors.secondaryLight, fontWeight: '500' },
  nombre: { fontSize: 24, fontWeight: '800', color: Colors.white },
  finca: { fontSize: 12, color: Colors.secondaryLight, marginTop: 2 },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: Colors.secondary },
  avatarFallback: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 20, fontWeight: '800', color: Colors.white },
  scroll: { padding: Spacing.base },

  finCard: { backgroundColor: Colors.primary, borderRadius: BorderRadius.xl, padding: Spacing.lg, marginBottom: Spacing.md, ...Shadows.medium },
  finLabel: { fontSize: 11, color: Colors.secondaryLight, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 },
  finRow: { flexDirection: 'row', alignItems: 'center' },
  finItem: { flex: 1, alignItems: 'center' },
  finItemLabel: { fontSize: 11, color: Colors.secondaryLight, marginBottom: 3 },
  finItemVal: { fontSize: 16, fontWeight: '800' },
  finDiv: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.15)' },

  statsRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  statBox: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: BorderRadius.md,
    padding: Spacing.md, alignItems: 'center', borderTopWidth: 3, ...Shadows.small,
  },
  statN: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginTop: 4 },
  statL: { fontSize: 10, color: Colors.textMuted, marginTop: 1, textAlign: 'center' },

  section: { marginBottom: Spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  sectionLink: { fontSize: 13, color: Colors.secondary, fontWeight: '600' },

  tareasList: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, overflow: 'hidden', ...Shadows.small },
  tareaItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.base, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  tareaDot: { width: 8, height: 8, borderRadius: 4 },
  tareaTxt: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  tareaHora: { fontSize: 12, color: Colors.textMuted },

  modulesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  encuestaBanner: {
    flexDirection:'row', alignItems:'center', justifyContent:'space-between',
    backgroundColor:Colors.surface, borderRadius:BorderRadius.lg, padding:Spacing.md,
    marginBottom:Spacing.md, borderLeftWidth:3, borderLeftColor:Colors.secondary, ...Shadows.small,
  },
  encuestaLeft: { flexDirection:'row', alignItems:'center', gap:10, flex:1 },
  encuestaEmoji: { fontSize:26 },
  encuestaTit: { fontSize:13, fontWeight:'700', color:Colors.textPrimary },
  encuestaSub: { fontSize:11, color:Colors.textMuted, marginTop:2 },
  moduleCard: {
    width: '18%', minWidth: 60, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg,
    padding: Spacing.sm, alignItems: 'center', borderTopWidth: 3, ...Shadows.small,
    aspectRatio: 0.85,
  },
  moduleEmoji: { fontSize: 22, marginBottom: 4 },
  moduleLabel: { fontSize: 9, fontWeight: '700', color: Colors.textSecondary, textAlign: 'center' },
});
