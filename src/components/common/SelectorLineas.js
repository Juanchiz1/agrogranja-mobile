// src/components/common/SelectorLineas.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Icono, ICONO_LINEA } from './Icono';
import { LINEAS } from '../../database/esquema';
import { Colors, BorderRadius } from '../../utils/theme';

export const SelectorLineas = ({ elegidas, onToggle }) => (
  <View style={styles.grilla}>
    {LINEAS.map(([codigo, nombre]) => {
      const activa = elegidas.includes(codigo);
      return (
        <TouchableOpacity key={codigo} style={[styles.linea, activa && styles.lineaActiva]} onPress={() => onToggle(codigo)}
          activeOpacity={0.7} accessibilityRole="checkbox" accessibilityState={{ checked: activa }}>
          <Icono name={ICONO_LINEA[codigo]} size={40} />
          <Text style={styles.nombre}>{nombre}</Text>
          {activa && <Ionicons name="checkmark-circle" size={20} color={Colors.secondary} style={styles.marca} />}
        </TouchableOpacity>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  grilla: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  linea: {
    width: '31.33%', margin: '1%', minHeight: 108, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 8,
    backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, borderWidth: 2, borderColor: Colors.borderLight,
  },
  lineaActiva: { borderColor: Colors.secondary, backgroundColor: Colors.surfaceAlt },
  nombre: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary, textAlign: 'center' },
  marca: { position: 'absolute', top: 5, right: 5 },
});
