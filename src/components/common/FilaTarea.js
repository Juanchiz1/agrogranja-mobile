// src/components/common/FilaTarea.js
// Una tarea con su botón para marcarla. Se usa en Inicio y en la agenda.
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ICONO_EVENTO, Icono } from './Icono';
import { fechaCercana, todayISO } from '../../utils/fechas';
import { Colors } from '../../utils/theme';

export const FilaTarea = ({ tarea: t, conFecha, onPress, onMarcar }) => {
  const atrasada = !t.completada && t.fecha < todayISO();
  const cuando = [conFecha && (atrasada ? `Atrasada, era para ${fechaCercana(t.fecha).toLowerCase().replace(/^(?=\d)/, 'el ')}` : fechaCercana(t.fecha)), t.hora?.slice(0, 5), t.responsable].filter(Boolean).join(' · ');
  return (
    <TouchableOpacity style={styles.fila} onPress={onPress} activeOpacity={0.7}>
      <TouchableOpacity style={[styles.marcar, t.completada && { backgroundColor: Colors.secondary }]} onPress={onMarcar} accessibilityRole="checkbox"
        accessibilityState={{ checked: Boolean(t.completada) }} accessibilityLabel={`Marcar ${t.titulo}`} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        {t.completada ? <Ionicons name="checkmark" size={20} color={Colors.white} /> : null}
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={[styles.titulo, t.completada && { color: Colors.textMuted, textDecorationLine: 'line-through' }]}>{t.titulo}</Text>
        {cuando ? <Text style={[styles.detalle, atrasada && { color: Colors.danger }]}>{cuando}</Text> : null}
      </View>
      {t.prioridad === 'alta' && !t.completada ? <Ionicons name="flag" size={17} color={Colors.danger} accessibilityLabel="Prioridad alta" /> : null}
      <Icono name={ICONO_EVENTO[t.tipo] || ICONO_EVENTO.otro} size={28} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
  marcar: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  detalle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
});
