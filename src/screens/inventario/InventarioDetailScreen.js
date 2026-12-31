// src/screens/inventario/InventarioDetailScreen.js
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/common';
import { Cifras, Datos, Encabezado, Fila, Pares, Registros } from '../../components/common/Detalle';
import { ICONO_CATEGORIA } from '../../components/common/Icono';
import { Chips, FechaRapida } from '../../components/common/Registro';
import { borrarMovimiento, eliminarProducto, leerProducto, movimientosDe, porAgotarse, registrarMovimiento } from '../../datos/inventario';
import { useDatos } from '../../hooks/useDatos';
import { useFormulario } from '../../hooks/useFormulario';
import { confirmar, faltaDato, intentar } from '../../utils/avisos';
import { fechaCercana, formatDate, todayISO } from '../../utils/fechas';
import { conUnidad, formatCurrency, formatNumber, parseNumero, unidadSingular } from '../../utils/numeros';
import { Colors, Spacing } from '../../utils/theme';

const MOVIMIENTO = {
  salida: { label: 'Se usó', color: Colors.danger, signo: '-' },
  entrada: { label: 'Entró', color: Colors.success, signo: '+' },
  ajuste: { label: 'Conté', color: Colors.info, signo: '' },
};

const FormMovimiento = ({ uid, producto, onListo }) => {
  const { form, set } = useFormulario({ tipo: 'salida', cantidad: '', motivo: '', fecha: todayISO() });
  const [guardando, setGuardando] = useState(false);
  const guardar = async () => {
    const cantidad = parseNumero(form.cantidad);
    const cuenta = form.tipo === 'ajuste';
    if (cantidad === null || cantidad < 0 || (cantidad === 0 && !cuenta)) return faltaDato('Falta la cantidad', 'Escribe un número mayor que cero.');
    if (form.tipo === 'salida' && cantidad > producto.cantidad_actual) return faltaDato('No alcanza', `Solo hay ${conUnidad(producto.cantidad_actual, producto.unidad)}. Si hay más, primero anota "Conté".`);
    setGuardando(true);
    if (await intentar(() => registrarMovimiento(uid, producto.id, { ...form, cantidad, motivo: form.motivo.trim() }))) onListo(); else setGuardando(false);
  };
  return (
    <>
      <Chips value={form.tipo} onChange={set('tipo')} opciones={Object.entries(MOVIMIENTO).map(([value, m]) => ({ value, label: m.label }))} />
      <Input label={form.tipo === 'ajuste' ? `¿Cuánto hay de verdad? (${producto.unidad})` : `¿Cuánto? (${producto.unidad})`} value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Input label="¿Para qué? (opcional)" value={form.motivo} onChangeText={set('motivo')} placeholder="Ej: Maíz, lote 1" />
      <Button title="Guardar" loading={guardando} onPress={guardar} />
    </>
  );
};

const cargar = async (id) => { const [producto, movimientos] = await Promise.all([leerProducto(id), movimientosDe(id)]); return producto && { producto, movimientos }; };

export default function InventarioDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario: { id: uid } } = useAuth();
  const [ficha, recargar] = useDatos(useCallback(() => cargar(id), [id]));
  if (!ficha) return <View style={styles.pantalla} />;
  const { producto: p, movimientos } = ficha;

  return (
    <ScrollView style={styles.pantalla} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Encabezado foto={p.foto} icono={ICONO_CATEGORIA[p.categoria]} titulo={p.nombre} detalle={p.categoria} etiqueta={porAgotarse(p) && { texto: 'Por agotarse', color: Colors.danger }} />
      <View style={styles.cuerpo}>
        <Cifras cifras={[['Hay', conUnidad(p.cantidad_actual, p.unidad)], ['Vale', p.precio_unitario ? formatCurrency(p.precio_unitario * p.cantidad_actual) : 'Sin precio']]} />
        <Registros titulo="Entradas y salidas" vacio="Anota lo que usas para saber cuándo comprar." items={movimientos} formulario={(cerrar) => <FormMovimiento uid={uid} producto={p} onListo={() => { cerrar(); recargar(); }} />}>
          {m => (
            <Fila titulo={MOVIMIENTO[m.tipo].label} detalle={[fechaCercana(m.fecha), m.motivo].filter(Boolean).join(' · ')} valor={`${MOVIMIENTO[m.tipo].signo}${formatNumber(m.cantidad)}`} color={MOVIMIENTO[m.tipo].color}
              onBorrar={m.tipo === 'ajuste' ? null : () => confirmar('Borrar movimiento', 'La cantidad en bodega vuelve a como estaba.', 'Borrar', async () => { await borrarMovimiento(m.id); recargar(); })} />
          )}
        </Registros>
        <Datos datos={[
          ['Avisar cuando queden', p.stock_minimo > 0 && conUnidad(p.stock_minimo, p.unidad)], ['Precio', p.precio_unitario && `${formatCurrency(p.precio_unitario)} por ${unidadSingular(p.unidad)}`],
          ['Proveedor', p.proveedor], ['Está en', p.ubicacion], ['Vence', formatDate(p.fecha_vencimiento)], ['Notas', p.notas],
        ]} />
        <Pares>
          <Button title="Editar" icon="create-outline" variant="secondary" style={{ flex: 1 }} onPress={() => navigation.navigate('InventarioForm', { id })} />
          <Button title="Eliminar" icon="trash-outline" variant="ghost" textStyle={{ color: Colors.danger }} style={{ flex: 1 }}
            onPress={() => confirmar('Eliminar producto', 'Se borra con sus entradas y salidas. Los gastos se conservan.', 'Eliminar', async () => { await eliminarProducto(id); navigation.goBack(); })} />
        </Pares>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  cuerpo: { padding: Spacing.base, gap: Spacing.lg, paddingBottom: Spacing.xxxl },
});
