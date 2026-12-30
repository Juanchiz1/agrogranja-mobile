// src/screens/MasScreen.js
import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { IconoCaja } from '../components/common/Icono';
import { Colors, Spacing, BorderRadius, Shadows } from '../utils/theme';

const SECCIONES = [
  { titulo: 'Mi finca', modulos: [
    { label: 'Líneas productivas', desc: 'Ordeños, postura, camadas y más', icono: 'barn', screen: 'LineasMenu' },
    { label: 'Inventario', desc: 'Insumos, herramientas y stock', icono: 'package-variant-closed', screen: 'Inventario' },
  ]},
  { titulo: 'Trabajo', modulos: [
    { label: 'Tareas', desc: 'Agenda y calendario', icono: 'clipboard-check-outline', screen: 'Tareas' },
    { label: 'Personas', desc: 'Trabajadores, proveedores y compradores', icono: 'account-group', screen: 'Personas' },
  ]},
  { titulo: 'Cuenta', modulos: [
    { label: 'Mi perfil', desc: 'Datos, finca y copia en la nube', icono: 'cog-outline', screen: 'Perfil' },
    { label: 'Encuesta', desc: 'Cuéntanos cómo te ha ido', icono: 'clipboard-text-outline', screen: 'Encuesta' },
  ]},
];

export default function MasScreen({ navigation }) {
  const { usuario } = useAuth();
  const inicial = (usuario?.nombre || 'U').charAt(0).toUpperCase();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.usuario} onPress={() => navigation.navigate('Perfil')} activeOpacity={0.8}>
        {usuario?.foto_perfil
          ? <Image source={{ uri: usuario.foto_perfil }} style={styles.avatar} />
          : <View style={[styles.avatar, styles.avatarLetra]}><Text style={styles.avatarTxt}>{inicial}</Text></View>}
        <View style={{ flex: 1 }}>
          <Text style={styles.nombre} numberOfLines={1}>{usuario?.nombre}</Text>
          <Text style={styles.finca} numberOfLines={1}>{usuario?.nombre_finca || 'Mi finca'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      </TouchableOpacity>

      {SECCIONES.map(({ titulo, modulos }) => (
        <View key={titulo} style={styles.seccion}>
          <Text style={styles.titulo}>{titulo}</Text>
          <View style={styles.lista}>
            {modulos.map((m, i) => (
              <TouchableOpacity key={m.screen} style={[styles.fila, i > 0 && styles.filaBorde]}
                onPress={() => navigation.navigate(m.screen)} activeOpacity={0.7}>
                <IconoCaja name={m.icono} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>{m.label}</Text>
                  <Text style={styles.desc}>{m.desc}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  contenido: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  usuario: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.base,
    backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small,
  },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarLetra: { backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 20, fontWeight: '800', color: Colors.white },
  nombre: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  finca: { fontSize: 13, color: Colors.textMuted, marginTop: 1 },
  seccion: { marginTop: Spacing.lg },
  titulo: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary, marginBottom: Spacing.sm, marginLeft: 4 },
  lista: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.md },
  filaBorde: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  label: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  desc: { fontSize: 13, color: Colors.textMuted, marginTop: 1 },
});
