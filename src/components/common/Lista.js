// src/components/common/Lista.js
// Piezas de las pantallas de lista: buscador, filtros, tarjeta y botón de agregar.
import React from 'react';
import { FlatList, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IconoCaja } from './Icono';
import { Etiqueta } from './Detalle';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

export const Buscador = ({ value, onChange, placeholder }) => (
  <View style={styles.buscador}>
    <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
    <TextInput style={styles.buscadorTxt} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={Colors.textMuted} />
    {value ? <TouchableOpacity onPress={() => onChange('')} accessibilityLabel="Borrar búsqueda" hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}><Ionicons name="close-circle" size={19} color={Colors.textMuted} /></TouchableOpacity> : null}
  </View>
);

// filtros: [{ value, label }]. null los muestra todos
export const Filtros = ({ filtros, value, onChange, todos = 'Todos' }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.filtros}>
    {[{ value: null, label: todos }, ...filtros].map(f => (
      <TouchableOpacity key={String(f.value)} style={[styles.filtro, f.value === value && styles.filtroActivo]} onPress={() => onChange(f.value)}>
        <Text style={[styles.filtroTxt, f.value === value && { color: Colors.white }]}>{f.label}</Text>
      </TouchableOpacity>
    ))}
  </ScrollView>
);

export const Tarjeta = ({ foto, icono, titulo, detalle, nota, etiqueta, valor, valorNota, onPress }) => (
  <TouchableOpacity style={styles.tarjeta} onPress={onPress} activeOpacity={0.8}>
    {foto ? <Image source={{ uri: foto }} style={styles.foto} /> : icono ? <IconoCaja name={icono} size={50} /> : null}
    <View style={{ flex: 1 }}>
      <Text style={styles.titulo} numberOfLines={2}>{titulo}</Text>
      {detalle ? <Text style={styles.detalle} numberOfLines={2}>{detalle}</Text> : null}
      {nota ? <Text style={styles.nota} numberOfLines={1}>{nota}</Text> : null}
      {etiqueta ? <View style={{ marginTop: 6 }}><Etiqueta {...etiqueta} /></View> : null}
    </View>
    {valor ? <View style={{ alignItems: 'flex-end', maxWidth: '42%' }}><Text style={styles.valor}>{valor}</Text>{valorNota ? <Text style={styles.nota}>{valorNota}</Text> : null}</View>
      : <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />}
  </TouchableOpacity>
);

export const BotonAgregar = ({ onPress, label }) => (
  <TouchableOpacity style={styles.fab} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}><Ionicons name="add" size={30} color={Colors.white} /></TouchableOpacity>
);

// arriba: buscador y filtros. agregar: { label, onPress }
export const PantallaLista = ({ arriba, items, tarjeta, vacio, agregar }) => (
  <View style={styles.pantalla}>
    {arriba}
    <FlatList data={items} keyExtractor={x => String(x.id)} renderItem={({ item }) => tarjeta(item)} contentContainerStyle={[styles.lista, !arriba && { paddingTop: Spacing.base }]}
      showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" ListEmptyComponent={items ? vacio : null} />
    {agregar && <BotonAgregar {...agregar} />}
  </View>
);

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  buscador: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, margin: Spacing.base, marginBottom: Spacing.sm, paddingHorizontal: 14, backgroundColor: Colors.surface, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border },
  buscadorTxt: { flex: 1, fontSize: 15, color: Colors.textPrimary, paddingVertical: 10 },
  filtros: { gap: 8, paddingHorizontal: Spacing.base, paddingBottom: Spacing.sm },
  filtro: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, borderRadius: BorderRadius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  filtroActivo: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filtroTxt: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  lista: { flexGrow: 1, padding: Spacing.base, paddingTop: Spacing.sm, paddingBottom: 100, gap: Spacing.md },
  tarjeta: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.md, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  foto: { width: 56, height: 56, borderRadius: BorderRadius.md },
  titulo: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: Colors.textPrimary },
  detalle: { fontSize: 14, lineHeight: 19, color: Colors.textSecondary, marginTop: 2 },
  nota: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  valor: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, textAlign: 'right' },
  fab: { position: 'absolute', right: 20, bottom: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center', ...Shadows.medium },
});
