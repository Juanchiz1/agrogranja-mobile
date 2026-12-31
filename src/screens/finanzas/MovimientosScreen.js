// src/screens/finanzas/MovimientosScreen.js
// Lista de gastos o de ingresos, mes por mes. Las dos pantallas son la misma con distinta configuración.
import React, { useCallback, useState } from 'react';
import { SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { FinanzasTabs } from '../../components/common/FinanzasTabs';
import { ICONO_CATEGORIA, ICONO_INGRESO } from '../../components/common/Icono';
import { Dona } from '../../components/common/Graficos';
import { BotonAgregar, Buscador, Tarjeta } from '../../components/common/Lista';
import { TIPO_INGRESO } from '../../datos/catalogos';
import { LIBROS, listarLibro, resumenMes } from '../../datos/finanzas';
import { useDatos } from '../../hooks/useDatos';
import { fechaCercana, nombreMes, primerDiaDelMes, todayISO } from '../../utils/fechas';
import { formatCurrency } from '../../utils/numeros';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

const TEXTOS = {
  gastos: { form: 'GastoForm', singular: 'gasto', icono: (g) => ICONO_CATEGORIA[g] || 'caja', nombre: (g) => g, subirEsBueno: false },
  ingresos: { form: 'IngresoForm', singular: 'ingreso', icono: (g) => ICONO_INGRESO[g] || 'bolsa', nombre: (g) => TIPO_INGRESO[g] || g, subirEsBueno: true },
};

const porFecha = (filas) => {
  const secciones = [];
  for (const fila of filas) {
    const ultima = secciones[secciones.length - 1];
    if (ultima?.fecha === fila.fecha) ultima.data.push(fila); else secciones.push({ fecha: fila.fecha, data: [fila] });
  }
  return secciones;
};

const ResumenMes = ({ resumen, textos, mes, onMes, grupo, onGrupo }) => {
  const esteMes = todayISO().slice(0, 7);
  const cambio = resumen.anterior > 0 ? Math.round(((resumen.total - resumen.anterior) / resumen.anterior) * 100) : null;
  const bueno = cambio !== null && (cambio >= 0) === textos.subirEsBueno;
  const mover = (n) => onMes(primerDiaDelMes(`${mes}-01`, n).slice(0, 7));
  return (
    <View style={styles.resumen}>
      <View style={styles.mesFila}>
        <TouchableOpacity style={styles.flecha} onPress={() => mover(-1)} accessibilityLabel="Mes anterior"><Ionicons name="chevron-back" size={22} color={Colors.textPrimary} /></TouchableOpacity>
        <Text style={styles.mes}>{nombreMes(mes)}{mes.slice(0, 4) === esteMes.slice(0, 4) ? '' : ` de ${mes.slice(0, 4)}`}</Text>
        <TouchableOpacity style={[styles.flecha, mes >= esteMes && { opacity: 0.25 }]} disabled={mes >= esteMes} onPress={() => mover(1)} accessibilityLabel="Mes siguiente"><Ionicons name="chevron-forward" size={22} color={Colors.textPrimary} /></TouchableOpacity>
      </View>
      <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(resumen.total)}</Text>
      {cambio !== null && resumen.total > 0 && (
        <Text style={[styles.cambio, { color: bueno ? Colors.success : Colors.danger }]}>{cambio === 0 ? 'Igual que el mes anterior' : `${Math.abs(cambio)}% ${cambio > 0 ? 'más' : 'menos'} que el mes anterior`}</Text>
      )}
      {resumen.grupos.length > 1 && (
        <View style={styles.dona}><Dona datos={resumen.grupos.map(g => ({ etiqueta: textos.nombre(g.g), valor: g.t, clave: g.g }))} onPress={d => onGrupo(grupo === d.clave ? null : d.clave)} /></View>
      )}
      {grupo && (
        <TouchableOpacity style={styles.filtro} onPress={() => onGrupo(null)}><Text style={styles.filtroTxt}>Solo {textos.nombre(grupo).toLowerCase()}</Text><Ionicons name="close" size={16} color={Colors.white} /></TouchableOpacity>
      )}
    </View>
  );
};

const Movimientos = ({ libro, navigation }) => {
  const textos = TEXTOS[libro];
  const campos = LIBROS[libro];
  const { usuario: { id: uid } } = useAuth();
  const [mes, setMes] = useState(todayISO().slice(0, 7));
  const [grupo, setGrupo] = useState(null);
  const [texto, setTexto] = useState('');
  const buscando = Boolean(texto.trim());
  const [filas] = useDatos(useCallback(() => listarLibro(libro, uid, { mes, grupo, texto }), [libro, uid, mes, grupo, texto]));
  const [resumen] = useDatos(useCallback(() => resumenMes(libro, uid, mes), [libro, uid, mes]));

  return (
    <View style={styles.pantalla}>
      <FinanzasTabs />
      <Buscador value={texto} onChange={setTexto} placeholder={`Buscar en todos los ${libro}`} />
      <SectionList sections={porFecha(filas || [])} keyExtractor={f => String(f.id)} contentContainerStyle={styles.lista} keyboardShouldPersistTaps="handled" stickySectionHeadersEnabled={false}
        ListHeaderComponent={!buscando && resumen ? <ResumenMes resumen={resumen} textos={textos} mes={mes} onMes={m => { setGrupo(null); setMes(m); }} grupo={grupo} onGrupo={setGrupo} /> : null}
        renderSectionHeader={({ section }) => <Text style={styles.fecha}>{fechaCercana(section.fecha)}</Text>}
        renderItem={({ item }) => (
          <View style={{ marginBottom: Spacing.sm }}>
            <Tarjeta icono={textos.icono(item[campos.grupo])} titulo={item.descripcion} detalle={[textos.nombre(item[campos.grupo]), item[campos.tercero]].filter(Boolean).join(' · ')}
              valor={formatCurrency(item[campos.valor])} onPress={() => navigation.navigate(textos.form, { [textos.singular]: item })} />
          </View>
        )}
        ListEmptyComponent={filas && (buscando ? <EmptyState title="No encontré nada" subtitle="Prueba con otra palabra." />
          : <EmptyState title={`Sin ${libro} este mes`} actionLabel={`Anotar ${textos.singular}`} action={() => navigation.navigate(textos.form)} />)} />
      <BotonAgregar label={`Registrar ${textos.singular}`} onPress={() => navigation.navigate(textos.form)} />
    </View>
  );
};

export const GastosScreen = (props) => <Movimientos libro="gastos" {...props} />;
export const IngresosScreen = (props) => <Movimientos libro="ingresos" {...props} />;

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  lista: { paddingHorizontal: Spacing.base, paddingBottom: 100 },
  resumen: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.base, marginTop: Spacing.xs, ...Shadows.small },
  mesFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: -8 },
  flecha: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  mes: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary, textTransform: 'capitalize' },
  total: { fontSize: 32, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  cambio: { fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  dona: { marginTop: Spacing.base, paddingTop: Spacing.base, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  filtro: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingHorizontal: 12, paddingVertical: 10, marginTop: Spacing.md },
  filtroTxt: { color: Colors.white, fontSize: 14, fontWeight: '600' },
  fecha: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary, marginTop: Spacing.lg, marginBottom: Spacing.sm },
});
