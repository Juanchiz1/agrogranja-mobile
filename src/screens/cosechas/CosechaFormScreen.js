// src/screens/cosechas/CosechaFormScreen.js
import React, { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { DateField } from '../../components/common/DateField';
import { Pares } from '../../components/common/Detalle';
import { CampoPlata, Chips, FechaRapida, Interruptor, MasDetalles, PantallaFormulario } from '../../components/common/Registro';
import { CALIDAD_COSECHA, DESTINO_COSECHA, opciones } from '../../datos/catalogos';
import { eliminarCosecha, guardarCosecha, listarCultivos } from '../../datos/cultivos';
import { useDatos } from '../../hooks/useDatos';
import { useFormulario } from '../../hooks/useFormulario';
import { confirmar, faltaDato, intentar } from '../../utils/avisos';
import { todayISO } from '../../utils/fechas';
import { formatCurrency, numeroATexto, parseNumero, unidadSingular } from '../../utils/numeros';

const NUMEROS = ['cantidad', 'precio_unitario', 'merma_porcentaje'];
const VACIO = {
  producto: '', cantidad: '', unidad: 'kg', precio_unitario: '', fecha_cosecha: '', calidad: 'buena', destino: 'venta', comprador: '',
  observaciones: '', foto: null, cultivo_id: null, merma_porcentaje: '', almacen_ubicacion: '', almacen_hasta: '',
};

export default function CosechaFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const { cosecha, inicial } = route.params || {};
  const { form, set, cambiar } = useFormulario(() => {
    const base = { ...VACIO, fecha_cosecha: todayISO(), ...inicial, ...cosecha };
    return { ...Object.fromEntries(Object.keys(VACIO).map(k => [k, base[k] ?? VACIO[k]])), ...Object.fromEntries(NUMEROS.map(k => [k, numeroATexto(base[k])])) };
  });
  const [cultivos] = useDatos(useCallback(() => listarCultivos(uid), [uid]), []);
  const [comoIngreso, setComoIngreso] = useState(true);
  const [guardando, setGuardando] = useState(false);

  // El producto se llena solo con el cultivo, salvo que se haya escrito otro
  const delCultivo = cultivos.find(c => c.id === form.cultivo_id)?.tipo;
  const producto = form.producto || delCultivo || '';
  const seVende = form.destino === 'venta' || form.destino === 'plaza_mercado';
  const cantidad = parseNumero(form.cantidad);
  const precio = seVende ? parseNumero(form.precio_unitario) : null;
  const total = (cantidad || 0) * (precio || 0);
  const puedeSerIngreso = total > 0 && !cosecha?.ingreso_creado;

  const guardar = async () => {
    if (!producto.trim()) return faltaDato('Falta el producto', 'Escribe qué cosechaste.');
    if (!(cantidad > 0)) return faltaDato('Falta la cantidad', 'Escribe cuánto recogiste.');
    setGuardando(true);
    const datos = {
      ...form, producto: producto.trim(), cantidad, unidad: form.unidad.trim() || 'kg', precio_unitario: precio, valor_estimado: total || null, merma_porcentaje: parseNumero(form.merma_porcentaje),
      ...Object.fromEntries(['comprador', 'observaciones', 'almacen_ubicacion', 'almacen_hasta'].map(k => [k, form[k].trim() || null])),
    };
    if (await intentar(() => guardarCosecha(uid, cosecha?.id, datos, puedeSerIngreso && comoIngreso))) navigation.goBack(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title={cosecha ? 'Guardar cambios' : 'Guardar cosecha'} loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      {cultivos.length > 0 && (
        <Chips label="¿De cuál cultivo?" value={form.cultivo_id} onChange={cultivo_id => cambiar({ cultivo_id, producto: '' })}
          opciones={[...cultivos.map(c => ({ value: c.id, label: c.nombre })), { value: null, label: 'Otro' }]} />
      )}
      <Input label="Producto" value={producto} onChangeText={set('producto')} placeholder="Ej: Plátano" />
      <Pares>
        <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="100" style={{ flex: 1 }} />
        <Input label="Unidad" value={form.unidad} onChangeText={set('unidad')} placeholder="kg" style={{ flex: 1 }} />
      </Pares>
      <FechaRapida value={form.fecha_cosecha} onChange={set('fecha_cosecha')} />
      <Chips label="¿Para dónde va?" value={form.destino} onChange={set('destino')} opciones={opciones(DESTINO_COSECHA)} />
      {seVende && <CampoPlata label={`Precio por ${unidadSingular(form.unidad.trim()) || 'unidad'}`} value={form.precio_unitario} onChange={set('precio_unitario')} placeholder="1.200" />}
      {puedeSerIngreso && <Interruptor titulo={`Anotar ingreso de ${formatCurrency(total)}`} detalle="Así no tienes que registrarlo dos veces" value={comoIngreso} onChange={setComoIngreso} />}
      <MasDetalles abierto={Boolean(cosecha)} texto="Agregar comprador, calidad o foto">
        {seVende && <Input label="Comprador" value={form.comprador} onChangeText={set('comprador')} />}
        <Chips label="Calidad" value={form.calidad} onChange={set('calidad')} opciones={opciones(CALIDAD_COSECHA)} />
        <Input label="Se perdió (%)" value={form.merma_porcentaje} onChangeText={set('merma_porcentaje')} keyboardType="decimal-pad" placeholder="5" />
        {form.destino === 'almacenamiento' && (
          <>
            <Input label="¿Dónde se guarda?" value={form.almacen_ubicacion} onChangeText={set('almacen_ubicacion')} placeholder="Bodega, silo" />
            <DateField label="Guardado hasta" value={form.almacen_hasta} onChange={set('almacen_hasta')} opcional />
          </>
        )}
        <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto" />
        <Input label="Notas" value={form.observaciones} onChangeText={set('observaciones')} multiline />
      </MasDetalles>
      {cosecha && (
        <Button title="Eliminar cosecha" variant="ghost" icon="trash-outline"
          onPress={() => confirmar('Eliminar cosecha', cosecha.ingreso_creado ? 'También se borra el ingreso que se anotó con ella.' : 'No se puede recuperar.', 'Eliminar', async () => { await eliminarCosecha(cosecha.id); navigation.goBack(); })} />
      )}
    </PantallaFormulario>
  );
}
