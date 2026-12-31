// src/screens/finanzas/MovimientosScreen.js
// Lista de gastos o de ingresos, mes por mes. Las dos pantallas son la misma con distinta configuración.
import React, { useState, useCallback } from 'react';
import { View, Text, SectionList, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery, dbGet } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { FinanzasTabs } from '../../components/common/FinanzasTabs';
import { IconoCaja, ICONO_CATEGORIA, ICONO_INGRESO } from '../../components/common/Icono';
import { Dona } from '../../components/common/Graficos';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatCurrency, fechaCercana, nombreMes, primerDiaDelMes, todayISO, tipoIngresoLabel } from '../../utils/helpers';

const CONFIG = {
  gastos: {
    tabla: 'gastos', valor: 'valor', grupo: 'categoria', tercero: 'proveedor', form: 'GastoForm', param: 'gasto',
    icono: (g) => ICONO_CATEGORIA[g] || 'caja', nombre: (g) => g, singular: 'gasto', color: Colors.danger,
    vacio: 'Sin gastos este mes', buscar: 'Buscar en todos los gastos', masEsMejor: false,
  },
  ingresos: {
    tabla: 'ingresos', valor: 'valor_total', grupo: 'tipo', tercero: 'comprador', form: 'IngresoForm', param: 'ingreso',
    icono: (g) => ICONO_INGRESO[g] || 'bolsa', nombre: (g) => tipoIngresoLabel[g] || g, singular: 'ingreso', color: Colors.success,
    vacio: 'Sin ingresos este mes', buscar: 'Buscar en todos los ingresos', masEsMejor: true,
  },
};

const porFecha = (filas) => {
  const secciones = [];
  for (const fila of filas) {
    const ultima = secciones[secciones.length - 1];
    if (ultima?.fecha === fila.fecha) ultima.data.push(fila);
    else secciones.push({ fecha: fila.fecha, data: [fila] });
  }
  return secciones;
};

