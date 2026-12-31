// src/screens/finanzas/GastoFormScreen.js
import React, { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { CampoRelacion } from '../../components/common/CampoRelacion';
import { Pares } from '../../components/common/Detalle';
import { ICONO_CATEGORIA } from '../../components/common/Icono';
import { CampoValor, Chips, FechaRapida, Interruptor, MasDetalles, Opciones, PantallaFormulario } from '../../components/common/Registro';
import { CATEGORIAS_GASTO, GASTO_EN_BODEGA } from '../../datos/catalogos';
import { anotadosAntes, categoriasPorUso, eliminarDelLibro, guardarGasto } from '../../datos/finanzas';
import { listarInventario } from '../../datos/inventario';
import { useDatos } from '../../hooks/useDatos';
import { useFormulario } from '../../hooks/useFormulario';
import { confirmar, faltaDato, intentar } from '../../utils/avisos';
import { todayISO } from '../../utils/fechas';
import { formatCurrency, numeroATexto, parseNumero } from '../../utils/numeros';

const NUEVO = 'nuevo';
const VACIO = { categoria: null, descripcion: '', valor: '', cantidad: '', unidad_cantidad: '', fecha: '', proveedor: '', notas: '', foto_factura: null, cultivo_id: null, animal_id: null };

const cargar = async (uid) => {
  const [categorias, antes, productos] = await Promise.all([categoriasPorUso(uid), anotadosAntes('gastos', uid), listarInventario(uid, {})]);
  return { categorias, antes, productos };
};

// gasto: el que se edita. inicial: lo que entendió Flor, para terminarlo a mano
export default function GastoFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const { gasto, inicial } = route.params || {};
  const { form, set, cambiar, reiniciar } = useFormulario(() => {
    const base = gasto || inicial || {};
    return {
      ...Object.fromEntries(Object.keys(VACIO).map(k => [k, base[k] ?? VACIO[k]])), fecha: base.fecha || todayISO(),
      valor: numeroATexto(base.valor), cantidad: numeroATexto(base.cantidad), unidad_cantidad: base.unidad_cantidad || base.unidad || '',
    };
  });
  const [{ categorias, antes, productos }] = useDatos(useCallback(() => cargar(uid), [uid]), { categorias: CATEGORIAS_GASTO, antes: [], productos: [] });
  const [enBodega, setEnBodega] = useState(false);
  const [productoId, setProductoId] = useState(NUEVO);
  const [guardando, setGuardando] = useState(false);

  const categoriaBodega = GASTO_EN_BODEGA[form.categoria];
  const deEsaCategoria = productos.filter(p => p.categoria === categoriaBodega);
  const producto = productos.find(p => p.id === productoId);
  const sugeridos = gasto ? [] : antes.filter(a => a.grupo === form.categoria && a.descripcion !== form.categoria).slice(0, 4);

  const elegirCategoria = (categoria) => { cambiar({ categoria }); setEnBodega(false); setProductoId(NUEVO); };
  const repetir = (descripcion) => {
    const a = sugeridos.find(x => x.descripcion === descripcion);
    cambiar(f => ({ descripcion, proveedor: a.tercero || f.proveedor, unidad_cantidad: a.unidad || f.unidad_cantidad, valor: f.valor || numeroATexto(a.valor) }));
  };

  const guardar = async (otro) => {
    const valor = parseNumero(form.valor);
    const cantidad = parseNumero(form.cantidad);
    if (!(valor > 0)) return faltaDato('Falta el valor', 'Escribe cuánto fue el gasto.');
    if (!form.categoria) return faltaDato('Falta la categoría', 'Elige en qué se gastó.');
    if (enBodega && !(cantidad > 0)) return faltaDato('Falta la cantidad', 'Escribe cuánto compraste para sumarlo al inventario.');
    if (enBodega && !producto && !form.unidad_cantidad.trim()) return faltaDato('Falta la unidad', 'Por ejemplo: kg, bultos o litros.');
    setGuardando(true);
    const descripcion = form.descripcion.trim() || form.categoria;
    const datos = {
      ...form, descripcion, valor, cantidad, unidad_cantidad: (enBodega && producto?.unidad) || form.unidad_cantidad.trim() || null,
      proveedor: form.proveedor.trim() || null, notas: form.notas.trim() || null,
    };
    const bodega = enBodega && !gasto ? (producto ? { productoId } : { nombre: descripcion }) : null;
    const guardado = await intentar(() => guardarGasto(uid, gasto?.id, datos, bodega));
    if (guardado && !otro) return navigation.goBack();
    if (guardado) {
      reiniciar({ ...VACIO, fecha: form.fecha });
      setEnBodega(false);
      Alert.alert('Gasto guardado', `${descripcion}: ${formatCurrency(valor)}`);
    }
    return setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<>
      {!gasto && <Button title="Guardar y otro" variant="secondary" disabled={guardando} onPress={() => guardar(true)} style={{ flex: 1 }} />}
      <Button title={gasto ? 'Guardar cambios' : 'Guardar'} loading={guardando} onPress={() => guardar(false)} style={{ flex: 1 }} />
    </>}>
      <CampoValor value={form.valor} onChange={set('valor')} autoFocus={!gasto && !inicial} />
      <Opciones label="¿En qué?" value={form.categoria} onChange={elegirCategoria} visibles={9} opciones={categorias.map(c => ({ value: c, label: c, icono: ICONO_CATEGORIA[c] }))} />
      {sugeridos.length > 0 && <Chips label="Lo mismo de antes" value={form.descripcion} onChange={repetir} opciones={sugeridos.map(a => ({ value: a.descripcion, label: a.descripcion }))} />}
      <Input label="Descripción (opcional)" value={form.descripcion} onChangeText={set('descripcion')} placeholder="Ej: 2 bultos de abono" />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />

      {categoriaBodega && !gasto && <Interruptor titulo="Sumar al inventario" detalle="Lo comprado queda en bodega" value={enBodega} onChange={setEnBodega} />}
      {enBodega && (
        <>
          {deEsaCategoria.length > 0 && (
            <Chips label="¿Cuál producto?" value={productoId} onChange={setProductoId} opciones={[...deEsaCategoria.map(p => ({ value: p.id, label: p.nombre })), { value: NUEVO, label: 'Producto nuevo' }]} />
          )}
          <Pares>
            <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="100" style={{ flex: 1 }} />
            <Input label="Unidad" value={producto?.unidad ?? form.unidad_cantidad} onChangeText={set('unidad_cantidad')} editable={!producto} placeholder="kg" style={{ flex: 1 }} />
          </Pares>
        </>
      )}

      <MasDetalles abierto={Boolean(gasto)} texto="Agregar proveedor, cultivo o foto">
        <Input label="Proveedor" value={form.proveedor} onChangeText={set('proveedor')} placeholder="¿A quién le compraste?" />
        {!enBodega && (
          <Pares>
            <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="2" style={{ flex: 1 }} />
            <Input label="Unidad" value={form.unidad_cantidad} onChangeText={set('unidad_cantidad')} placeholder="bultos" style={{ flex: 1 }} />
          </Pares>
        )}
        <CampoRelacion uid={uid} form={form} set={set} />
        <CameraButton currentPhoto={form.foto_factura} onPhotoSelected={set('foto_factura')} label="Foto de la factura" />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline />
      </MasDetalles>
      {gasto && (
        <Button title="Eliminar gasto" variant="ghost" icon="trash-outline"
          onPress={() => confirmar('Eliminar gasto', `Se borrará "${gasto.descripcion}".`, 'Eliminar', async () => { await eliminarDelLibro('gastos', gasto.id); navigation.goBack(); })} />
      )}
    </PantallaFormulario>
  );
}
