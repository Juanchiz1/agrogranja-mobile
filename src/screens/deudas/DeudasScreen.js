// src/screens/deudas/DeudasScreen.js
import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { listarDeudas } from '../../database/deudas';
import { EmptyState } from '../../components/common';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';
import { formatCurrency, formatDate, todayISO } from '../../utils/helpers';

const LADOS = [['me_deben', 'Me deben'], ['debo', 'Debo']];

export default function DeudasScreen({ navigation }) {
  const { usuario } = useAuth();
  const [lado, setLado] = useState('me_deben');
  const [deudas, setDeudas] = useState([]);
  const [pagadas, setPagadas] = useState(false);
  useFocusEffect(useCallback(() => { listarDeudas(usuario.id).then(setDeudas).catch(e => console.warn('[fiados]', e.message)); }, [usuario.id]));

  const total = (tipo) => deudas.filter(d => d.tipo === tipo).reduce((s, d) => s + Math.max(0, d.saldo), 0);
  const delLado = deudas.filter(d => d.tipo === lado);
  const lista = delLado.filter(d => (pagadas ? d.saldo <= 0 : d.saldo > 0));
  const hayPagadas = delLado.some(d => d.saldo <= 0);

  return (
    <View style={styles.pantalla}>
      <View style={styles.lados}>
        {LADOS.map(([tipo, texto]) => {
          const activo = tipo === lado;
          return (
            <TouchableOpacity key={tipo} style={[styles.lado, activo && styles.ladoActivo]} onPress={() => { setLado(tipo); setPagadas(false); }} accessibilityRole="tab" accessibilityState={{ selected: activo }}>
              <Text style={[styles.ladoTxt, activo && { color: Colors.secondaryLight }]}>{texto}</Text>
              <Text style={[styles.ladoVal, activo && { color: Colors.white }]} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(total(tipo))}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <FlatList data={lista} keyExtractor={d => String(d.id)} contentContainerStyle={styles.lista}
        renderItem={({ item: d }) => {
          const vencida = d.saldo > 0 && d.fecha_limite && d.fecha_limite < todayISO();
          return (
            <TouchableOpacity style={styles.tarjeta} onPress={() => navigation.navigate('DeudaDetail', { id: d.id })} activeOpacity={0.7}>
              <View style={{ flex: 1 }}>
                <Text style={styles.persona} numberOfLines={1}>{d.persona}</Text>
                {d.concepto ? <Text style={styles.detalle} numberOfLines={1}>{d.concepto}</Text> : null}
                <Text style={[styles.detalle, vencida && { color: Colors.danger, fontWeight: '700' }]}>
                  {vencida ? `Venció el ${formatDate(d.fecha_limite)}` : d.fecha_limite && d.saldo > 0 ? `Hasta el ${formatDate(d.fecha_limite)}` : `Desde el ${formatDate(d.fecha)}`}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.saldo}>{d.saldo > 0 ? formatCurrency(d.saldo) : 'Pagada'}</Text>
                {d.saldo > 0 && d.saldo < d.valor && <Text style={styles.detalle}>de {formatCurrency(d.valor)}</Text>}
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<EmptyState icon="people-outline" title={lado === 'me_deben' ? 'Nadie te debe' : 'No debes nada'} subtitle={lado === 'me_deben' ? 'Anota lo que fías para no olvidarlo.' : 'Anota lo que compres fiado o te presten.'} />}
        ListFooterComponent={hayPagadas ? <TouchableOpacity style={styles.pagadas} onPress={() => setPagadas(v => !v)}><Text style={styles.pagadasTxt}>{pagadas ? 'Ver las pendientes' : 'Ver las pagadas'}</Text></TouchableOpacity> : null} />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('DeudaForm', { inicial: { tipo: lado } })} accessibilityLabel="Anotar fiado">
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  lados: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.base, paddingBottom: 4 },
  lado: { flex: 1, padding: Spacing.base, borderRadius: BorderRadius.lg, backgroundColor: Colors.surface, ...Shadows.small },
  ladoActivo: { backgroundColor: Colors.primary },
  ladoTxt: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  ladoVal: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginTop: 2 },
  lista: { padding: Spacing.base, paddingBottom: 100, gap: Spacing.md, flexGrow: 1 },
  tarjeta: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  persona: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  detalle: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  saldo: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  pagadas: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
  pagadasTxt: { fontSize: 14, fontWeight: '600', color: Colors.secondary },
  fab: { position: 'absolute', right: 20, bottom: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center', ...Shadows.medium },
});
