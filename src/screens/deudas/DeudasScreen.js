// src/screens/deudas/DeudasScreen.js
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { Filtros, PantallaLista, Tarjeta } from '../../components/common/Lista';
import { listarDeudas } from '../../datos/deudas';
import { useDatos } from '../../hooks/useDatos';
import { formatDate, todayISO } from '../../utils/fechas';
import { formatCurrency } from '../../utils/numeros';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

const LADOS = [['me_deben', 'Me deben'], ['debo', 'Debo']];

export default function DeudasScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [lado, setLado] = useState('me_deben');
  const [pagadas, setPagadas] = useState(null);
  const [deudas] = useDatos(useCallback(() => listarDeudas(uid), [uid]));
  const total = (tipo) => (deudas || []).filter(d => d.tipo === tipo).reduce((s, d) => s + Math.max(0, d.saldo), 0);
  const delLado = (deudas || []).filter(d => d.tipo === lado);

  const tarjeta = (d) => {
    const vencida = d.saldo > 0 && d.fecha_limite && d.fecha_limite < todayISO();
    return (
      <Tarjeta icono="fiado" titulo={d.persona} detalle={d.concepto} onPress={() => navigation.navigate('DeudaDetail', { id: d.id })}
        nota={vencida ? null : d.fecha_limite && d.saldo > 0 ? `Hasta el ${formatDate(d.fecha_limite)}` : `Desde el ${formatDate(d.fecha)}`}
        etiqueta={vencida && { texto: `Venció el ${formatDate(d.fecha_limite)}`, color: Colors.danger }}
        valor={d.saldo > 0 ? formatCurrency(d.saldo) : 'Pagada'} valorNota={d.saldo > 0 && d.saldo < d.valor ? `de ${formatCurrency(d.valor)}` : null} />
    );
  };

  return (
    <PantallaLista items={deudas && delLado.filter(d => (pagadas ? d.saldo <= 0 : d.saldo > 0))} tarjeta={tarjeta}
      agregar={{ label: 'Anotar fiado', onPress: () => navigation.navigate('DeudaForm', { inicial: { tipo: lado } }) }}
      arriba={(
        <>
          <View style={styles.lados}>
            {LADOS.map(([tipo, texto]) => (
              <TouchableOpacity key={tipo} style={[styles.lado, tipo === lado && { backgroundColor: Colors.primary }]} onPress={() => { setLado(tipo); setPagadas(null); }} accessibilityRole="tab" accessibilityState={{ selected: tipo === lado }}>
                <Text style={[styles.ladoTxt, tipo === lado && { color: Colors.secondaryLight }]}>{texto}</Text>
                <Text style={[styles.ladoVal, tipo === lado && { color: Colors.white }]} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(total(tipo))}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {delLado.some(d => d.saldo <= 0) && <Filtros todos="Pendientes" filtros={[{ value: true, label: 'Pagadas' }]} value={pagadas} onChange={setPagadas} />}
        </>
      )}
      vacio={<EmptyState title={lado === 'me_deben' ? 'Nadie te debe' : 'No debes nada'} subtitle={lado === 'me_deben' ? 'Anota lo que fías para no olvidarlo.' : 'Anota lo que compres fiado o te presten.'} />} />
  );
}

const styles = StyleSheet.create({
  lados: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.base, paddingBottom: Spacing.sm },
  lado: { flex: 1, padding: Spacing.base, borderRadius: BorderRadius.lg, backgroundColor: Colors.surface, ...Shadows.small },
  ladoTxt: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  ladoVal: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginTop: 2 },
});
