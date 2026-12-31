// src/screens/companias/CompaniaDetailScreen.js
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common';
import { Cifras, Datos, Encabezado, Fila, Pares, Pestanas, Registros } from '../../components/common/Detalle';
import { Icono } from '../../components/common/Icono';
import { ACCIONES, FormMovimiento } from './FormMovimiento';
import { MOVIMIENTO_COMPANIA } from '../../datos/catalogos';
import { borrarMovimientoCompania, leerCompania, listarCompanias } from '../../datos/companias';
import { useDatos } from '../../hooks/useDatos';
import { confirmar, intentar } from '../../utils/avisos';
import { fechaCercana, formatDate } from '../../utils/fechas';
import { formatCurrency, formatNumber, plural } from '../../utils/numeros';
import { compartirPdf, htmlCompania } from '../../utils/reportePdf';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

const cargar = async (uid, id) => {
  const [compania, todas] = await Promise.all([leerCompania(id), listarCompanias(uid)]);
  return compania && { compania, otras: todas.filter(c => c.id !== id && !c.cerrada) };
};

const ICONOS = { ...Object.fromEntries(ACCIONES.map(a => [a.tipo, a.icono])), traslado_entra: 'transporte' };
const porcentaje = (n) => `${formatNumber(n * 100, 1)}%`;

const Movimiento = ({ movimiento: m, onBorrar }) => (
  <Fila icono={ICONOS[m.tipo]} titulo={m.tipo === 'costo' ? m.detalle || 'Costo' : `${MOVIMIENTO_COMPANIA[m.tipo]}${m.animales ? `: ${formatNumber(m.animales)}` : ''}`}
    detalle={[fechaCercana(m.fecha), m.kilos > 0 && `${formatNumber(m.kilos, 1)} kg`, m.tipo !== 'costo' && m.detalle].filter(Boolean).join(' · ')}
    nota={m.tipo === 'conteo' ? (m.diferencia === 0 ? 'Completos' : `${plural(Math.abs(m.diferencia), 'animal', 'animales')} de ${m.diferencia < 0 ? 'menos' : 'más'}`) : m.tipo === 'costo' ? null : `Quedaron ${formatNumber(m.quedan)}`}
    valor={m.valor ? formatCurrency(m.valor) : null} onBorrar={onBorrar} />
);

// Una venta con lo que le toca a cada uno
const Cuadre = ({ compania, movimiento: { fecha, cuadre: q, detalle } }) => {
  const yoCuido = compania.rol === 'socio';
  return (
    <View style={{ paddingVertical: Spacing.md }}>
      <Text style={styles.cuadreTitulo}>{plural(q.animales, 'animal', 'animales')}, {formatDate(fecha)}</Text>
      {detalle ? <Text style={styles.nota}>{detalle}</Text> : null}
      <Datos style={styles.cuadre} datos={[
        ['Venta', formatCurrency(q.valor)], ['Plante', formatCurrency(q.plante)], ['Utilidad', formatCurrency(q.utilidad), q.utilidad >= 0 ? Colors.success : Colors.danger],
        [yoCuido ? 'Para ti' : `Para ${compania.socio}`, formatCurrency(q.socio)], [yoCuido ? `Para ${compania.socio}` : 'Para ti', formatCurrency(q.capital)],
        ['Tiempo', q.dias && `${formatNumber(q.meses, 1)} meses`], ['Ganancia de peso', q.ganancia && `${formatNumber(q.ganancia, 1)} kg por animal`],
        ['Rentabilidad de la plata', q.rentabilidad !== null && porcentaje(q.rentabilidad)], ['Rentabilidad al mes', q.rentabilidadMes !== null && porcentaje(q.rentabilidadMes)],
      ]} />
    </View>
  );
};

