// src/screens/deudas/DeudaDetailScreen.js
import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { eliminarConHistorial } from '../../database/db';
import { borrarAbono, guardarAbono, leerDeuda, listarAbonos } from '../../database/deudas';
import { Button } from '../../components/common';
import { CampoValor, FechaRapida, Interruptor } from '../../components/common/Registro';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';
import { formatCurrency, formatDate, numeroATexto, parseNumero, todayISO } from '../../utils/helpers';

export default function DeudaDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [deuda, setDeuda] = useState(null);
  const [abonos, setAbonos] = useState([]);
  const [pago, setPago] = useState(null); // { valor, fecha, enCuentas } mientras se registra
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const [d, a] = await Promise.all([leerDeuda(id), listarAbonos(id)]);
    setDeuda(d);
    setAbonos(a);
  }, [id]);
  useFocusEffect(useCallback(() => { cargar().catch(e => console.warn('[fiado]', e.message)); }, [cargar]));

  if (!deuda) return <View style={styles.pantalla} />;
  const meDeben = deuda.tipo === 'me_deben';

  const guardar = async () => {
    const valor = parseNumero(pago.valor);
    if (!(valor > 0)) { Alert.alert('Falta el valor', 'Escribe de cuánto fue el pago.'); return; }
    if (valor > deuda.saldo) { Alert.alert('Revisa el valor', `Solo faltan ${formatCurrency(deuda.saldo)}.`); return; }
    setSaving(true);
    try { await guardarAbono(deuda, { ...pago, valor }); setPago(null); await cargar(); } catch (e) {
      console.warn('[fiado]', e.message);
      Alert.alert('No se pudo guardar', 'Inténtalo de nuevo.');
    } finally { setSaving(false); }
  };
  const quitarAbono = (a) => Alert.alert('Borrar pago', `Se borrará el pago de ${formatCurrency(a.valor)}${a.ingreso_id || a.gasto_id ? ' y también saldrá de las cuentas' : ''}.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Borrar', style: 'destructive', onPress: async () => { await borrarAbono(a.id); cargar(); } },
  ]);
  const eliminar = () => Alert.alert('Borrar deuda', 'Se borra la deuda con sus pagos. Los ingresos y gastos que ya se anotaron quedan en las cuentas.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Borrar', style: 'destructive', onPress: async () => { await eliminarConHistorial('deudas', id); navigation.goBack(); } },
  ]);
  const recordar = () => Share.share({
    message: `Hola, ${deuda.persona}. Te recuerdo el saldo de ${formatCurrency(deuda.saldo)}${deuda.concepto ? ` por ${deuda.concepto.toLowerCase()}` : ''}. Gracias. ${usuario.nombre_finca || usuario.nombre}`,
  }).catch(() => {});

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.saldo}>
        <Text style={styles.saldoLbl}>{deuda.saldo <= 0 ? 'A paz y salvo' : meDeben ? `${deuda.persona} te debe` : `Le debes a ${deuda.persona}`}</Text>
        <Text style={styles.saldoVal} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(Math.max(0, deuda.saldo))}</Text>
        <View style={styles.barra}><View style={[styles.avance, { width: `${Math.min(100, Math.round((1 - deuda.saldo / deuda.valor) * 100))}%` }]} /></View>
        <Text style={styles.saldoLbl}>Pagado {formatCurrency(deuda.valor - deuda.saldo)} de {formatCurrency(deuda.valor)}</Text>
      </View>

      {deuda.saldo > 0 && !pago && (
        <View style={styles.acciones}>
          <Button title={meDeben ? 'Me pagó' : 'Le pagué'} icon="checkmark-circle-outline" onPress={() => setPago({ valor: numeroATexto(deuda.saldo), fecha: todayISO(), enCuentas: true })} style={{ flex: 1 }} />
          {meDeben && <Button title="Recordarle" variant="secondary" icon="chatbubble-outline" onPress={recordar} style={{ flex: 1 }} />}
        </View>
      )}
      {pago && (
        <View style={styles.pago}>
          <CampoValor label="¿Cuánto pagó?" value={pago.valor} onChange={valor => setPago(p => ({ ...p, valor }))} />
          <FechaRapida value={pago.fecha} onChange={fecha => setPago(p => ({ ...p, fecha }))} />
          <Interruptor titulo={meDeben ? 'Anotarlo como ingreso' : `Anotarlo como gasto en ${deuda.categoria || 'Otro'}`} detalle="Apágalo si ya estaba en tus cuentas" value={pago.enCuentas} onChange={enCuentas => setPago(p => ({ ...p, enCuentas }))} />
          <View style={styles.acciones}>
            <Button title="Cancelar" variant="secondary" onPress={() => setPago(null)} style={{ flex: 1 }} />
            <Button title="Guardar pago" loading={saving} onPress={guardar} style={{ flex: 1 }} />
          </View>
        </View>
      )}

      <View style={styles.tarjeta}>
        {[['Por', deuda.concepto], ['Desde', formatDate(deuda.fecha)], ['Hasta', deuda.fecha_limite && formatDate(deuda.fecha_limite)]].filter(([, v]) => v).map(([a, b], i) => (
          <View key={a} style={[styles.fila, i > 0 && styles.borde]}><Text style={styles.nombre}>{a}</Text><Text style={styles.dato}>{b}</Text></View>
        ))}
      </View>

      {abonos.length > 0 && (
        <>
          <Text style={styles.titulo}>Pagos</Text>
          <View style={styles.tarjeta}>
            {abonos.map((a, i) => (
              <View key={a.id} style={[styles.fila, i > 0 && styles.borde]}>
                <Text style={styles.nombre}>{formatDate(a.fecha)}</Text>
                <Text style={[styles.dato, { flex: 1 }]}>{formatCurrency(a.valor)}</Text>
                <TouchableOpacity onPress={() => quitarAbono(a)} style={styles.quitar} accessibilityLabel="Borrar pago"><Ionicons name="trash-outline" size={19} color={Colors.danger} /></TouchableOpacity>
              </View>
            ))}
          </View>
        </>
      )}
      <Button title="Editar" variant="secondary" icon="create-outline" onPress={() => navigation.navigate('DeudaForm', { deuda })} style={{ marginTop: Spacing.xl }} />
      <Button title="Borrar deuda" variant="ghost" icon="trash-outline" onPress={eliminar} textStyle={{ color: Colors.danger }} style={{ marginTop: Spacing.sm }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxxl },
  saldo: { padding: Spacing.lg, borderRadius: BorderRadius.lg, backgroundColor: Colors.primary },
  saldoLbl: { fontSize: 14, color: Colors.secondaryLight },
  saldoVal: { fontSize: 34, fontWeight: '800', color: Colors.white, marginVertical: 4 },
  barra: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden', marginVertical: 8 },
  avance: { height: 8, borderRadius: 4, backgroundColor: Colors.positivoOscuro },
  acciones: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
  pago: { marginTop: Spacing.lg },
  tarjeta: { marginTop: Spacing.lg, paddingHorizontal: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 50 },
  borde: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  nombre: { fontSize: 14, color: Colors.textMuted },
  dato: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: Colors.textPrimary, textAlign: 'right' },
  quitar: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.xl, marginBottom: -8 },
});
