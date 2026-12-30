// src/screens/inventario/InventarioDetailScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, dbQuery, dbRun, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, Button, Input, SelectField } from '../../components/common';
import { DateField } from '../../components/common/DateField';
import { Icono, ICONO_CATEGORIA } from '../../components/common/Icono';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate, formatNumber, todayISO, nowISO, parseNumero } from '../../utils/helpers';

const MOVIMIENTO = {
  entrada: { label: 'Entrada', icono: 'arrow-up',   color: Colors.success, signo: '+' },
  salida:  { label: 'Salida',  icono: 'arrow-down', color: Colors.danger,  signo: '-' },
  ajuste:  { label: 'Ajuste',  icono: 'sync',       color: Colors.info,    signo: '= ' },
};

export default function InventarioDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [item, setItem] = useState(null);
  const [movimientos, setMovimientos] = useState([]);
  const [showMov, setShowMov] = useState(false);
  const [movForm, setMovForm] = useState({ tipo: 'salida', cantidad: '', motivo: '', fecha: todayISO() });

  useFocusEffect(useCallback(() => { loadData(); }, [id]));

  const loadData = async () => {
    const i = await dbGet('SELECT * FROM inventario WHERE id=?', [id]);
    setItem(i);
    const m = await dbQuery('SELECT * FROM inventario_movimientos WHERE inventario_id=? ORDER BY fecha DESC, creado_en DESC LIMIT 15', [id]);
    setMovimientos(m);
  };

  const guardarMovimiento = async () => {
    const cant = parseNumero(movForm.cantidad);
    if (cant === null || cant < 0 || (cant === 0 && movForm.tipo !== 'ajuste')) {
      Alert.alert('Cantidad no válida', 'Escribe una cantidad mayor que cero.');
      return;
    }
    if (movForm.tipo === 'salida' && cant > item.cantidad_actual) {
      Alert.alert('Stock insuficiente', `Solo quedan ${formatNumber(item.cantidad_actual)} ${item.unidad}.`);
      return;
    }
    // Un ajuste fija la cantidad contada; entrada y salida la modifican
    const nuevaCantidad = movForm.tipo === 'ajuste' ? cant
      : movForm.tipo === 'entrada' ? item.cantidad_actual + cant
      : item.cantidad_actual - cant;

    await insertRecord('inventario_movimientos', {
      inventario_id: id, usuario_id: usuario.id,
      tipo: movForm.tipo, cantidad: cant, motivo: movForm.motivo || null,
      fecha: movForm.fecha, pendiente_sync: 1, creado_en: nowISO(),
    });
    await dbRun('UPDATE inventario SET cantidad_actual=?, pendiente_sync=1, actualizado_en=? WHERE id=?',
      [nuevaCantidad, nowISO(), id]);
    setMovForm({ tipo: 'salida', cantidad: '', motivo: '', fecha: todayISO() });
    setShowMov(false);
    loadData();
  };

  if (!item) return null;
  const stockBajo = item.stock_minimo > 0 && item.cantidad_actual <= item.stock_minimo;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.banner, { backgroundColor: Colors.primaryLight }]}>
        <Icono name={ICONO_CATEGORIA[item.categoria]} size={52} color={Colors.white} />
        <Text style={styles.bannerNombre}>{item.nombre}</Text>
        <Text style={styles.bannerCat}>{item.categoria}</Text>
      </View>

      <View style={styles.content}>
        {stockBajo && (
          <View style={styles.alertBox}>
            <Ionicons name="warning" size={18} color={Colors.danger} />
            <Text style={styles.alertText}>Stock bajo — Quedan {formatNumber(item.cantidad_actual)} {item.unidad}</Text>
          </View>
        )}

        <View style={styles.infoGrid}>
          {[
            { l: 'Stock actual', v: `${formatNumber(item.cantidad_actual)} ${item.unidad}`, i: 'cube-outline' },
            { l: 'Stock mínimo', v: `${formatNumber(item.stock_minimo)} ${item.unidad}`, i: 'alert-circle-outline' },
            { l: 'Precio unitario', v: item.precio_unitario ? formatCurrency(item.precio_unitario) : '—', i: 'cash-outline' },
            { l: 'Proveedor', v: item.proveedor || '—', i: 'person-outline' },
            { l: 'Ubicación', v: item.ubicacion || '—', i: 'location-outline' },
            { l: 'Vence', v: item.fecha_vencimiento ? formatDate(item.fecha_vencimiento) : '—', i: 'calendar-outline' },
          ].map((x, i) => (
            <View key={i} style={styles.infoItem}>
              <Ionicons name={x.i} size={15} color={Colors.textMuted} />
              <View><Text style={styles.infoLabel}>{x.l}</Text><Text style={styles.infoValue}>{x.v}</Text></View>
            </View>
          ))}
        </View>

        {item.notas ? <Card><Text style={styles.notas}>{item.notas}</Text></Card> : null}

        <View style={styles.actions}>
          <Button title="Editar" icon="pencil-outline" variant="outline" style={{ flex: 1 }}
            onPress={() => navigation.navigate('InventarioForm', { id })} />
          <Button title="Movimiento" icon="swap-horizontal" style={{ flex: 1 }}
            onPress={() => setShowMov(!showMov)} />
        </View>

        {showMov && (
          <Card>
            <Text style={styles.movTitle}>Registrar movimiento</Text>
            <SelectField label="Tipo" value={movForm.tipo}
              options={[{ value: 'entrada', label: 'Entrada' }, { value: 'salida', label: 'Salida' }, { value: 'ajuste', label: 'Ajuste por conteo' }]}
              onSelect={v => setMovForm(f => ({ ...f, tipo: v }))} />
            <Input label={movForm.tipo === 'ajuste' ? `Cantidad contada (${item.unidad})` : `Cantidad (${item.unidad})`} value={movForm.cantidad}
              onChangeText={v => setMovForm(f => ({ ...f, cantidad: v }))} keyboardType="decimal-pad" />
            <Input label="Motivo" value={movForm.motivo} onChangeText={v => setMovForm(f => ({ ...f, motivo: v }))} placeholder="Ej: Aplicación lote 1" />
            <DateField label="Fecha" value={movForm.fecha} onChange={v => setMovForm(f => ({ ...f, fecha: v }))} />
            <Button title="Guardar movimiento" onPress={guardarMovimiento} size="sm" />
          </Card>
        )}

        <Text style={styles.sectionTitle}>Historial de movimientos</Text>
        {movimientos.length === 0 && <Text style={styles.movMotivo}>Aún no hay movimientos.</Text>}
        {movimientos.map(m => {
          const mov = MOVIMIENTO[m.tipo] || MOVIMIENTO.ajuste;
          return (
          <View key={m.id} style={styles.movItem}>
            <View style={[styles.movIcon, { backgroundColor: mov.color + '18' }]}>
              <Ionicons name={mov.icono} size={16} color={mov.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.movTipo}>{mov.label}</Text>
              {m.motivo && <Text style={styles.movMotivo}>{m.motivo}</Text>}
              <Text style={styles.movFecha}>{formatDate(m.fecha)}</Text>
            </View>
            <Text style={[styles.movCant, { color: mov.color }]}>
              {mov.signo}{formatNumber(m.cantidad)} {item.unidad}
            </Text>
          </View>
          );
        })}
        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  banner: { padding: Spacing.xl, alignItems: 'center', paddingTop: Spacing.xxl, paddingBottom: Spacing.xxl },
  bannerEmoji: { fontSize: 48, marginBottom: 8 },
  bannerNombre: { fontSize: 20, fontWeight: '800', color: Colors.white, textAlign: 'center' },
  bannerCat: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  content: { padding: Spacing.base },
  alertBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.danger + '12', borderRadius: BorderRadius.md, padding: Spacing.md, marginBottom: Spacing.md, borderLeftWidth: 3, borderLeftColor: Colors.danger },
  alertText: { fontSize: 13, color: Colors.danger, fontWeight: '600' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.md },
  infoItem: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', width: '47%', backgroundColor: Colors.surface, borderRadius: BorderRadius.md, padding: Spacing.md, ...Shadows.small },
  infoLabel: { fontSize: 11, color: Colors.textMuted },
  infoValue: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  notas: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  movTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.lg, marginBottom: Spacing.md },
  movItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  movIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  movTipo: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary, textTransform: 'capitalize' },
  movMotivo: { fontSize: 12, color: Colors.textSecondary },
  movFecha: { fontSize: 12, color: Colors.textMuted },
  movCant: { fontSize: 14, fontWeight: '800' },
});
