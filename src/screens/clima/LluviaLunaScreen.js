// src/screens/clima/LluviaLunaScreen.js
import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { dbQuery, deleteRecord, insertRecord } from '../../database/db';
import { Button, Input } from '../../components/common';
import { FechaRapida } from '../../components/common/Registro';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';
import { costumbreLunar, lunaDe, proximasFases } from '../../utils/luna';
import { fechaCercana, formatNumber, nombreMes, nowISO, parseNumero, primerDiaDelMes, todayISO } from '../../utils/helpers';

const MESES = 6;

// Parte iluminada: medio círculo más media elipse. En el trópico se ve casi igual que en el norte
const DibujoLuna = ({ iluminada, creciente, size = 84 }) => {
  const r = 40;
  const ancho = Math.abs(1 - 2 * iluminada) * r;
  const lado = creciente ? 1 : 0;
  const curva = iluminada > 0.5 ? lado : 1 - lado;
  return (
    <Svg width={size} height={size} viewBox="0 0 84 84">
      <Circle cx={42} cy={42} r={r} fill="#24503A" />
      <Path d={`M42 2A${r} ${r} 0 0 ${lado} 42 82A${ancho} ${r} 0 0 ${curva} 42 2Z`} fill="#FBE9B7" />
    </Svg>
  );
};

const diaMes = (d) => `${d.getDate()} de ${nombreMes(`2000-${String(d.getMonth() + 1).padStart(2, '0')}`)}`;

export default function LluviaLunaScreen() {
  const { usuario } = useAuth();
  const [lluvias, setLluvias] = useState([]);
  const [form, setForm] = useState({ mm: '', fecha: todayISO() });
  const luna = lunaDe();
  const hoy = todayISO();
  const inicio = primerDiaDelMes(hoy, -(MESES - 1));

  const cargar = useCallback(() => dbQuery('SELECT * FROM lluvias WHERE usuario_id=? AND fecha>=? ORDER BY fecha DESC, id DESC', [usuario.id, inicio])
    .then(setLluvias).catch(e => console.warn('[lluvia]', e.message)), [usuario.id, inicio]);
  useFocusEffect(useCallback(() => { cargar(); }, [cargar]));

  const guardar = async () => {
    const mm = parseNumero(form.mm);
    if (!(mm > 0)) { Alert.alert('Faltan los milímetros', 'Escribe lo que marcó el pluviómetro.'); return; }
    if (mm > 500) { Alert.alert('Revisa el número', 'Más de 500 mm en un día es muy raro.'); return; }
    await insertRecord('lluvias', { usuario_id: usuario.id, mm, fecha: form.fecha, creado_en: nowISO() });
    setForm({ mm: '', fecha: todayISO() });
    cargar();
  };
  const quitar = (l) => Alert.alert('Borrar lluvia', `${formatNumber(l.mm)} mm, ${fechaCercana(l.fecha).toLowerCase()}.`, [
    { text: 'Cancelar', style: 'cancel' }, { text: 'Borrar', style: 'destructive', onPress: async () => { await deleteRecord('lluvias', l.id); cargar(); } },
  ]);

  const meses = Array.from({ length: MESES }, (_, i) => {
    const mes = primerDiaDelMes(inicio, i).slice(0, 7);
    return { mes, total: lluvias.filter(l => l.fecha.startsWith(mes)).reduce((s, l) => s + l.mm, 0) };
  });
  const maximo = Math.max(...meses.map(m => m.total), 1);

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.luna}>
        <DibujoLuna iluminada={luna.iluminada} creciente={luna.creciente} />
        <View style={{ flex: 1 }}>
          <Text style={styles.lunaTit}>{luna.nombre}</Text>
          <Text style={styles.lunaTxt}>{costumbreLunar(luna.creciente)}</Text>
        </View>
      </View>
      <View style={styles.fases}>
        {proximasFases(new Date(), 4).map(f => (
          <View key={f.nombre} style={styles.fase}>
            <DibujoLuna size={30} iluminada={[0, 0.5, 1, 0.5][f.fase]} creciente={f.fase < 2} />
            <Text style={styles.faseNombre}>{f.nombre.replace('Cuarto ', '').replace('Luna ', '')}</Text>
            <Text style={styles.faseFecha}>{diaMes(f.fecha).replace(/ de (\w{3})\w*/, ' $1')}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.nota}>Son costumbres del campo. Guíate también por el agrónomo y el estado del tiempo.</Text>

      <Text style={styles.titulo}>Anotar lluvia</Text>
      <View style={styles.tarjeta}>
        <Input label="Milímetros" value={form.mm} onChangeText={mm => setForm(f => ({ ...f, mm }))} keyboardType="decimal-pad" placeholder="Ej: 20" />
        <FechaRapida value={form.fecha} onChange={fecha => setForm(f => ({ ...f, fecha }))} />
        <Button title="Guardar lluvia" onPress={guardar} />
      </View>

      {lluvias.length > 0 && (
        <>
          <Text style={styles.titulo}>Lluvia por mes</Text>
          <View style={[styles.tarjeta, styles.barras]}>
            {meses.map(m => (
              <View key={m.mes} style={styles.columna}>
                <Text style={styles.barraVal}>{m.total ? formatNumber(m.total, 0) : ''}</Text>
                <View style={[styles.barra, { height: Math.max(2, (m.total / maximo) * 100) }]} />
                <Text style={styles.barraMes}>{nombreMes(m.mes).slice(0, 3)}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.titulo}>Últimas lluvias</Text>
          <View style={[styles.tarjeta, { paddingVertical: 0 }]}>
            {lluvias.slice(0, 10).map((l, i) => (
              <View key={l.id} style={[styles.fila, i > 0 && styles.borde]}>
                <Text style={styles.filaFecha}>{fechaCercana(l.fecha)}</Text>
                <Text style={styles.filaMm}>{formatNumber(l.mm, 1)} mm</Text>
                <TouchableOpacity onPress={() => quitar(l)} style={styles.quitar} accessibilityLabel="Borrar lluvia"><Ionicons name="trash-outline" size={19} color={Colors.danger} /></TouchableOpacity>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxxl },
  luna: { flexDirection: 'row', alignItems: 'center', gap: Spacing.base, padding: Spacing.lg, borderRadius: BorderRadius.lg, backgroundColor: Colors.primary },
  lunaTit: { fontSize: 21, fontWeight: '800', color: Colors.white },
  lunaTxt: { fontSize: 15, lineHeight: 21, color: Colors.secondaryLight, marginTop: 4 },
  fases: { flexDirection: 'row', marginTop: Spacing.md, paddingVertical: Spacing.md, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  fase: { flex: 1, alignItems: 'center', gap: 3 },
  faseNombre: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  faseFecha: { fontSize: 13, color: Colors.textMuted },
  nota: { fontSize: 13, lineHeight: 19, color: Colors.textMuted, marginTop: Spacing.sm },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.xl, marginBottom: Spacing.sm },
  tarjeta: { padding: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  barras: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  columna: { flex: 1, alignItems: 'center' },
  barra: { alignSelf: 'stretch', maxWidth: 40, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: '#3B7EA1' },
  barraVal: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
  barraMes: { fontSize: 13, color: Colors.textMuted, marginTop: 6 },
  fila: { flexDirection: 'row', alignItems: 'center', minHeight: 50 },
  borde: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  filaFecha: { flex: 1, fontSize: 15, color: Colors.textPrimary },
  filaMm: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  quitar: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
});
