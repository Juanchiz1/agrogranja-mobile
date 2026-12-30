// src/screens/MasScreen.js
import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Colors, Spacing, BorderRadius, Shadows } from '../utils/theme';

const MODULOS = [
  { label: 'Inventario',  desc: 'Insumos y herramientas', icon: '📦', color: '#2980B9', screen: 'Inventario' },
  { label: 'Tareas',      desc: 'Agenda y recordatorios', icon: '📋', color: '#16A085', screen: 'Tareas' },
  { label: 'Personas',    desc: 'Trabajadores y contactos', icon: '👥', color: '#D35400', screen: 'Personas' },
  { label: 'Cosechas',    desc: 'Registro de cosechas',   icon: '🌾', color: '#F39C12', screen: 'CosechasMas' },
  { label: 'Ingresos',    desc: 'Ventas y entradas',      icon: '💰', color: '#27AE60', screen: 'IngresosMas' },
  { label: 'Reportes',    desc: 'Análisis financiero',    icon: '📊', color: '#8E44AD', screen: 'ReportesMas' },
  { label: 'Mi perfil',   desc: 'Cuenta y finca',         icon: '⚙️', color: '#2C3E50', screen: 'Perfil' },
  { label: 'Encuesta',   desc: '¿Cómo te ha ido? · 5 min', icon: '📋', color: '#27AE60', screen: 'Encuesta' },
  { label: 'Mis líneas',  desc: 'Bovino, avícola, porcícola', icon: '🌾', color: '#16A085', screen: 'LineasMenu' },
];

export default function MasScreen({ navigation }) {
  const { usuario } = useAuth();
  const inicial = (usuario?.nombre || 'U').charAt(0).toUpperCase();

  return (
    <View style={styles.container}>
      {/* Header usuario */}
      <View style={styles.header}>
        {usuario?.foto_perfil ? (
          <Image source={{ uri: usuario.foto_perfil }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarText}>{inicial}</Text>
          </View>
        )}
        <View style={styles.headerInfo}>
          <Text style={styles.headerNombre}>{usuario?.nombre}</Text>
          <Text style={styles.headerFinca}>🌿 {usuario?.nombre_finca || 'Mi finca'}</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Perfil')} style={styles.settingsBtn}>
          <Ionicons name="settings-outline" size={22} color={Colors.secondaryLight} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Módulos</Text>
        <View style={styles.modulesGrid}>
          {MODULOS.map((m, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.card, { borderTopColor: m.color }]}
              onPress={() => navigation.navigate(m.screen)}
              activeOpacity={0.8}
            >
              <Text style={styles.cardEmoji}>{m.icon}</Text>
              <Text style={styles.cardLabel}>{m.label}</Text>
              <Text style={styles.cardDesc}>{m.desc}</Text>
              <View style={[styles.cardArrow, { backgroundColor: m.color + '15' }]}>
                <Ionicons name="arrow-forward" size={13} color={m.color} />
              </View>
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
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.primary, padding: Spacing.base, paddingTop: Spacing.lg,
  },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: Colors.secondary },
  avatarFallback: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 20, fontWeight: '800', color: Colors.white },
  headerInfo: { flex: 1 },
  headerNombre: { fontSize: 16, fontWeight: '700', color: Colors.white },
  headerFinca: { fontSize: 12, color: Colors.secondaryLight, marginTop: 1 },
  settingsBtn: { padding: 4 },
  grid: { padding: Spacing.base },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.md },
  modulesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  card: {
    width: '47%', backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing.base, borderTopWidth: 3, ...Shadows.small, minHeight: 115,
    justifyContent: 'space-between',
  },
  cardEmoji: { fontSize: 28, marginBottom: 4 },
  cardLabel: { fontSize: 14, fontWeight: '800', color: Colors.textPrimary, marginBottom: 2 },
  cardDesc: { fontSize: 11, color: Colors.textMuted, lineHeight: 15, flex: 1 },
  cardArrow: { alignSelf: 'flex-end', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
});
