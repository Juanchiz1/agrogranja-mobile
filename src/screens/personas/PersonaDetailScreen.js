// src/screens/personas/PersonaDetailScreen.js
import React, { useCallback, useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common';
import { Cifras, Datos, Encabezado, Fila, Pares, Pestanas, Registros } from '../../components/common/Detalle';
import { ICONO_PERSONA } from '../../components/common/Icono';
import { FormLabor, FormPago } from './registros';
import { CONTRATO, METODO_PAGO, TIPO_PERSONA } from '../../datos/catalogos';
import { borrarLabor, borrarPago, eliminarPersona, fichaPersona } from '../../datos/personas';
import { useDatos } from '../../hooks/useDatos';
import { confirmar } from '../../utils/avisos';
import { fechaCercana, formatDate } from '../../utils/fechas';
import { formatCurrency, formatNumber } from '../../utils/numeros';
import { Colors, Spacing } from '../../utils/theme';

const conIndicativo = (telefono) => { const n = telefono.replace(/\D/g, ''); return n.length === 10 ? `57${n}` : n; };

export default function PersonaDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario: { id: uid } } = useAuth();
  const [pestana, setPestana] = useState('cuentas');
  const [ficha, recargar] = useDatos(useCallback(() => fichaPersona(id), [id]));
  if (!ficha) return <View style={styles.pantalla} />;
  const { persona: p, labores, pagos, pagado, saldo } = ficha;
  const listo = (cerrar) => () => { cerrar(); recargar(); };
  const borrar = (titulo, detalle, accion) => () => confirmar(titulo, detalle, 'Borrar', async () => { await accion(); recargar(); });

  return (
    <View style={styles.pantalla}>
      <Encabezado foto={p.foto} icono={ICONO_PERSONA[p.tipo]} titulo={p.nombre} detalle={[TIPO_PERSONA[p.tipo], p.cargo].filter(Boolean).join(' · ')} />
      <Pestanas pestanas={[['cuentas', 'Jornales y pagos'], ['datos', 'Datos']]} value={pestana} onChange={setPestana} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {pestana === 'cuentas' && (
          <>
            <Cifras cifras={[[saldo >= 0 ? 'Le debes' : 'Le adelantaste', formatCurrency(Math.abs(saldo))], ['Le has pagado', formatCurrency(pagado)]]} />
            <Registros titulo="Labores" vacio="Anota cada día de trabajo y la app suma lo que le debes." items={labores} formulario={(cerrar) => <FormLabor uid={uid} persona={p} onListo={listo(cerrar)} />}>
              {l => (
                <Fila titulo={l.descripcion} detalle={[fechaCercana(l.fecha), l.horas && `${formatNumber(l.horas)} horas`].filter(Boolean).join(' · ')} valor={l.total_pagar ? formatCurrency(l.total_pagar) : null}
                  onBorrar={borrar('Borrar labor', l.descripcion, () => borrarLabor(l.id))} />
              )}
            </Registros>
            <Registros titulo="Pagos" vacio="Cada pago queda también en Gastos." items={pagos} formulario={(cerrar) => <FormPago uid={uid} persona={p} saldo={saldo} onListo={listo(cerrar)} />}>
              {g => <Fila titulo={g.concepto} detalle={[fechaCercana(g.fecha), METODO_PAGO[g.metodo_pago]].filter(Boolean).join(' · ')} valor={formatCurrency(g.valor)}
                onBorrar={borrar('Borrar pago', `${formatCurrency(g.valor)}.${g.gasto_id ? ' También se borra de Gastos.' : ''}`, () => borrarPago(g.id))} />}
            </Registros>
          </>
        )}
        {pestana === 'datos' && (
          <>
            {p.telefono ? (
              <Pares>
                <Button title="Llamar" icon="call-outline" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${p.telefono}`)} />
                <Button title="WhatsApp" icon="logo-whatsapp" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://wa.me/${conIndicativo(p.telefono)}`)} />
              </Pares>
            ) : null}
            <Datos datos={[
              ['Teléfono', p.telefono], ['Correo', p.email], ['Documento', p.documento], ['Dirección', p.direccion], ['Contrato', p.tipo_contrato && CONTRATO.find(c => c.value === p.tipo_contrato)?.label],
              ['Jornal', p.valor_jornal && formatCurrency(p.valor_jornal)], ['Sueldo al mes', p.valor_mensual && formatCurrency(p.valor_mensual)], ['Entró', formatDate(p.fecha_ingreso)], ['Labores', p.labores], ['Notas', p.notas],
            ]} />
            <Pares>
              <Button title="Editar" icon="create-outline" variant="secondary" style={{ flex: 1 }} onPress={() => navigation.navigate('PersonaForm', { id })} />
              <Button title="Eliminar" icon="trash-outline" variant="ghost" textStyle={{ color: Colors.danger }} style={{ flex: 1 }}
                onPress={() => confirmar('Eliminar persona', 'Se borra con sus labores y pagos. Los gastos ya anotados se conservan.', 'Eliminar', async () => { await eliminarPersona(id); navigation.goBack(); })} />
            </Pares>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, gap: Spacing.lg, paddingBottom: Spacing.xxxl },
});
