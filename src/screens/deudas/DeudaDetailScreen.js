// src/screens/deudas/DeudaDetailScreen.js
import React, { useCallback, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common';
import { Datos, Fila, Pares, Registros } from '../../components/common/Detalle';
import { CampoValor, FechaRapida, Interruptor } from '../../components/common/Registro';
import { borrarAbono, eliminarDeuda, guardarAbono, leerDeuda, listarAbonos } from '../../datos/deudas';
import { useDatos } from '../../hooks/useDatos';
import { useFormulario } from '../../hooks/useFormulario';
import { confirmar, faltaDato, intentar } from '../../utils/avisos';
import { fechaCercana, formatDate, todayISO } from '../../utils/fechas';
import { formatCurrency, numeroATexto, parseNumero } from '../../utils/numeros';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

const cargar = async (id) => { const [deuda, abonos] = await Promise.all([leerDeuda(id), listarAbonos(id)]); return deuda && { deuda, abonos }; };

const FormAbono = ({ deuda, onListo, onCancelar }) => {
  const { form, set } = useFormulario({ valor: numeroATexto(deuda.saldo), fecha: todayISO(), enCuentas: true });
  const [guardando, setGuardando] = useState(false);
  const guardar = async () => {
    const valor = parseNumero(form.valor);
    if (!(valor > 0)) return faltaDato('Falta el valor', 'Escribe de cuánto fue el pago.');
    if (valor > deuda.saldo) return faltaDato('Revisa el valor', `Solo faltan ${formatCurrency(deuda.saldo)}.`);
    setGuardando(true);
    if (await intentar(() => guardarAbono(deuda, { ...form, valor }))) onListo(); else setGuardando(false);
  };
  return (
    <View style={styles.pago}>
      <CampoValor label="¿Cuánto pagó?" value={form.valor} onChange={set('valor')} />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Interruptor titulo={deuda.tipo === 'me_deben' ? 'Anotarlo como ingreso' : `Anotarlo como gasto en ${deuda.categoria || 'Otro'}`} detalle="Apágalo si ya estaba en tus cuentas" value={form.enCuentas} onChange={set('enCuentas')} />
      <Pares>
        <Button title="Cancelar" variant="secondary" onPress={onCancelar} style={{ flex: 1 }} />
        <Button title="Guardar pago" loading={guardando} onPress={guardar} style={{ flex: 1 }} />
      </Pares>
    </View>
  );
};

export default function DeudaDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [pagando, setPagando] = useState(false);
  const [ficha, recargar] = useDatos(useCallback(() => cargar(id), [id]));
  if (!ficha) return <View style={styles.pantalla} />;
  const { deuda: d, abonos } = ficha;
  const meDeben = d.tipo === 'me_deben';
  const recordar = () => Share.share({
    message: `Hola, ${d.persona}. Te recuerdo el saldo de ${formatCurrency(d.saldo)}${d.concepto ? ` por ${d.concepto.toLowerCase()}` : ''}. Gracias. ${usuario.nombre_finca || usuario.nombre}`,
  }).catch(() => {});

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.saldo}>
        <Text style={styles.saldoTxt}>{d.saldo <= 0 ? 'A paz y salvo' : meDeben ? `${d.persona} te debe` : `Le debes a ${d.persona}`}</Text>
        <Text style={styles.saldoVal} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(Math.max(0, d.saldo))}</Text>
        <View style={styles.barra}><View style={[styles.avance, { width: `${Math.min(100, Math.round((1 - d.saldo / d.valor) * 100))}%` }]} /></View>
        <Text style={styles.saldoTxt}>Pagado {formatCurrency(d.valor - d.saldo)} de {formatCurrency(d.valor)}</Text>
      </View>

      {d.saldo > 0 && !pagando && (
        <Pares>
          <Button title={meDeben ? 'Me pagó' : 'Le pagué'} icon="checkmark-circle-outline" onPress={() => setPagando(true)} style={{ flex: 1 }} />
          {meDeben && <Button title="Recordarle" variant="secondary" icon="chatbubble-outline" onPress={recordar} style={{ flex: 1 }} />}
        </Pares>
      )}
      {pagando && <FormAbono deuda={d} onCancelar={() => setPagando(false)} onListo={() => { setPagando(false); recargar(); }} />}

      <Datos datos={[['Por', d.concepto], ['Desde', formatDate(d.fecha)], ['Hasta', formatDate(d.fecha_limite)]]} />
      {abonos.length > 0 && (
        <Registros titulo="Pagos" items={abonos}>
          {a => <Fila titulo={fechaCercana(a.fecha)} valor={formatCurrency(a.valor)}
            onBorrar={() => confirmar('Borrar pago', `${formatCurrency(a.valor)}.${a.ingreso_id || a.gasto_id ? ' También sale de las cuentas.' : ''}`, 'Borrar', async () => { await borrarAbono(a.id); recargar(); })} />}
        </Registros>
      )}
      <Pares>
        <Button title="Editar" variant="secondary" icon="create-outline" style={{ flex: 1 }} onPress={() => navigation.navigate('DeudaForm', { deuda: d })} />
        <Button title="Eliminar" variant="ghost" icon="trash-outline" textStyle={{ color: Colors.danger }} style={{ flex: 1 }}
          onPress={() => confirmar('Eliminar fiado', 'Se borra con sus pagos. Los ingresos y gastos que ya se anotaron quedan en las cuentas.', 'Eliminar', async () => { await eliminarDeuda(id); navigation.goBack(); })} />
      </Pares>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, gap: Spacing.lg, paddingBottom: Spacing.xxxl },
  saldo: { padding: Spacing.lg, borderRadius: BorderRadius.lg, backgroundColor: Colors.primary },
  saldoTxt: { fontSize: 14, color: Colors.secondaryLight },
  saldoVal: { fontSize: 34, fontWeight: '800', color: Colors.white, marginVertical: 4 },
  barra: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden', marginVertical: 8 },
  avance: { height: 8, borderRadius: 4, backgroundColor: Colors.positivoOscuro },
  pago: { padding: Spacing.base, borderRadius: BorderRadius.lg, backgroundColor: Colors.surface, ...Shadows.small },
});