export default function CompaniaDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [accion, setAccion] = useState(null);
  const [pestana, setPestana] = useState('movimientos');
  const [creando, setCreando] = useState(false);
  const [ficha, recargar] = useDatos(useCallback(() => cargar(usuario.id, id), [usuario.id, id]));
  if (!ficha) return <View style={styles.pantalla} />;
  const { compania, otras } = ficha;
  const { cuentas } = compania;
  const yoCuido = compania.rol === 'socio';

  const borrar = (m) => () => confirmar('Borrar movimiento', `${MOVIMIENTO_COMPANIA[m.tipo]}, ${fechaCercana(m.fecha).toLowerCase()}. Las cuentas del lote se recalculan.${m.ingreso_id ? ' También se borra el ingreso que se anotó.' : ''}${m.otra_compania_id ? ' Se borra en las dos compañías.' : ''}`,
    'Borrar', async () => { await borrarMovimientoCompania(m.id); recargar(); });
  const compartir = async () => { setCreando(true); await intentar(() => compartirPdf(htmlCompania({ compania, usuario })), 'No se pudo crear el PDF'); setCreando(false); };

  return (
    <ScrollView style={styles.pantalla} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Encabezado icono="trato" titulo={compania.nombre} detalle={[`Con ${compania.socio}`, compania.ubicacion].filter(Boolean).join(' · ')} etiqueta={compania.cerrada ? { texto: 'Cerrada', color: Colors.textSecondary } : null} />
      <View style={styles.cuerpo}>
        <Cifras cifras={[
          ['Animales', formatNumber(cuentas.animales)], ['Plata en el lote', formatCurrency(cuentas.costo)],
          ['Costo por animal', cuentas.costoPorAnimal ? formatCurrency(cuentas.costoPorAnimal) : 'Sin animales'], ['Peso de compra', cuentas.pesoPromedio ? `${formatNumber(cuentas.pesoPromedio, 1)} kg` : 'Sin anotar'],
        ]} />

        <View>
          <Text style={styles.titulo}>Anotar</Text>
          <View style={styles.acciones}>
            {ACCIONES.map(a => (
              <TouchableOpacity key={a.tipo} style={[styles.accion, accion === a.tipo && styles.accionActiva]} onPress={() => setAccion(accion === a.tipo ? null : a.tipo)} accessibilityState={{ expanded: accion === a.tipo }}>
                <Icono name={a.icono} size={30} /><Text style={styles.accionTxt}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {accion && (
            <View style={styles.formulario}>
              <View style={styles.formularioTop}>
                <Text style={styles.titulo}>{ACCIONES.find(a => a.tipo === accion).label}</Text>
                <TouchableOpacity onPress={() => setAccion(null)} style={styles.cerrar} accessibilityLabel="Cerrar formulario"><Ionicons name="close" size={22} color={Colors.textSecondary} /></TouchableOpacity>
              </View>
              <FormMovimiento key={accion} tipo={accion} uid={usuario.id} compania={compania} otras={otras} onListo={() => { setAccion(null); recargar(); }} />
            </View>
          )}
        </View>

        <Datos datos={[
          ['Reparto', `${formatNumber(compania.socio_pct)}% quien cuida, ${formatNumber(100 - compania.socio_pct)}% quien pone la plata`],
          ...(cuentas.total.vendidos ? [['Vendidos', formatNumber(cuentas.total.vendidos)], ['Utilidad hasta hoy', formatCurrency(cuentas.total.utilidad)], ['Te ha tocado', formatCurrency(yoCuido ? cuentas.total.socio : cuentas.total.capital), Colors.success]] : []),
          ['Muertos o faltantes', cuentas.total.muertos ? formatNumber(cuentas.total.muertos) : null], ['Notas', compania.notas],
        ]} />

        <View>
          <Pestanas pestanas={[['movimientos', 'Movimientos'], ['cuadres', 'Cuadres']]} value={pestana} onChange={setPestana} />
          <View style={{ marginTop: Spacing.md }}>
            {pestana === 'movimientos'
              ? <Registros titulo="Todo lo anotado" vacio="Empieza con la compra de los animales." items={cuentas.movimientos}>{m => <Movimiento movimiento={m} onBorrar={borrar(m)} />}</Registros>
              : <Registros titulo="Ventas cuadradas" vacio="Al anotar una venta, aquí queda lo que le toca a cada uno." items={cuentas.cuadres}>{m => <Cuadre compania={compania} movimiento={m} />}</Registros>}
          </View>
        </View>

        <Text style={styles.nota}>La plata de la compañía va aparte de tus cuentas. A Ingresos solo pasa tu parte de la utilidad.</Text>
        <Pares>
          <Button title="Compartir PDF" icon="document-text-outline" loading={creando} onPress={compartir} style={{ flex: 1.3 }} />
          <Button title="Editar" icon="create-outline" variant="secondary" onPress={() => navigation.navigate('CompaniaForm', { compania })} style={{ flex: 1 }} />
        </Pares>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  cuerpo: { padding: Spacing.base, gap: Spacing.lg, paddingBottom: Spacing.xxxl },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', margin: -4, marginTop: Spacing.sm },
  accion: { flexGrow: 1, flexBasis: '28%', margin: 4, alignItems: 'center', gap: 6, paddingVertical: 12, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, borderWidth: 2, borderColor: Colors.surface, ...Shadows.small },
  accionActiva: { borderColor: Colors.secondary, backgroundColor: Colors.surfaceAlt },
  accionTxt: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  formulario: { marginTop: Spacing.md, padding: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  formularioTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.sm },
  cerrar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  cuadre: { backgroundColor: Colors.surfaceAlt, elevation: 0, marginTop: Spacing.sm },
  cuadreTitulo: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  nota: { fontSize: 14, lineHeight: 20, color: Colors.textSecondary },
});
