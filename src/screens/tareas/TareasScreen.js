// src/screens/tareas/TareasScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  ScrollView, FlatList, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbRun } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, prioridadColor, tipoTareaLabel, nowISO, todayISO } from '../../utils/helpers';

const DIAS = ['D','L','M','M','J','V','S'];
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
               'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const PC = { alta: '#E74C3C', media: '#F39C12', baja: '#27AE60' };

export default function TareasScreen({ navigation }) {
  const { usuario } = useAuth();
  const isMounted = useRef(true);
  const [tareas, setTareas] = useState([]);
  const [filtro, setFiltro] = useState('pendiente');
  const [vista, setVista] = useState('lista');
  const [cargando, setCargando] = useState(false);

  // Estado calendario completamente local - sin hooks externos
  const ahora = new Date();
  const [calAño, setCalAño] = useState(ahora.getFullYear());
  const [calMes, setCalMes] = useState(ahora.getMonth());
  const [diaSel, setDiaSel] = useState(todayISO());

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  // Cargar cuando la pantalla recibe foco - sin useFocusEffect
  useEffect(() => {
    cargar();
  }, [filtro, usuario?.id]);

  // Reload cuando se vuelve a esta tab via navigation listener
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => { cargar(); });
    return unsub;
  }, [navigation, filtro, usuario?.id]);

  const cargar = async () => {
    if (!usuario || cargando) return;
    setCargando(true);
    try {
      let q = 'SELECT * FROM tareas WHERE usuario_id=?';
      const p = [usuario.id];
      if (filtro === 'pendiente') q += ' AND completada=0';
      else if (filtro === 'completada') q += ' AND completada=1';
      q += ' ORDER BY fecha ASC, prioridad DESC';
      const data = await dbQuery(q, p);
      if (isMounted.current) setTareas(Array.isArray(data) ? data : []);
    } catch (err) {
      if (isMounted.current) setTareas([]);
    } finally {
      if (isMounted.current) setCargando(false);
    }
  };

  const completar = async (id, actual) => {
    const nuevo = actual === 0 ? 1 : 0;
    await dbRun(
      'UPDATE tareas SET completada=?,fecha_completada=?,actualizado_en=? WHERE id=?',
      [nuevo, nuevo === 1 ? nowISO() : null, nowISO(), id]
    );
    cargar();
  };

  const eliminar = (id) => Alert.alert('Eliminar tarea', '¿Confirmar eliminación?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => {
      await dbRun('DELETE FROM tareas WHERE id=?', [id]);
      cargar();
    }},
  ]);

  const hoy = todayISO();

  // ── Calendario ────────────────────────────────────
  const mesAnterior = () => {
    if (calMes === 0) { setCalAño(y => y - 1); setCalMes(11); }
    else setCalMes(m => m - 1);
  };
  const mesSiguiente = () => {
    if (calMes === 11) { setCalAño(y => y + 1); setCalMes(0); }
    else setCalMes(m => m + 1);
  };

  const getDias = () => {
    const inicio = new Date(calAño, calMes, 1).getDay();
    const total = new Date(calAño, calMes + 1, 0).getDate();
    const arr = Array(inicio).fill(null);
    for (let d = 1; d <= total; d++) arr.push(d);
    return arr;
  };

  const toFecha = (dia) => {
    if (!dia) return '';
    return `${calAño}-${String(calMes + 1).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
  };

  const tareasEnDia = (dia) => {
    const f = toFecha(dia);
    return tareas.filter(t => t.fecha === f);
  };

  const tareasDiaSel = tareas.filter(t => t.fecha === diaSel);

  // ── Componente tarjeta ───────────────────────────
  const Tarjeta = ({ item }) => {
    const pc = PC[item.prioridad] || Colors.primary;
    const vencida = !item.completada && item.fecha < hoy;
    const esHoy = item.fecha === hoy;
    return (
      <View style={[s.card, item.completada && s.cardDone, vencida && s.cardVenc]}>
        <TouchableOpacity style={s.chk} onPress={() => completar(item.id, item.completada)}>
          <View style={[s.chkBox, item.completada && s.chkDone]}>
            {item.completada ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={s.body}
          onPress={() => navigation.navigate('TareaForm', { tarea: item })}
          activeOpacity={0.7}>
          <View style={s.row}>
            <Text style={[s.titulo, item.completada && s.done]} numberOfLines={1}>{item.titulo}</Text>
            <View style={[s.pbadge, { backgroundColor: pc + '22' }]}>
              <Text style={[s.ptxt, { color: pc }]}>{item.prioridad}</Text>
            </View>
          </View>
          <View style={s.meta}>
            <Text style={s.tipo}>{tipoTareaLabel[item.tipo] || item.tipo}</Text>
            {esHoy && !item.completada && (
              <View style={s.hoyBadge}><Text style={s.hoyTxt}>Hoy</Text></View>
            )}
            {vencida && (
              <View style={s.vencBadge}><Text style={s.vencTxt}>Vencida</Text></View>
            )}
            <Text style={[s.fecha, vencida && { color: '#E74C3C' }]}>
              {formatDate(item.fecha)}{item.hora ? ' · ' + item.hora.slice(0,5) : ''}
            </Text>
          </View>
          {item.responsable ? <Text style={s.resp}>👤 {item.responsable}</Text> : null}
        </TouchableOpacity>
        <TouchableOpacity style={s.del} onPress={() => eliminar(item.id)}>
          <Ionicons name="trash-outline" size={16} color="#E74C3C" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.tabs}>
          {[['pendiente','Pendientes'],['completada','Completadas'],['todas','Todas']].map(([k,l]) => (
            <TouchableOpacity key={k}
              style={[s.tab, filtro === k && s.tabActive]}
              onPress={() => setFiltro(k)}>
              <Text style={[s.tabTxt, filtro === k && s.tabActive2]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={[s.calBtn, vista === 'calendario' && s.calBtnActive]}
          onPress={() => setVista(v => v === 'lista' ? 'calendario' : 'lista')}>
          <Ionicons
            name={vista === 'calendario' ? 'list' : 'calendar-outline'}
            size={20}
            color={vista === 'calendario' ? '#fff' : Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Vista lista */}
      {vista === 'lista' && (
        <FlatList
          data={tareas}
          keyExtractor={item => String(item.id)}
          renderItem={({ item }) => <Tarjeta item={item} />}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons name="calendar-outline" size={48} color={Colors.secondary} />
              <Text style={s.emptyTit}>Sin tareas {filtro !== 'todas' ? filtro + 's' : ''}</Text>
              <Text style={s.emptySub}>Toca + para agregar una tarea</Text>
            </View>
          }
        />
      )}

      {/* Vista calendario */}
      {vista === 'calendario' && (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Navegación */}
          <View style={s.calNav}>
            <TouchableOpacity onPress={mesAnterior} style={s.calNavBtn}>
              <Ionicons name="chevron-back" size={24} color={Colors.primary} />
            </TouchableOpacity>
            <Text style={s.calMes}>{MESES[calMes]} {calAño}</Text>
            <TouchableOpacity onPress={mesSiguiente} style={s.calNavBtn}>
              <Ionicons name="chevron-forward" size={24} color={Colors.primary} />
            </TouchableOpacity>
          </View>
          {/* Días semana */}
          <View style={s.semana}>
            {DIAS.map((d, i) => (
              <Text key={i} style={s.semTxt}>{d}</Text>
            ))}
          </View>
          {/* Grid */}
          <View style={s.grid}>
            {getDias().map((dia, i) => {
              if (!dia) return <View key={i} style={s.diaVacio} />;
              const f = toFecha(dia);
              const tt = tareasEnDia(dia);
              const esHoy = f === hoy;
              const esSel = f === diaSel;
              return (
                <TouchableOpacity
                  key={i}
                  style={[s.dia, esHoy && s.diaHoy, esSel && s.diaSel]}
                  onPress={() => setDiaSel(f)}>
                  <Text style={[s.diaTxt, esHoy && s.diaHoyTxt, esSel && s.diaSelTxt]}>
                    {dia}
                  </Text>
                  {tt.length > 0 && (
                    <View style={s.dots}>
                      {tt.slice(0, 3).map((t, ti) => (
                        <View key={ti} style={[s.dot, { backgroundColor: PC[t.prioridad] || Colors.primary }]} />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
          {/* Tareas del día */}
          <View style={s.diaSelHeader}>
            <Text style={s.diaSelTit}>📅 {formatDate(diaSel)}</Text>
            <TouchableOpacity
              style={s.addDia}
              onPress={() => navigation.navigate('TareaForm')}>
              <Ionicons name="add" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={{ paddingHorizontal: Spacing.base }}>
            {tareasDiaSel.length === 0 ? (
              <Text style={s.diaVacioTxt}>Sin tareas para este día</Text>
            ) : (
              tareasDiaSel.map(item => <Tarjeta key={item.id} item={item} />)
            )}
          </View>
          <View style={{ height: 80 }} />
        </ScrollView>
      )}

      <TouchableOpacity style={s.fab} onPress={() => navigation.navigate('TareaForm')}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tabs: { flex: 1, flexDirection: 'row' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.tareas },
  tabTxt: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  tabActive2: { color: Colors.tareas },
  calBtn: { margin: 8, width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  calBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  list: { padding: Spacing.base, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32, gap: 10 },
  emptyTit: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  emptySub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
  card: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, ...Shadows.small },
  cardDone: { opacity: 0.55 },
  cardVenc: { borderLeftWidth: 3, borderLeftColor: '#E74C3C' },
  chk: { padding: Spacing.md, paddingRight: 8 },
  chkBox: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  chkDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  body: { flex: 1, paddingVertical: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  titulo: { flex: 1, fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  done: { textDecorationLine: 'line-through', color: Colors.textMuted },
  pbadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  ptxt: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  tipo: { fontSize: 12, color: Colors.textMuted },
  hoyBadge: { backgroundColor: Colors.tareas + '20', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 999 },
  hoyTxt: { fontSize: 10, color: Colors.tareas, fontWeight: '700' },
  vencBadge: { backgroundColor: '#E74C3C20', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 999 },
  vencTxt: { fontSize: 10, color: '#E74C3C', fontWeight: '700' },
  fecha: { fontSize: 12, color: Colors.textMuted },
  resp: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  del: { padding: Spacing.md },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.tareas, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
  // Calendario
  calNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  calNavBtn: { padding: 4 },
  calMes: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  semana: { flexDirection: 'row', backgroundColor: Colors.surface, paddingBottom: 8 },
  semTxt: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: Colors.textMuted, paddingTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: Colors.surface, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  dia: { width: '14.285714%', aspectRatio: 0.9, alignItems: 'center', justifyContent: 'center' },
  diaVacio: { width: '14.285714%', aspectRatio: 0.9 },
  diaHoy: { backgroundColor: Colors.primary + '18', borderRadius: 8 },
  diaSel: { backgroundColor: Colors.primary, borderRadius: 8 },
  diaTxt: { fontSize: 14, color: Colors.textPrimary },
  diaHoyTxt: { color: Colors.primary, fontWeight: '800' },
  diaSelTxt: { color: '#fff', fontWeight: '800' },
  dots: { flexDirection: 'row', gap: 2, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  diaSelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.base, paddingTop: Spacing.lg },
  diaSelTit: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  addDia: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.tareas, alignItems: 'center', justifyContent: 'center' },
  diaVacioTxt: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', paddingVertical: 20 },
});
