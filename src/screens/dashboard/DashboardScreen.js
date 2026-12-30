// src/screens/dashboard/DashboardScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, RefreshControl, StatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { dbQuery, dbGet } from '../../database/db';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, todayISO } from '../../utils/helpers';

const LINEA_COLORS = {
  cultivos:'#27AE60', bovino:'#8B4513', porcino:'#E67E22',
  avicola:'#F39C12', piscicola:'#3498DB', caprino_ovino:'#95A5A6',
  apicola:'#F1C40F', equino:'#7F8C8D', cunicola:'#BDC3C7',
};

export default function DashboardScreen({ navigation }) {
  const { usuario } = useAuth();
  const { pendingCount, syncAll, syncing, refreshPending } = useSync();
  const [stats, setStats]       = useState({ cultivos:0, animales:0, tareasPend:0, stockBajo:0, gastosMes:0, ingresosMes:0 });
  const [tareasHoy, setTareasHoy] = useState([]);
  const [lineas, setLineas]      = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const hoy = todayISO();
    const mes = hoy.slice(0, 7);

    const [c, a, t, sb, gm, im, tt, ul] = await Promise.all([
      dbGet('SELECT COUNT(*) as n FROM cultivos WHERE usuario_id=? AND estado="activo"', [uid]),
      dbGet('SELECT COUNT(*) as n FROM animales WHERE usuario_id=? AND estado="activo"', [uid]),
      dbGet('SELECT COUNT(*) as n FROM tareas WHERE usuario_id=? AND completada=0', [uid]),
      dbGet('SELECT COUNT(*) as n FROM inventario WHERE usuario_id=? AND cantidad_actual<=stock_minimo AND stock_minimo>0', [uid]),
      dbGet(`SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha LIKE '${mes}%'`, [uid]),
      dbGet(`SELECT SUM(valor_total) as t FROM ingresos WHERE usuario_id=? AND fecha LIKE '${mes}%'`, [uid]),
      dbQuery('SELECT * FROM tareas WHERE usuario_id=? AND fecha=? AND completada=0 ORDER BY prioridad DESC LIMIT 3', [uid, hoy]),
      dbQuery(`SELECT ul.*,lp.nombre,lp.emoji FROM usuario_lineas ul
               JOIN lineas_productivas lp ON lp.codigo=ul.linea_codigo
               WHERE ul.usuario_id=? AND ul.activa=1 ORDER BY lp.orden`, [uid]),
    ]);

    setStats({ cultivos:c?.n||0, animales:a?.n||0, tareasPend:t?.n||0, stockBajo:sb?.n||0, gastosMes:gm?.t||0, ingresosMes:im?.t||0 });
    setTareasHoy(tt || []);
    setLineas(ul || []);
    refreshPending();
  }, [usuario]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // Navegar a pantalla de línea productiva
  const navLinea = (codigo) => {
    if (codigo === 'cultivos')  navigation.navigate('Cultivos');
    else if (codigo === 'bovino')   navigation.navigate('Mas', { screen: 'LineasBovino' });
    else if (codigo === 'avicola')  navigation.navigate('Mas', { screen: 'LineasAvicola' });
    else if (codigo === 'porcino')  navigation.navigate('Mas', { screen: 'LineasPorcino' });
    else navigation.navigate('Animales');
  };

  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 18 ? 'Buenas tardes' : 'Buenas noches';
  const utilidad = stats.ingresosMes - stats.gastosMes;
  const PRIO = { alta: Colors.danger, media: Colors.warning, baja: Colors.success };

  const MODULOS = [
    { l:'Cultivos',   e:'🌱', c:Colors.cultivos,   nav:()=>navigation.navigate('Cultivos') },
    { l:'Animales',   e:'🐾', c:Colors.animales,   nav:()=>navigation.navigate('Animales') },
    { l:'Gastos',     e:'💸', c:Colors.danger,     nav:()=>navigation.navigate('Finanzas', { screen:'Gastos' }) },
    { l:'Ingresos',   e:'💰', c:Colors.success,    nav:()=>navigation.navigate('Finanzas', { screen:'Ingresos' }) },
    { l:'Cosechas',   e:'🌾', c:Colors.cosechas,   nav:()=>navigation.navigate('Finanzas', { screen:'Cosechas' }) },
    { l:'Inventario', e:'📦', c:Colors.inventario, nav:()=>navigation.navigate('Mas',     { screen:'Inventario' }) },
    { l:'Tareas',     e:'📋', c:Colors.tareas,     nav:()=>navigation.navigate('Mas',     { screen:'Tareas' }) },
    { l:'Personas',   e:'👥', c:Colors.personas,   nav:()=>navigation.navigate('Mas',     { screen:'Personas' }) },
    { l:'Reportes',   e:'📊', c:Colors.reportes,   nav:()=>navigation.navigate('Mas',     { screen:'ReportesMas' }) },
    { l:'Encuesta',   e:'📋', c:Colors.secondary,  nav:()=>navigation.navigate('Mas',     { screen:'Encuesta' }) },
  ];

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Header */}
      <View style={s.header}>
        <View style={{ flex:1 }}>
          <Text style={s.saludo}>{saludo},</Text>
          <Text style={s.nombre}>{usuario?.nombre?.split(' ')[0] || 'Productor'}</Text>
          {usuario?.nombre_finca && <Text style={s.finca}>🌿 {usuario.nombre_finca}</Text>}
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Mas', { screen:'Perfil' })}>
          {usuario?.foto_perfil
            ? <Image source={{ uri: usuario.foto_perfil }} style={s.avatar} />
            : <View style={s.avatarFb}>
                <Text style={s.avatarTxt}>{(usuario?.nombre||'U').charAt(0).toUpperCase()}</Text>
              </View>
          }
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.secondary} />}
        contentContainerStyle={s.scroll}>

        {/* Banner sync */}
        {pendingCount > 0 && (
          <TouchableOpacity style={s.syncBanner} onPress={() => syncAll(usuario)} disabled={syncing}>
            <Ionicons name="cloud-upload-outline" size={18} color="#fff" />
            <Text style={s.syncBannerTxt}>
              {syncing ? 'Sincronizando...' : `${pendingCount} registros por sincronizar — Toca para enviar`}
            </Text>
          </TouchableOpacity>
        )}

        {/* Finanzas del mes */}
        <View style={s.finCard}>
          <Text style={s.finLbl}>ESTE MES</Text>
          <View style={s.finRow}>
            <View style={s.finItem}>
              <Text style={s.finItemLbl}>Ingresos</Text>
              <Text style={[s.finItemVal, { color:Colors.success }]}>{formatCurrency(stats.ingresosMes)}</Text>
            </View>
            <View style={s.finDiv} />
            <View style={s.finItem}>
              <Text style={s.finItemLbl}>Gastos</Text>
              <Text style={[s.finItemVal, { color:Colors.danger }]}>{formatCurrency(stats.gastosMes)}</Text>
            </View>
            <View style={s.finDiv} />
            <View style={s.finItem}>
              <Text style={s.finItemLbl}>Utilidad</Text>
              <Text style={[s.finItemVal, { color: utilidad >= 0 ? Colors.success : Colors.danger }]}>
                {formatCurrency(utilidad)}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats rápidos */}
        <View style={s.statsRow}>
          {[
            { n:stats.cultivos,   l:'Cultivos',  i:'leaf',    c:Colors.cultivos },
            { n:stats.animales,   l:'Animales',  i:'paw',     c:Colors.animales },
            { n:stats.tareasPend, l:'Tareas',    i:'calendar',c:Colors.tareas   },
            { n:stats.stockBajo,  l:'Stock bajo',i:'warning', c:Colors.warning  },
          ].map((st, i) => (
            <View key={i} style={[s.statBox, { borderTopColor:st.c }]}>
              <Ionicons name={`${st.i}-outline`} size={16} color={st.c} />
              <Text style={s.statN}>{st.n}</Text>
              <Text style={s.statL}>{st.l}</Text>
            </View>
          ))}
        </View>

        {/* Líneas productivas configuradas */}
        {lineas.length > 0 && (
          <View style={s.section}>
            <View style={s.secHeader}>
              <Text style={s.secTit}>🚜 Mis líneas productivas</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Mas', { screen:'LineasMenu' })}>
                <Text style={s.secLink}>Ver todas →</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection:'row', gap:10, paddingBottom:4 }}>
                {lineas.map(l => (
                  <TouchableOpacity key={l.id}
                    style={[s.lineaCard, { borderTopColor: LINEA_COLORS[l.linea_codigo] || Colors.primary }]}
                    onPress={() => navLinea(l.linea_codigo)}
                    activeOpacity={0.8}>
                    <Text style={s.lineaEmoji}>{l.emoji}</Text>
                    <Text style={s.lineaNombre}>{l.nombre}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Tareas de hoy */}
        {tareasHoy.length > 0 && (
          <View style={s.section}>
            <View style={s.secHeader}>
              <Text style={s.secTit}>📅 Tareas de hoy</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Mas', { screen:'Tareas' })}>
                <Text style={s.secLink}>Ver todas →</Text>
              </TouchableOpacity>
            </View>
            <View style={s.tareasList}>
              {tareasHoy.map(t => (
                <View key={t.id} style={s.tareaItem}>
                  <View style={[s.tareaDot, { backgroundColor: PRIO[t.prioridad] }]} />
                  <Text style={s.tareaTxt} numberOfLines={1}>{t.titulo}</Text>
                  {t.hora && <Text style={s.tareaHora}>{t.hora.slice(0,5)}</Text>}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Grid de módulos */}
        <View style={s.section}>
          <Text style={s.secTit}>📱 Módulos</Text>
          <View style={s.modulesGrid}>
            {MODULOS.map((m, i) => (
              <TouchableOpacity key={i} style={[s.modCard, { borderTopColor:m.c }]}
                onPress={m.nav} activeOpacity={0.8}>
                <Text style={s.modEmoji}>{m.e}</Text>
                <Text style={s.modLbl}>{m.l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height:20 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:Colors.background },
  header: { backgroundColor:Colors.primary, flexDirection:'row', alignItems:'center', paddingTop:50, paddingBottom:18, paddingHorizontal:Spacing.base },
  saludo: { fontSize:13, color:Colors.secondaryLight, fontWeight:'500' },
  nombre: { fontSize:24, fontWeight:'800', color:Colors.white },
  finca: { fontSize:12, color:Colors.secondaryLight, marginTop:2 },
  avatar: { width:44, height:44, borderRadius:22, borderWidth:2, borderColor:Colors.secondary },
  avatarFb: { width:44, height:44, borderRadius:22, backgroundColor:Colors.secondary, alignItems:'center', justifyContent:'center' },
  avatarTxt: { fontSize:20, fontWeight:'800', color:Colors.white },
  scroll: { padding:Spacing.base },
  syncBanner: { flexDirection:'row', alignItems:'center', gap:8, backgroundColor:'#E67E22', borderRadius:BorderRadius.lg, padding:Spacing.md, marginBottom:Spacing.md, ...Shadows.small },
  syncBannerTxt: { flex:1, fontSize:13, fontWeight:'700', color:'#fff' },
  finCard: { backgroundColor:Colors.primary, borderRadius:BorderRadius.xl, padding:Spacing.lg, marginBottom:Spacing.md, ...Shadows.medium },
  finLbl: { fontSize:11, color:Colors.secondaryLight, fontWeight:'700', marginBottom:12, textTransform:'uppercase', letterSpacing:1 },
  finRow: { flexDirection:'row', alignItems:'center' },
  finItem: { flex:1, alignItems:'center' },
  finItemLbl: { fontSize:11, color:Colors.secondaryLight, marginBottom:3 },
  finItemVal: { fontSize:16, fontWeight:'800' },
  finDiv: { width:1, height:32, backgroundColor:'rgba(255,255,255,0.15)' },
  statsRow: { flexDirection:'row', gap:Spacing.sm, marginBottom:Spacing.md },
  statBox: { flex:1, backgroundColor:Colors.surface, borderRadius:BorderRadius.md, padding:Spacing.md, alignItems:'center', borderTopWidth:3, ...Shadows.small },
  statN: { fontSize:22, fontWeight:'800', color:Colors.textPrimary, marginTop:4 },
  statL: { fontSize:10, color:Colors.textMuted, marginTop:1, textAlign:'center' },
  section: { marginBottom:Spacing.md },
  secHeader: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:Spacing.md },
  secTit: { fontSize:16, fontWeight:'700', color:Colors.textPrimary },
  secLink: { fontSize:13, color:Colors.secondary, fontWeight:'600' },
  lineaCard: { backgroundColor:Colors.surface, borderRadius:BorderRadius.xl, padding:Spacing.md, alignItems:'center', gap:6, borderTopWidth:3, ...Shadows.small, width:90, minHeight:80, justifyContent:'center' },
  lineaEmoji: { fontSize:26 },
  lineaNombre: { fontSize:11, fontWeight:'700', color:Colors.textPrimary, textAlign:'center' },
  tareasList: { backgroundColor:Colors.surface, borderRadius:BorderRadius.lg, overflow:'hidden', ...Shadows.small },
  tareaItem: { flexDirection:'row', alignItems:'center', gap:10, paddingHorizontal:Spacing.base, paddingVertical:12, borderBottomWidth:1, borderBottomColor:Colors.borderLight },
  tareaDot: { width:8, height:8, borderRadius:4 },
  tareaTxt: { flex:1, fontSize:14, fontWeight:'600', color:Colors.textPrimary },
  tareaHora: { fontSize:12, color:Colors.textMuted },
  modulesGrid: { flexDirection:'row', flexWrap:'wrap', gap:Spacing.sm },
  modCard: { width:'18%', minWidth:60, backgroundColor:Colors.surface, borderRadius:BorderRadius.lg, padding:Spacing.sm, alignItems:'center', borderTopWidth:3, ...Shadows.small, aspectRatio:0.85 },
  modEmoji: { fontSize:22, marginBottom:4 },
  modLbl: { fontSize:9, fontWeight:'700', color:Colors.textSecondary, textAlign:'center' },
});
