// src/screens/gastos/GastosScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  FlatList, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbRun, dbGet } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, formatDate, categoriaGastoEmoji } from '../../utils/helpers';

const CATEGORIAS = [
  'Todas','Semillas','Fertilizantes','Plaguicidas','Mano de obra',
  'Veterinario','Alimento animal','Herramientas','Transporte','Servicios','Otro',
];

export default function GastosScreen({ navigation }) {
  const { usuario } = useAuth();
  const isMounted = useRef(true);
  const [gastos, setGastos] = useState([]);
  const [totals, setTotals] = useState({ mes: 0, total: 0, mesAnterior: 0 });
  const [porCategoria, setPorCategoria] = useState([]);
  const [mostrarGraf, setMostrarGraf] = useState(false);
  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  // Filtros
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todas');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => load());
    return unsub;
  }, [navigation, busqueda, categoria, fechaDesde, fechaHasta]);

  useEffect(() => { load(); }, [busqueda, categoria, fechaDesde, fechaHasta]);

  const load = async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const hoy = new Date();
    const mes = `${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,'0')}`;
    const mesAnt = hoy.getMonth() === 0
      ? `${hoy.getFullYear()-1}-12`
      : `${hoy.getFullYear()}-${String(hoy.getMonth()).padStart(2,'0')}`;

    try {
      // Query con filtros
      let q = 'SELECT * FROM gastos WHERE usuario_id=?';
      const p = [uid];

      if (busqueda.trim()) {
        q += ' AND (descripcion LIKE ? OR proveedor LIKE ? OR categoria LIKE ?)';
        const like = `%${busqueda.trim()}%`;
        p.push(like, like, like);
      }
      if (categoria !== 'Todas') {
        q += ' AND categoria=?';
        p.push(categoria);
      }
      if (fechaDesde.trim().length === 10) {
        q += ' AND fecha>=?';
        p.push(fechaDesde.trim());
      }
      if (fechaHasta.trim().length === 10) {
        q += ' AND fecha<=?';
        p.push(fechaHasta.trim());
      }
      q += ' ORDER BY fecha DESC';

      const [g, tm, tt, tma, cats] = await Promise.all([
        dbQuery(q, p),
        dbGet(`SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha LIKE '${mes}%'`, [uid]),
        dbGet('SELECT SUM(valor) as t FROM gastos WHERE usuario_id=?', [uid]),
        dbGet(`SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha LIKE '${mesAnt}%'`, [uid]),
        dbQuery(`SELECT categoria,SUM(valor) as total FROM gastos WHERE usuario_id=? AND fecha LIKE '${mes}%' GROUP BY categoria ORDER BY total DESC LIMIT 6`, [uid]),
      ]);

      if (isMounted.current) {
        setGastos(g || []);
        setTotals({ mes: tm?.t || 0, total: tt?.t || 0, mesAnterior: tma?.t || 0 });
        setPorCategoria(cats || []);
      }
    } catch (e) {
      if (isMounted.current) setGastos([]);
    }
  };

  const eliminar = (id, desc) => Alert.alert('Eliminar gasto', `¿Eliminar "${desc}"?`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => {
      await dbRun('DELETE FROM gastos WHERE id=?', [id]);
      load();
    }},
  ]);

  const limpiarFiltros = () => {
    setBusqueda('');
    setCategoria('Todas');
    setFechaDesde('');
    setFechaHasta('');
  };

  const hayFiltros = busqueda || categoria !== 'Todas' || fechaDesde || fechaHasta;

  const variacion = totals.mesAnterior > 0
    ? ((totals.mes - totals.mesAnterior) / totals.mesAnterior * 100).toFixed(0)
    : null;
  const maxCat = porCategoria.length ? Math.max(...porCategoria.map(c => c.total)) : 1;

  const renderItem = ({ item }) => (
    <View style={s.item}>
      <TouchableOpacity style={s.itemContent}
        onPress={() => navigation.navigate('GastoForm', { gasto: item })} activeOpacity={0.8}>
        <View style={s.icon}>
          <Text style={s.emoji}>{categoriaGastoEmoji[item.categoria] || '📦'}</Text>
        </View>
        <View style={s.body}>
          <Text style={s.desc} numberOfLines={1}>{item.descripcion}</Text>
          <Text style={s.meta}>{item.categoria} · {formatDate(item.fecha)}</Text>
          {item.proveedor ? <Text style={s.sub}>{item.proveedor}</Text> : null}
        </View>
        <Text style={s.valor}>{formatCurrency(item.valor)}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.delBtn} onPress={() => eliminar(item.id, item.descripcion)}>
        <Ionicons name="trash-outline" size={17} color={Colors.danger} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={s.container}>
      {/* Resumen */}
      <View style={s.summary}>
        <View style={s.sumBlock}>
          <Text style={s.sumLbl}>Este mes</Text>
          <Text style={[s.sumVal, { color: Colors.danger }]}>{formatCurrency(totals.mes)}</Text>
          {variacion !== null && (
            <View style={[s.varBadge, { backgroundColor: parseFloat(variacion) > 0 ? Colors.danger + '20' : Colors.success + '20' }]}>
              <Ionicons name={parseFloat(variacion) > 0 ? 'trending-up' : 'trending-down'} size={11}
                color={parseFloat(variacion) > 0 ? Colors.danger : Colors.success} />
              <Text style={[s.varTxt, { color: parseFloat(variacion) > 0 ? Colors.danger : Colors.success }]}>
                {Math.abs(variacion)}% frente al mes pasado
              </Text>
            </View>
          )}
        </View>
        <View style={s.sumDiv} />
        <View style={s.sumBlock}>
          <Text style={s.sumLbl}>Total histórico</Text>
          <Text style={[s.sumVal, { color: Colors.danger }]}>{formatCurrency(totals.total)}</Text>
        </View>
        <View style={{ gap: 6 }}>
          <TouchableOpacity style={[s.iconBtn, mostrarGraf && { backgroundColor: Colors.primary }]}
            onPress={() => setMostrarGraf(v => !v)}>
            <Ionicons name="bar-chart-outline" size={18} color={mostrarGraf ? '#fff' : Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={[s.iconBtn, mostrarFiltros && { backgroundColor: Colors.primary }]}
            onPress={() => setMostrarFiltros(v => !v)}>
            <Ionicons name="funnel-outline" size={18} color={mostrarFiltros ? '#fff' : Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Búsqueda siempre visible */}
      <View style={s.searchBar}>
        <Ionicons name="search-outline" size={17} color={Colors.textMuted} />
        <TextInput style={s.searchInput} placeholder="Buscar gasto, proveedor, categoría..."
          placeholderTextColor={Colors.textMuted} value={busqueda}
          onChangeText={setBusqueda} />
        {busqueda ? (
          <TouchableOpacity onPress={() => setBusqueda('')}>
            <Ionicons name="close-circle" size={17} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Panel de filtros */}
      {mostrarFiltros && (
        <View style={s.filtroPanel}>
          <View style={s.filtroRow}>
            <View style={s.filtroField}>
              <Text style={s.filtroLbl}>Desde</Text>
              <TextInput style={s.filtroInput} value={fechaDesde} onChangeText={setFechaDesde}
                placeholder="AAAA-MM-DD" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={s.filtroField}>
              <Text style={s.filtroLbl}>Hasta</Text>
              <TextInput style={s.filtroInput} value={fechaHasta} onChangeText={setFechaHasta}
                placeholder="AAAA-MM-DD" placeholderTextColor={Colors.textMuted} />
            </View>
          </View>
          {/* Categorías */}
          <Text style={s.filtroLbl}>Categoría</Text>
          <View style={s.chips}>
            {CATEGORIAS.map(c => (
              <TouchableOpacity key={c} style={[s.chip, categoria === c && s.chipActive]} onPress={() => setCategoria(c)}>
                <Text style={[s.chipTxt, categoria === c && s.chipTxtActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {hayFiltros && (
            <TouchableOpacity style={s.limpiarBtn} onPress={limpiarFiltros}>
              <Ionicons name="close-circle-outline" size={16} color={Colors.danger} />
              <Text style={s.limpiarTxt}>Limpiar filtros</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Gráfica */}
      {mostrarGraf && porCategoria.length > 0 && (
        <View style={s.grafCard}>
          <Text style={s.grafTit}>Gastos este mes por categoría</Text>
          {porCategoria.map((c, i) => (
            <View key={i} style={s.barRow}>
              <Text style={s.barLbl} numberOfLines={1}>{categoriaGastoEmoji[c.categoria]||'📦'} {c.categoria}</Text>
              <View style={s.barTrack}>
                <View style={[s.barFill, { width: `${(c.total/maxCat)*100}%` }]} />
              </View>
              <Text style={s.barVal}>{formatCurrency(c.total)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Contador de resultados */}
      {hayFiltros && (
        <View style={s.resultCount}>
          <Text style={s.resultTxt}>{gastos.length} resultado{gastos.length !== 1 ? 's' : ''}</Text>
        </View>
      )}

      <FlatList
        data={gastos}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={s.empty}>
            <Ionicons name="cash-outline" size={48} color={Colors.secondary} />
            <Text style={s.emptyTit}>{hayFiltros ? 'Sin resultados' : 'Sin gastos'}</Text>
            <Text style={s.emptySub}>{hayFiltros ? 'Prueba con otros filtros' : 'Registra gastos de tu finca.'}</Text>
          </View>
        }
      />

      <TouchableOpacity style={s.fab} onPress={() => navigation.navigate('GastoForm')}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, padding: Spacing.base, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, gap: 10 },
  sumBlock: { flex: 1 },
  sumLbl: { fontSize: 11, color: Colors.textMuted, fontWeight: '600' },
  sumVal: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  sumDiv: { width: 1, height: 40, backgroundColor: Colors.borderLight },
  varBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, alignSelf: 'flex-start' },
  varTxt: { fontSize: 10, fontWeight: '700' },
  iconBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: Spacing.base, marginBottom: 0, backgroundColor: Colors.surface, borderRadius: BorderRadius.md, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  filtroPanel: { backgroundColor: Colors.surface, padding: Spacing.base, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, gap: 10 },
  filtroRow: { flexDirection: 'row', gap: 10 },
  filtroField: { flex: 1 },
  filtroLbl: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 },
  filtroInput: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: BorderRadius.md, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: Colors.textPrimary, backgroundColor: '#F8FAF8' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.danger, borderColor: Colors.danger },
  chipTxt: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  chipTxtActive: { color: '#fff' },
  limpiarBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 4 },
  limpiarTxt: { fontSize: 13, color: Colors.danger, fontWeight: '600' },
  grafCard: { backgroundColor: Colors.surface, margin: Spacing.base, marginBottom: 0, borderRadius: BorderRadius.lg, padding: Spacing.base, ...Shadows.small },
  grafTit: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  barLbl: { width: 100, fontSize: 11, color: Colors.textSecondary },
  barTrack: { flex: 1, height: 10, backgroundColor: Colors.borderLight, borderRadius: 5, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: Colors.danger, borderRadius: 5 },
  barVal: { width: 80, fontSize: 11, fontWeight: '700', color: Colors.danger, textAlign: 'right' },
  resultCount: { paddingHorizontal: Spacing.base, paddingTop: Spacing.sm },
  resultTxt: { fontSize: 12, color: Colors.textMuted, fontWeight: '600' },
  list: { padding: Spacing.base, paddingBottom: 100 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, marginBottom: Spacing.md, ...Shadows.small, overflow: 'hidden' },
  itemContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.md },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.danger + '12', alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 22 },
  body: { flex: 1 },
  desc: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  sub: { fontSize: 12, color: Colors.textMuted },
  valor: { fontSize: 15, fontWeight: '800', color: Colors.danger },
  delBtn: { padding: 14, borderLeftWidth: 1, borderLeftColor: Colors.borderLight },
  empty: { alignItems: 'center', paddingVertical: 50, gap: 8 },
  emptyTit: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  emptySub: { fontSize: 13, color: Colors.textMuted },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.danger, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
