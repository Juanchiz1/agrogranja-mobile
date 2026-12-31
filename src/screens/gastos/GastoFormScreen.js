// src/screens/gastos/GastoFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, View, StyleSheet } from 'react-native';
import { dbQuery, dbRun, insertRecord, updateRecord, deleteRecord, enTransaccion } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Input, Button, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { CATEGORIAS_GASTO as CATEGORIAS } from '../../flor/contexto';
import { ICONO_CATEGORIA } from '../../components/common/Icono';
import { PantallaFormulario, CampoValor, Opciones, Chips, FechaRapida, MasDetalles, Interruptor } from '../../components/common/Registro';
import { todayISO, nowISO, parseNumero, numeroATexto, formatCurrency } from '../../utils/helpers';

// Categorías que se guardan en bodega y su nombre en Inventario
const EN_INVENTARIO = {
  'Alimento animal': 'Alimento animal', Fertilizantes: 'Fertilizantes', Semillas: 'Semillas', Plaguicidas: 'Plaguicidas',
  Herramientas: 'Herramientas', 'Medicamentos animales': 'Medicamentos veterinarios',
};

const NUEVO = 'nuevo';
const vacio = () => ({
  categoria: null, descripcion: '', valor: '', cantidad: '', unidad_cantidad: '', fecha: todayISO(),
  proveedor: '', notas: '', foto_factura: null, cultivo_id: null, animal_id: null,
});

