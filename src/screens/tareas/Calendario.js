// src/screens/tareas/Calendario.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { diasEntre, nombreMes, primerDiaDelMes, sumarDias, todayISO } from '../../utils/fechas';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

// Días del mes con los espacios vacíos del comienzo. La semana empieza el lunes
const semanas = (primero) => {
  const [a, m] = primero.split('-').map(Number);
  const vacios = (new Date(a, m - 1, 1).getDay() + 6) % 7;
  const total = diasEntre(primero, primerDiaDelMes(primero, 1));
  return [...Array(vacios).fill(null), ...Array.from({ length: total }, (_, i) => sumarDias(primero, i))];
};

// marcados: { 'AAAA-MM-DD': cuántas tareas }
export const Calendario = ({ mes, onMes, dia, onDia, marcados }) => {
  const hoy = todayISO();
  return (
    <View style={styles.tarjeta}>
      <View style={styles.top}>
        <TouchableOpacity style={styles.flecha} onPress={() => onMes(primerDiaDelMes(mes, -1))} accessibilityLabel="Mes anterior"><Ionicons name="chevron-back" size={22} color={Colors.textPrimary} /></TouchableOpacity>
        <Text style={styles.mes}>{nombreMes(mes)} {mes.slice(0, 4)}</Text>
        <TouchableOpacity style={styles.flecha} onPress={() => onMes(primerDiaDelMes(mes, 1))} accessibilityLabel="Mes siguiente"><Ionicons name="chevron-forward" size={22} color={Colors.textPrimary} /></TouchableOpacity>
      </View>
      <View style={styles.grilla}>
        {DIAS.map((d, i) => <Text key={i} style={[styles.celda, styles.inicial]}>{d}</Text>)}
        {semanas(mes).map((f, i) => (f ? (
          <TouchableOpacity key={f} style={styles.celda} onPress={() => onDia(f)} accessibilityLabel={`${Number(f.slice(8))} de ${nombreMes(f)}`} accessibilityState={{ selected: f === dia }}>
            <View style={[styles.dia, f === hoy && styles.hoy, f === dia && styles.elegido]}>
              <Text style={[styles.numero, f === dia && { color: Colors.white }]}>{Number(f.slice(8))}</Text>
              {marcados[f] ? <View style={[styles.marca, f === dia && { backgroundColor: Colors.accentLight }]} /> : null}
            </View>
          </TouchableOpacity>
        ) : <View key={i} style={styles.celda} />))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tarjeta: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.sm, ...Shadows.small },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flecha: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  mes: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, textTransform: 'capitalize' },
  grilla: { flexDirection: 'row', flexWrap: 'wrap' },
  celda: { width: '14.28%', height: 46, alignItems: 'center', justifyContent: 'center' },
  inicial: { height: 26, fontSize: 13, fontWeight: '600', color: Colors.textMuted, textAlign: 'center' },
  dia: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  hoy: { borderWidth: 2, borderColor: Colors.secondary },
  elegido: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  numero: { fontSize: 15, color: Colors.textPrimary },
  marca: { position: 'absolute', bottom: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.accent },
});
