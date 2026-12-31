// src/components/common/Registro.js
// Piezas para registrar rápido: valor grande, opciones con dibujo, fecha de un toque.
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from './index';
import { DateField } from './DateField';
import { Icono } from './Icono';
import { Colors, Spacing, BorderRadius } from '../../utils/theme';
import { sumarDias, todayISO } from '../../utils/fechas';
import { conMiles } from '../../utils/numeros';

export const PantallaFormulario = ({ children, pie }) => (
  <View style={styles.pantalla}>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
    {pie ? <View style={styles.pie}>{pie}</View> : null}
  </View>
);

export const CampoValor = ({ value, onChange, label = '¿Cuánto fue?', autoFocus }) => (
  <View style={styles.valorCaja}>
    <Text style={styles.valorLbl}>{label}</Text>
    <View style={styles.valorFila}>
      <Text style={styles.valorSigno}>$</Text>
      <TextInput style={styles.valorInput} value={conMiles(value)} onChangeText={v => onChange(conMiles(v))}
        keyboardType="decimal-pad" placeholder="0" placeholderTextColor={Colors.border} autoFocus={autoFocus}
        maxLength={16} accessibilityLabel={label} />
    </View>
  </View>
);

// Campo de plata de tamaño normal, con puntos de miles
export const CampoPlata = ({ value, onChange, ...otros }) => (
  <Input value={conMiles(value)} onChangeText={v => onChange(conMiles(v))} keyboardType="decimal-pad" {...otros} />
);

// opciones: [{ value, label, icono }]
export const Opciones = ({ label, opciones, value, onChange, visibles = opciones.length }) => {
  const [todas, setTodas] = useState(false);
  const cortas = opciones.slice(0, visibles);
  // La elegida siempre se ve, aunque esté en la parte oculta
  const elegida = opciones.find(o => o.value === value);
  const lista = todas || opciones.length <= visibles + 1 ? opciones
    : elegida && !cortas.includes(elegida) ? [...cortas.slice(0, -1), elegida] : cortas;

  return (
    <View style={styles.bloque}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.opciones}>
        {lista.map(o => {
          const activa = o.value === value;
          return (
            <TouchableOpacity key={String(o.value)} style={[styles.opcion, activa && styles.opcionActiva]} onPress={() => onChange(o.value)}
              activeOpacity={0.7} accessibilityRole="radio" accessibilityState={{ checked: activa }}>
              <Icono name={o.icono} size={30} />
              <Text style={[styles.opcionTxt, activa && styles.opcionTxtActiva]} numberOfLines={2}>{o.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {lista.length < opciones.length && (
        <TouchableOpacity style={styles.verMas} onPress={() => setTodas(true)}>
          <Text style={styles.verMasTxt}>Ver las {opciones.length} opciones</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export const Chips = ({ label, opciones, value, onChange }) => (
  <View style={styles.bloque}>
    {label ? <Text style={styles.label}>{label}</Text> : null}
    <View style={styles.chips}>
      {opciones.map(o => (
        <TouchableOpacity key={String(o.value)} style={[styles.chip, o.value === value && styles.chipActivo]} onPress={() => onChange(o.value)}>
          <Text style={[styles.chipTxt, o.value === value && styles.chipTxtActivo]} numberOfLines={1}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

export const FechaRapida = ({ label = '¿Cuándo?', value, onChange }) => {
  const hoy = todayISO();
  const ayer = sumarDias(hoy, -1);
  const otra = value !== hoy && value !== ayer;
  return (
    <View style={styles.bloque}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {[[hoy, 'Hoy'], [ayer, 'Ayer']].map(([f, texto]) => (
          <TouchableOpacity key={f} style={[styles.chip, value === f && styles.chipActivo]} onPress={() => onChange(f)}>
            <Text style={[styles.chipTxt, value === f && styles.chipTxtActivo]}>{texto}</Text>
          </TouchableOpacity>
        ))}
        <DateField value={otra ? value : ''} onChange={onChange} placeholder="Otra fecha" compacto style={{ flex: 1, minWidth: 130 }} />
      </View>
    </View>
  );
};

export const MasDetalles = ({ children, abierto: inicial = false, texto = 'Agregar más detalles' }) => {
  const [abierto, setAbierto] = useState(inicial);
  return (
    <View>
      <TouchableOpacity style={styles.mas} onPress={() => setAbierto(v => !v)} accessibilityState={{ expanded: abierto }}>
        <Ionicons name={abierto ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.secondary} />
        <Text style={styles.verMasTxt}>{abierto ? 'Ocultar detalles' : texto}</Text>
      </TouchableOpacity>
      {abierto ? children : null}
    </View>
  );
};

export const Interruptor = ({ titulo, detalle, value, onChange }) => (
  <TouchableOpacity style={styles.interruptor} onPress={() => onChange(!value)} activeOpacity={0.8}>
    <View style={{ flex: 1 }}>
      <Text style={styles.intTit}>{titulo}</Text>
      {detalle ? <Text style={styles.intDet}>{detalle}</Text> : null}
    </View>
    <Switch value={value} onValueChange={onChange} trackColor={{ false: Colors.border, true: Colors.secondary }} thumbColor={Colors.white} />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  pie: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  bloque: { marginBottom: Spacing.lg },
  label: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary, marginBottom: 8 },
  valorCaja: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.base, marginBottom: Spacing.lg },
  valorLbl: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  valorFila: { flexDirection: 'row', alignItems: 'center' },
  valorSigno: { fontSize: 30, fontWeight: '700', color: Colors.textMuted, marginRight: 6 },
  valorInput: { flex: 1, minWidth: 0, fontSize: 38, fontWeight: '800', color: Colors.textPrimary, paddingVertical: 6 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  opcion: {
    width: '31.33%', margin: '1%', minHeight: 84, alignItems: 'center', justifyContent: 'center', gap: 5, padding: 5,
    backgroundColor: Colors.surface, borderRadius: BorderRadius.md, borderWidth: 2, borderColor: Colors.surface,
  },
  opcionActiva: { borderColor: Colors.secondary, backgroundColor: Colors.surfaceAlt },
  opcionTxt: { fontSize: 13, lineHeight: 16, textAlign: 'center', color: Colors.textSecondary, fontWeight: '600' },
  opcionTxtActiva: { color: Colors.textPrimary },
  verMas: { paddingVertical: 10, alignSelf: 'flex-start' },
  verMasTxt: { fontSize: 14, fontWeight: '600', color: Colors.secondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, maxWidth: '100%', justifyContent: 'center', paddingHorizontal: 16, borderRadius: BorderRadius.md, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border },
  chipActivo: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  chipTxtActivo: { color: Colors.white },
  mas: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, marginBottom: Spacing.sm },
  interruptor: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: BorderRadius.md, padding: Spacing.md, marginBottom: Spacing.md },
  intTit: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  intDet: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
});
