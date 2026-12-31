// src/screens/cultivos/CultivoDetailScreen.js
import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common';
import { Cifras, Datos, Encabezado, Fila, Pares, Registros } from '../../components/common/Detalle';
import { FormEvento } from '../../components/common/FormEvento';
import { ICONO_EVENTO, iconoCultivo } from '../../components/common/Icono';
import { ESTADO_CULTIVO, EVENTO_CULTIVO, UNIDAD_AREA_CORTA, opciones } from '../../datos/catalogos';
import { borrarEventoCultivo, eliminarCultivo, fichaCultivo, registrarEventoCultivo } from '../../datos/cultivos';
import { useDatos } from '../../hooks/useDatos';
import { confirmar } from '../../utils/avisos';
import { fechaCercana, formatDate } from '../../utils/fechas';
import { formatCurrency, formatNumber } from '../../utils/numeros';
import { Colors, COLOR_ESTADO, Spacing } from '../../utils/theme';

export default function CultivoDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario: { id: uid } } = useAuth();
  const [ficha, recargar] = useDatos(useCallback(() => fichaCultivo(id), [id]));
  if (!ficha) return <View style={styles.pantalla} />;
  const { cultivo: c, eventos, gastos, ingresos } = ficha;
  const anotar = (screen) => navigation.navigate('Finanzas', { screen, params: { inicial: { cultivo_id: id } }, initial: false });

  return (
    <ScrollView style={styles.pantalla} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Encabezado foto={c.imagen} icono={iconoCultivo(c.tipo)} titulo={c.nombre} detalle={c.tipo} etiqueta={{ texto: ESTADO_CULTIVO[c.estado], color: COLOR_ESTADO[c.estado] }} />
      <View style={styles.cuerpo}>
        <Cifras cifras={[['Has invertido', formatCurrency(gastos)], ['Ha dado', formatCurrency(ingresos)]]} />
        <Pares>
          <Button title="Gasto" icon="add" variant="secondary" style={{ flex: 1 }} onPress={() => anotar('GastoForm')} />
          <Button title="Cosecha" icon="add" variant="secondary" style={{ flex: 1 }} onPress={() => anotar('CosechaForm')} />
        </Pares>
        <Datos datos={[
          [ingresos >= gastos ? 'Te va dejando' : 'Le falta por recuperar', gastos || ingresos ? formatCurrency(Math.abs(ingresos - gastos)) : null, ingresos >= gastos ? Colors.success : Colors.textPrimary],
          ['Sembrado', formatDate(c.fecha_siembra)], ['Área', c.area && `${formatNumber(c.area)} ${UNIDAD_AREA_CORTA[c.unidad] || c.unidad}`], ['Notas', c.notas],
        ]} />
        <Registros titulo="Historial" vacio="Anota riegos, abonos, plagas y podas." items={eventos}
          formulario={(cerrar) => (
            <FormEvento tipos={opciones(EVENTO_CULTIVO)} ejemplo="Ej: Urea, 2 bultos" onGuardar={async (evento, gasto) => { await registrarEventoCultivo(uid, c, evento, gasto); cerrar(); recargar(); }} />
          )}>
          {e => (
            <Fila icono={ICONO_EVENTO[e.tipo] || 'nota'} titulo={e.titulo} detalle={fechaCercana(e.fecha)} nota={e.descripcion}
              onBorrar={() => confirmar('Borrar registro', `${e.titulo}.${e.gasto_id ? ' También se borra su gasto.' : ''}`, 'Borrar', async () => { await borrarEventoCultivo(e.id); recargar(); })} />
          )}
        </Registros>
        <Pares>
          <Button title="Editar" icon="create-outline" variant="secondary" style={{ flex: 1 }} onPress={() => navigation.navigate('CultivoForm', { id })} />
          <Button title="Eliminar" icon="trash-outline" variant="ghost" textStyle={{ color: Colors.danger }} style={{ flex: 1 }}
            onPress={() => confirmar('Eliminar cultivo', 'Se borra con su historial. Los gastos, ingresos y cosechas se conservan en tus cuentas.', 'Eliminar', async () => { await eliminarCultivo(id); navigation.goBack(); })} />
        </Pares>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  cuerpo: { padding: Spacing.base, gap: Spacing.lg, paddingBottom: Spacing.xxxl },
});