const Movimientos = ({ tipo, navigation }) => {
  const c = CONFIG[tipo];
  const { usuario } = useAuth();
  const [mes, setMes] = useState(todayISO().slice(0, 7));
  const [grupo, setGrupo] = useState(null);
  const [busqueda, setBusqueda] = useState(null); // null: buscador cerrado
  const [filas, setFilas] = useState([]);
  const [resumen, setResumen] = useState({ total: 0, anterior: 0, grupos: [] });
  const buscando = busqueda !== null && busqueda.trim() !== '';
  const esteMes = todayISO().slice(0, 7);

  const load = useCallback(async () => {
    const mesAnterior = primerDiaDelMes(`${mes}-01`, -1).slice(0, 7);
    const texto = `%${(busqueda || '').trim()}%`;
    const [lista, total, anterior, grupos] = await Promise.all([
      buscando
        ? dbQuery(`SELECT * FROM ${c.tabla} WHERE usuario_id=? AND (descripcion LIKE ? OR ${c.tercero} LIKE ? OR ${c.grupo} LIKE ?)
                   ORDER BY fecha DESC, id DESC LIMIT 200`, [usuario.id, texto, texto, texto])
        : dbQuery(`SELECT * FROM ${c.tabla} WHERE usuario_id=? AND fecha LIKE ? ${grupo ? `AND ${c.grupo}=?` : ''} ORDER BY fecha DESC, id DESC`,
          [usuario.id, `${mes}%`, ...(grupo ? [grupo] : [])]),
      dbGet(`SELECT COALESCE(SUM(${c.valor}),0) AS t FROM ${c.tabla} WHERE usuario_id=? AND fecha LIKE ?`, [usuario.id, `${mes}%`]),
      dbGet(`SELECT COALESCE(SUM(${c.valor}),0) AS t FROM ${c.tabla} WHERE usuario_id=? AND fecha LIKE ?`, [usuario.id, `${mesAnterior}%`]),
      dbQuery(`SELECT ${c.grupo} AS g, SUM(${c.valor}) AS t FROM ${c.tabla} WHERE usuario_id=? AND fecha LIKE ? GROUP BY g ORDER BY t DESC`, [usuario.id, `${mes}%`]),
    ]);
    setFilas(lista);
    setResumen({ total: total.t, anterior: anterior.t, grupos });
  }, [usuario.id, c, mes, grupo, busqueda, buscando]);

  useFocusEffect(useCallback(() => { load().catch(e => console.warn('[movimientos]', e.message)); }, [load]));

  const moverMes = (n) => { setGrupo(null); setMes(primerDiaDelMes(`${mes}-01`, n).slice(0, 7)); };

  const cambio = resumen.anterior > 0 ? Math.round(((resumen.total - resumen.anterior) / resumen.anterior) * 100) : null;
  const bueno = cambio !== null && (cambio >= 0) === c.masEsMejor;
  const anio = mes.slice(0, 4) === esteMes.slice(0, 4) ? '' : ` de ${mes.slice(0, 4)}`;

  const encabezado = buscando ? null : (
    <View style={styles.resumen}>
      <View style={styles.mesFila}>
        <TouchableOpacity style={styles.flecha} onPress={() => moverMes(-1)} accessibilityLabel="Mes anterior">
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.mes}>{nombreMes(mes)}{anio}</Text>
        <TouchableOpacity style={[styles.flecha, mes >= esteMes && { opacity: 0.25 }]} disabled={mes >= esteMes} onPress={() => moverMes(1)} accessibilityLabel="Mes siguiente">
          <Ionicons name="chevron-forward" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(resumen.total)}</Text>
      {cambio !== null && resumen.total > 0 && (
        <Text style={[styles.cambio, { color: bueno ? Colors.success : Colors.danger }]}>
          {cambio === 0 ? 'Igual que el mes anterior' : `${Math.abs(cambio)}% ${cambio > 0 ? 'más' : 'menos'} que el mes anterior`}
        </Text>
      )}
      {resumen.grupos.length > 1 && (
        <View style={styles.dona}>
          <Dona datos={resumen.grupos.map(g => ({ etiqueta: c.nombre(g.g), valor: g.t, clave: g.g }))}
            onPress={(d) => setGrupo(grupo === d.clave ? null : d.clave)} />
        </View>
      )}
      {grupo && (
        <TouchableOpacity style={styles.filtro} onPress={() => setGrupo(null)}>
          <Text style={styles.filtroTxt}>Solo {c.nombre(grupo).toLowerCase()}</Text>
          <Ionicons name="close" size={16} color={Colors.white} />
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FinanzasTabs />
      <SectionList
        sections={porFecha(filas)}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
            {busqueda === null ? (
              <TouchableOpacity style={styles.abrirBuscar} onPress={() => setBusqueda('')} accessibilityRole="search">
                <Ionicons name="search" size={18} color={Colors.textMuted} />
                <Text style={styles.abrirBuscarTxt}>{c.buscar}</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.abrirBuscar}>
                <Ionicons name="search" size={18} color={Colors.textMuted} />
                <TextInput style={styles.buscar} value={busqueda} onChangeText={setBusqueda} autoFocus placeholder={c.buscar} placeholderTextColor={Colors.textMuted} />
                <TouchableOpacity onPress={() => setBusqueda(null)} accessibilityLabel="Cerrar búsqueda"><Ionicons name="close" size={20} color={Colors.textMuted} /></TouchableOpacity>
              </View>
            )}
            {encabezado}
          </>
        }
        renderSectionHeader={({ section }) => <Text style={styles.fecha}>{fechaCercana(section.fecha)}</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.fila} activeOpacity={0.7} onPress={() => navigation.navigate(c.form, { [c.param]: item })}>
            <IconoCaja name={c.icono(item[c.grupo])} />
            <View style={{ flex: 1 }}>
              <Text style={styles.desc} numberOfLines={2}>{item.descripcion}</Text>
              <Text style={styles.sub} numberOfLines={1}>{[c.nombre(item[c.grupo]), item[c.tercero]].filter(Boolean).join(' · ')}</Text>
            </View>
            <Text style={[styles.valor, { color: c.color }]}>{formatCurrency(item[c.valor])}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <EmptyState icon={buscando ? 'search' : 'wallet-outline'} title={buscando ? 'No encontramos nada' : c.vacio}
            subtitle={buscando ? 'Prueba con otra palabra.' : `Registra tu primer ${c.singular} con el botón +.`} />
        }
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate(c.form)} accessibilityLabel={`Registrar ${c.singular}`}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
};

export const GastosScreen = (props) => <Movimientos tipo="gastos" {...props} />;
export const IngresosScreen = (props) => <Movimientos tipo="ingresos" {...props} />;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  lista: { padding: Spacing.base, paddingBottom: 100 },
  abrirBuscar: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingHorizontal: 14, backgroundColor: Colors.surface, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border },
  abrirBuscarTxt: { fontSize: 15, color: Colors.textMuted },
  buscar: { flex: 1, minWidth: 0, fontSize: 15, color: Colors.textPrimary, paddingVertical: 8 },
  resumen: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.base, marginTop: Spacing.md, ...Shadows.small },
  mesFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: -8 },
  flecha: { width: 44, height: 40, alignItems: 'center', justifyContent: 'center' },
  mes: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary, textTransform: 'capitalize' },
  total: { fontSize: 32, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  cambio: { fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  dona: { marginTop: Spacing.base, paddingTop: Spacing.base, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  filtro: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingHorizontal: 12, paddingVertical: 8, marginTop: Spacing.md },
  filtroTxt: { color: Colors.white, fontSize: 14, fontWeight: '600' },
  fecha: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.md, marginBottom: Spacing.sm, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  desc: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  sub: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  valor: { fontSize: 15, fontWeight: '700' },
  fab: { position: 'absolute', right: Spacing.base, bottom: Spacing.xl, width: 58, height: 58, borderRadius: 29, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center', ...Shadows.large },
});
