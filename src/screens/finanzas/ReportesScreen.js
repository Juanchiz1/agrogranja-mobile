// src/screens/finanzas/ReportesScreen.js
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button, EmptyState } from '../../components/common';
import { Balance, Fila } from '../../components/common/Detalle';
import { FinanzasTabs } from '../../components/common/FinanzasTabs';
import { BarrasMeses, Dona } from '../../components/common/Graficos';
import { iconoCultivo, iconoEspecie } from '../../components/common/Icono';
import { TIPO_INGRESO } from '../../datos/catalogos';
import { listarAnimales, nombreAnimal } from '../../datos/animales';
import { datosReporte, ultimosMeses } from '../../datos/finanzas';
import { useDatos } from '../../hooks/useDatos';
import { intentar } from '../../utils/avisos';
import { nombreMes, primerDiaDelMes, todayISO } from '../../utils/fechas';
import { conUnidad, formatCurrency, plural } from '../../utils/numeros';
import { compartirPdf, htmlReporte } from '../../utils/reportePdf';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

const PERIODOS = {
  mes: { corto: 'Mes', desde: (hoy) => primerDiaDelMes(hoy), largo: (hoy) => `${nombreMes(hoy)} de ${hoy.slice(0, 4)}` },
  trimestre: { corto: '3 meses', desde: (hoy) => primerDiaDelMes(hoy, -2), largo: () => 'Últimos 3 meses' },
  semestre: { corto: '6 meses', desde: (hoy) => primerDiaDelMes(hoy, -5), largo: () => 'Últimos 6 meses' },
  anio: { corto: 'Año', desde: (hoy) => `${hoy.slice(0, 4)}-01-01`, largo: (hoy) => `Año ${hoy.slice(0, 4)}` },
  todo: { corto: 'Todo', desde: () => '0000-01-01', largo: () => 'Todo lo registrado' },
};
const MESES_GRAFICA = 6;

const cargar = async (uid, periodo) => {
  const hoy = todayISO();
  const [reporte, meses, animales] = await Promise.all([datosReporte(uid, PERIODOS[periodo].desde(hoy)), ultimosMeses(uid, hoy, MESES_GRAFICA), listarAnimales(uid, { estado: 'activo' })]);
  return { ...reporte, meses, animales, utilidad: reporte.ingresos - reporte.gastos };
};

const Seccion = ({ titulo, children, visible }) => (visible ? (
  <View style={{ marginTop: Spacing.xl }}><Text style={styles.titulo}>{titulo}</Text><View style={styles.tarjeta}>{children}</View></View>
) : null);

export default function ReportesScreen() {
  const { usuario } = useAuth();
  const [periodo, setPeriodo] = useState('mes');
  const [creando, setCreando] = useState(false);
  const [r] = useDatos(useCallback(() => cargar(usuario.id, periodo), [usuario.id, periodo]));

  const compartir = async () => {
    setCreando(true);
    await intentar(() => compartirPdf(htmlReporte({ reporte: r, usuario, periodo: PERIODOS[periodo].largo(todayISO()) })), 'No se pudo crear el PDF');
    setCreando(false);
  };

  return (
    <View style={styles.pantalla}>
      <FinanzasTabs />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.periodos}>
          {Object.entries(PERIODOS).map(([clave, p]) => (
            <TouchableOpacity key={clave} style={[styles.periodo, periodo === clave && { backgroundColor: Colors.primary }]} onPress={() => setPeriodo(clave)}>
              <Text style={[styles.periodoTxt, periodo === clave && { color: Colors.white }]}>{p.corto}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {r && (
          <>
            <Balance titulo={r.utilidad >= 0 ? 'Te quedó' : 'Te faltó'} entro={r.ingresos} salio={r.gastos}
              nota={r.ingresos > 0 && r.utilidad >= 0 ? `De cada $100 que entraron, te quedaron $${Math.round((r.utilidad / r.ingresos) * 100)}` : null} />
            {!r.ingresos && !r.gastos && !r.cosechas.length && <EmptyState title="Aún no hay movimientos" subtitle="Cuando registres gastos e ingresos, aquí verás cómo va la finca." />}
            <Seccion titulo="Mes por mes" visible={r.meses.length > 0}><BarrasMeses datos={r.meses} /></Seccion>
            <Seccion titulo="¿En qué se fue la plata?" visible={r.porCategoria.length > 0}><Dona datos={r.porCategoria.map(g => ({ etiqueta: g.g, valor: g.t }))} /></Seccion>
            <Seccion titulo="¿De dónde entró?" visible={r.porTipo.length > 0}><Dona datos={r.porTipo.map(i => ({ etiqueta: TIPO_INGRESO[i.g] || i.g, valor: i.t }))} /></Seccion>
            <Seccion titulo="Cómo va cada cultivo" visible={r.cultivos.length > 0}>
              {r.cultivos.map(c => (
                <Fila key={c.id} icono={iconoCultivo(c.tipo)} titulo={c.nombre} detalle={`Entró ${formatCurrency(c.ingresos)}, salió ${formatCurrency(c.gastos)}`}
                  valor={formatCurrency(c.ingresos - c.gastos)} color={c.ingresos >= c.gastos ? Colors.success : Colors.danger} />
              ))}
            </Seccion>
            <Seccion titulo="Cosechas" visible={r.cosechas.length > 0}>
              {r.cosechas.map(c => <Fila key={c.producto + c.unidad} icono={iconoCultivo(c.producto)} titulo={c.producto} detalle={conUnidad(c.qty, c.unidad)} valor={c.val > 0 ? formatCurrency(c.val) : null} />)}
            </Seccion>
            <Seccion titulo="Animales en la finca" visible={r.animales.length > 0}>
              {r.animales.map(a => <Fila key={a.id} icono={iconoEspecie(a.especie)} titulo={nombreAnimal(a)} detalle={plural(a.cantidad, 'animal', 'animales')} />)}
            </Seccion>
            <Button title="Compartir en PDF" icon="document-text-outline" loading={creando} onPress={compartir} style={{ marginTop: Spacing.xl }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxxl },
  periodos: { flexDirection: 'row', gap: 6, marginBottom: Spacing.md },
  periodo: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: BorderRadius.md, backgroundColor: Colors.surface },
  periodoTxt: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.sm },
  tarjeta: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.base, ...Shadows.small },
});