export default function GastoFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const gasto = route.params?.gasto;
  const [form, setForm] = useState(() => {
    // inicial: lo que entendió Flor, para terminarlo a mano
    const base = gasto || route.params?.inicial || {};
    return {
      ...vacio(), ...Object.fromEntries(Object.keys(vacio()).map(k => [k, base[k] ?? vacio()[k]])),
      valor: numeroATexto(base.valor), cantidad: numeroATexto(base.cantidad), unidad_cantidad: base.unidad_cantidad || base.unidad || '',
    };
  });
  const [categorias, setCategorias] = useState(CATEGORIAS);
  const [frecuentes, setFrecuentes] = useState([]);
  const [cultivos, setCultivos] = useState([]);
  const [animales, setAnimales] = useState([]);
  const [productos, setProductos] = useState([]);
  const [alInventario, setAlInventario] = useState(false);
  const [productoId, setProductoId] = useState(NUEVO);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    (async () => {
      const uid = [usuario.id];
      const [usadas, repetidos, c, a, p] = await Promise.all([
        dbQuery('SELECT categoria FROM gastos WHERE usuario_id=? GROUP BY categoria ORDER BY COUNT(*) DESC', uid),
        dbQuery(`SELECT categoria, descripcion, valor, proveedor, unidad_cantidad, MAX(fecha) AS fecha FROM gastos
                 WHERE usuario_id=? GROUP BY categoria, descripcion ORDER BY fecha DESC LIMIT 60`, uid),
        dbQuery("SELECT id, nombre FROM cultivos WHERE usuario_id=? AND estado='activo' ORDER BY nombre", uid),
        dbQuery("SELECT id, especie, nombre_lote FROM animales WHERE usuario_id=? AND estado='activo' ORDER BY nombre_lote", uid),
        dbQuery('SELECT id, nombre, categoria, unidad FROM inventario WHERE usuario_id=? ORDER BY nombre', uid),
      ]);
      const primero = usadas.map(u => u.categoria).filter(x => CATEGORIAS.includes(x));
      setCategorias([...primero, ...CATEGORIAS.filter(x => !primero.includes(x))]);
      setFrecuentes(repetidos);
      setCultivos([{ value: null, label: 'Ninguno' }, ...c.map(x => ({ value: x.id, label: x.nombre }))]);
      setAnimales([{ value: null, label: 'Ninguno' }, ...a.map(x => ({ value: x.id, label: x.nombre_lote || x.especie }))]);
      setProductos(p);
    })().catch(e => console.warn('[gasto]', e.message));
  }, [usuario.id]);

  const enBodega = EN_INVENTARIO[form.categoria];
  const sugeridos = frecuentes.filter(f => f.categoria === form.categoria && f.descripcion !== form.categoria).slice(0, 4);
  const delMismoTipo = productos.filter(p => p.categoria === enBodega);

  const elegirCategoria = (categoria) => {
    setForm(f => ({ ...f, categoria }));
    setAlInventario(false);
    setProductoId(NUEVO);
  };

  const usarFrecuente = (descripcion) => {
    const f = sugeridos.find(x => x.descripcion === descripcion);
    setForm(p => ({
      ...p, descripcion, proveedor: f.proveedor || p.proveedor, unidad_cantidad: f.unidad_cantidad || p.unidad_cantidad,
      valor: p.valor || numeroATexto(f.valor),
    }));
  };

  const guardar = async (otro) => {
    const valor = parseNumero(form.valor);
    if (!(valor > 0)) { Alert.alert('Falta el valor', 'Escribe cuánto fue el gasto.'); return; }
    if (!form.categoria) { Alert.alert('Falta la categoría', 'Elige en qué se gastó.'); return; }
    const cantidad = parseNumero(form.cantidad);
    if (alInventario && !(cantidad > 0)) { Alert.alert('Falta la cantidad', 'Escribe cuánto compraste para sumarlo al inventario.'); return; }
    const producto = productos.find(p => p.id === productoId);
    if (alInventario && !producto && !form.unidad_cantidad.trim()) { Alert.alert('Falta la unidad', 'Por ejemplo: kg, bultos o litros.'); return; }

    setSaving(true);
    try {
      const descripcion = form.descripcion.trim() || form.categoria;
      const datos = {
        categoria: form.categoria, descripcion, valor, cantidad,
        unidad_cantidad: producto?.unidad || form.unidad_cantidad.trim() || null,
        fecha: form.fecha, proveedor: form.proveedor.trim() || null, notas: form.notas.trim() || null,
        foto_factura: form.foto_factura, cultivo_id: form.cultivo_id, animal_id: form.animal_id,
      };
      await enTransaccion(async () => {
        if (gasto?.id) { await updateRecord('gastos', gasto.id, datos); return; }
        await insertRecord('gastos', { ...datos, usuario_id: usuario.id, creado_en: nowISO() });
        if (!alInventario) return;
        const precio = Math.round((valor / cantidad) * 100) / 100;
        const inventarioId = producto?.id ?? await insertRecord('inventario', {
          usuario_id: usuario.id, nombre: descripcion, categoria: enBodega, unidad: form.unidad_cantidad.trim(),
          proveedor: datos.proveedor, uso_principal: enBodega === 'Alimento animal' || enBodega.startsWith('Medic') ? 'animal' : 'cultivo',
        });
        await dbRun('UPDATE inventario SET cantidad_actual = cantidad_actual + ?, precio_unitario = ?, actualizado_en = ? WHERE id = ?',
          [cantidad, precio, nowISO(), inventarioId]);
        await insertRecord('inventario_movimientos', {
          usuario_id: usuario.id, inventario_id: inventarioId, tipo: 'entrada', cantidad, motivo: 'Compra', fecha: form.fecha,
        });
      });
      if (otro) {
        setForm({ ...vacio(), fecha: form.fecha });
        setAlInventario(false);
        Alert.alert('Gasto guardado', `${descripcion}: ${formatCurrency(valor)}`);
      } else navigation.goBack();
    } catch (e) {
      console.warn('[gasto]', e.message);
      Alert.alert('No se pudo guardar', 'Inténtalo de nuevo.');
    } finally { setSaving(false); }
  };

  const eliminar = () => Alert.alert('Eliminar gasto', `Se borrará "${gasto.descripcion}".`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => { await deleteRecord('gastos', gasto.id); navigation.goBack(); } },
  ]);

  return (
    <PantallaFormulario pie={<>
      {!gasto && <Button title="Guardar y otro" variant="secondary" disabled={saving} onPress={() => guardar(true)} style={styles.boton} />}
      <Button title={gasto ? 'Guardar cambios' : 'Guardar'} loading={saving} onPress={() => guardar(false)} style={styles.boton} />
    </>}>
      <CampoValor value={form.valor} onChange={set('valor')} autoFocus={!gasto && !route.params?.inicial} />
      <Opciones label="¿En qué?" value={form.categoria} onChange={elegirCategoria} visibles={9}
        opciones={categorias.map(c => ({ value: c, label: c, icono: ICONO_CATEGORIA[c] }))} />
      {sugeridos.length > 0 && !gasto && (
        <Chips label="Lo mismo de antes" value={form.descripcion} onChange={usarFrecuente}
          opciones={sugeridos.map(f => ({ value: f.descripcion, label: f.descripcion }))} />
      )}
      <Input label="Descripción (opcional)" value={form.descripcion} onChangeText={set('descripcion')} placeholder="Ej: 2 bultos de abono" />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />

      {enBodega && !gasto && (
        <Interruptor titulo="Sumar al inventario" detalle="Lo comprado queda en bodega" value={alInventario} onChange={setAlInventario} />
      )}
      {alInventario && (
        <>
          {delMismoTipo.length > 0 && (
            <Chips label="¿Cuál producto?" value={productoId} onChange={setProductoId}
              opciones={[...delMismoTipo.map(p => ({ value: p.id, label: p.nombre })), { value: NUEVO, label: 'Producto nuevo' }]} />
          )}
          <View style={styles.fila}>
            <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="100" style={{ flex: 1 }} />
            {productoId === NUEVO
              ? <Input label="Unidad" value={form.unidad_cantidad} onChangeText={set('unidad_cantidad')} placeholder="kg" style={{ flex: 1 }} />
              : <Input label="Unidad" value={productos.find(p => p.id === productoId)?.unidad} editable={false} style={{ flex: 1 }} />}
          </View>
        </>
      )}

      <MasDetalles abierto={Boolean(gasto)} texto="Agregar proveedor, cultivo o foto">
        <Input label="Proveedor" value={form.proveedor} onChangeText={set('proveedor')} placeholder="¿A quién le compraste?" />
        {!alInventario && (
          <View style={styles.fila}>
            <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="2" style={{ flex: 1 }} />
            <Input label="Unidad" value={form.unidad_cantidad} onChangeText={set('unidad_cantidad')} placeholder="bultos" style={{ flex: 1 }} />
          </View>
        )}
        <SelectField label="¿Para cuál cultivo?" value={form.cultivo_id} options={cultivos} onSelect={set('cultivo_id')} />
        <SelectField label="¿Para cuál animal?" value={form.animal_id} options={animales} onSelect={set('animal_id')} />
        <CameraButton currentPhoto={form.foto_factura} onPhotoSelected={set('foto_factura')} label="Foto de la factura" />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline numberOfLines={3} />
      </MasDetalles>
      {gasto && <Button title="Eliminar gasto" variant="ghost" icon="trash-outline" onPress={eliminar} />}
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 8 },
  boton: { flex: 1 },
});
