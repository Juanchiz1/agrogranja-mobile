// src/components/common/DateField.js
// Campo de fecha con calendario. Recibe y entrega siempre 'AAAA-MM-DD'.
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, todayISO } from '../../utils/helpers';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const iso = (anio, mes, dia) =>
  `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

// Semanas de lunes a domingo; null en los días que no son del mes
const celdasDelMes = (anio, mes) => {
  const vacias = (new Date(anio, mes, 1).getDay() + 6) % 7;
  const total = new Date(anio, mes + 1, 0).getDate();
  const celdas = [...Array(vacias).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  while (celdas.length % 7) celdas.push(null);
  return celdas;
};

export const DateField = ({ label, value, onChange, placeholder = 'Elegir fecha', opcional, compacto, style }) => {
  const [abierto, setAbierto] = useState(false);
  const [vista, setVista] = useState({ anio: 0, mes: 0 });
  const hoy = todayISO();
  const valida = /^\d{4}-\d{2}-\d{2}$/.test(value || '');

  const abrir = () => {
    const [anio, mes] = (valida ? value : hoy).split('-').map(Number);
    setVista({ anio, mes: mes - 1 });
    setAbierto(true);
  };

  const mover = (meses) => setVista(v => {
    const d = new Date(v.anio, v.mes + meses, 1);
    return { anio: d.getFullYear(), mes: d.getMonth() };
  });

  const elegir = (fecha) => { onChange(fecha); setAbierto(false); };

  return (
    <View style={[!compacto && styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity style={[styles.campo, compacto && styles.campoCompacto]} onPress={abrir} activeOpacity={0.8}
        accessibilityRole="button" accessibilityLabel={`${label || 'Fecha'}: ${valida ? formatDate(value) : 'sin elegir'}`}>
        <Text style={[styles.valor, !valida && { color: Colors.textMuted }]} numberOfLines={1}>
          {valida ? formatDate(value) : placeholder}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={Colors.textMuted} />
      </TouchableOpacity>

      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <TouchableOpacity style={styles.fondo} activeOpacity={1} onPress={() => setAbierto(false)}>
          <TouchableOpacity style={styles.hoja} activeOpacity={1} onPress={() => {}}>
            <View style={styles.anioFila}>
              <TouchableOpacity onPress={() => mover(-12)} style={styles.flecha} accessibilityLabel="Año anterior">
                <Ionicons name="play-back" size={14} color={Colors.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => mover(-1)} style={styles.flecha} accessibilityLabel="Mes anterior">
                <Ionicons name="chevron-back" size={20} color={Colors.primary} />
              </TouchableOpacity>
              <Text style={styles.mes}>{MESES[vista.mes]} {vista.anio}</Text>
              <TouchableOpacity onPress={() => mover(1)} style={styles.flecha} accessibilityLabel="Mes siguiente">
                <Ionicons name="chevron-forward" size={20} color={Colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => mover(12)} style={styles.flecha} accessibilityLabel="Año siguiente">
                <Ionicons name="play-forward" size={14} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.semana}>
              {DIAS.map((d, i) => <Text key={i} style={styles.diaSemana}>{d}</Text>)}
            </View>
            <View style={styles.semana}>
              {celdasDelMes(vista.anio, vista.mes).map((dia, i) => {
                if (!dia) return <View key={i} style={styles.celda} />;
                const fecha = iso(vista.anio, vista.mes, dia);
                const elegida = fecha === value;
                return (
                  <TouchableOpacity key={i} style={styles.celda} onPress={() => elegir(fecha)}>
                    <View style={[styles.dia, fecha === hoy && styles.diaHoy, elegida && styles.diaElegido]}>
                      <Text style={[styles.diaTxt, elegida && { color: Colors.white }]}>{dia}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.acciones}>
              {opcional && valida
                ? <TouchableOpacity onPress={() => elegir('')} style={styles.accion}><Text style={styles.accionSec}>Quitar fecha</Text></TouchableOpacity>
                : <TouchableOpacity onPress={() => setAbierto(false)} style={styles.accion}><Text style={styles.accionSec}>Cancelar</Text></TouchableOpacity>}
              <TouchableOpacity onPress={() => elegir(hoy)} style={styles.accion}><Text style={styles.accionPri}>Hoy</Text></TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { marginBottom: Spacing.md },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 },
  campo: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6,
    backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: BorderRadius.md, paddingHorizontal: 14, minHeight: 50,
  },
  campoCompacto: { minHeight: 42, paddingHorizontal: 10 },
  valor: { flex: 1, fontSize: 15, color: Colors.textPrimary },
  fondo: { flex: 1, backgroundColor: 'rgba(8,31,20,0.55)', alignItems: 'center', justifyContent: 'center', padding: Spacing.base },
  hoja: { width: '100%', maxWidth: 360, backgroundColor: Colors.surface, borderRadius: BorderRadius.xl, padding: Spacing.base, ...Shadows.large },
  anioFila: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  flecha: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  mes: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  semana: { flexDirection: 'row', flexWrap: 'wrap' },
  diaSemana: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 12, fontWeight: '600', color: Colors.textMuted, paddingVertical: 6 },
  celda: { width: `${100 / 7}%`, height: 42, alignItems: 'center', justifyContent: 'center' },
  dia: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  diaHoy: { borderWidth: 1.5, borderColor: Colors.secondary },
  diaElegido: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  diaTxt: { fontSize: 15, color: Colors.textPrimary },
  acciones: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.sm },
  accion: { paddingVertical: 10, paddingHorizontal: 14 },
  accionPri: { fontSize: 15, fontWeight: '700', color: Colors.success },
  accionSec: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
});
