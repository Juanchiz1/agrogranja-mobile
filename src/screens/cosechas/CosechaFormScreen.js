// src/screens/cosechas/CosechaFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, View } from 'react-native';
import { dbQuery, insertRecord, updateRecord, enTransaccion } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Input, Button } from '../../components/common';
import { PantallaFormulario, Chips, FechaRapida, Interruptor, MasDetalles } from '../../components/common/Registro';
import { CameraButton } from '../../components/common/CameraModal';
import { DateField } from '../../components/common/DateField';
import { Spacing } from '../../utils/theme';
import { todayISO, nowISO, parseNumero, numeroATexto, conMiles, formatCurrency, unidadSingular } from '../../utils/helpers';

const CALIDADES = ['excelente','buena','regular','mala'].map(c => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }));
const DESTINOS = [
  { value: 'venta', label: 'Venta' }, { value: 'plaza_mercado', label: 'Plaza de mercado' },
  { value: 'autoconsumo', label: 'Autoconsumo' }, { value: 'almacenamiento', label: 'Almacenamiento' },
  { value: 'exportacion', label: 'Exportación' }, { value: 'otro', label: 'Otro' },
];

export default function CosechaFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  
  const cosecha = route.params?.cosecha;
  const [form, setForm] = useState({
    producto: '', cantidad: '', unidad: 'kg', precio_unitario: '',
    fecha_cosecha: todayISO(), calidad: 'buena', destino: 'venta',
    comprador: '', observaciones: '', foto: null, cultivo_id: null,
    merma_porcentaje: '', almacen_ubicacion: '', almacen_hasta: '',
  });
  const [cultivos, setCultivos] = useState([]);
  const [comoIngreso, setComoIngreso] = useState(true);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    loadCultivos();
    if (cosecha) setForm({
      producto: cosecha.producto || '', cantidad: numeroATexto(cosecha.cantidad),
      unidad: cosecha.unidad || 'kg', precio_unitario: cosecha.precio_unitario ? numeroATexto(cosecha.precio_unitario) : '',
      fecha_cosecha: cosecha.fecha_cosecha || todayISO(), calidad: cosecha.calidad || 'buena',
      destino: cosecha.destino || 'venta', comprador: cosecha.comprador || '',
      observaciones: cosecha.observaciones || '', foto: cosecha.foto || null,
      cultivo_id: cosecha.cultivo_id || null, merma_porcentaje: cosecha.merma_porcentaje ? numeroATexto(cosecha.merma_porcentaje) : '',
      almacen_ubicacion: cosecha.almacen_ubicacion || '', almacen_hasta: cosecha.almacen_hasta || '',
    });
  }, []);

  const loadCultivos = async () => {
    const c = await dbQuery('SELECT id, nombre, tipo FROM cultivos WHERE usuario_id=? ORDER BY estado, nombre', [usuario.id]);
    setCultivos([{ value: null, label: 'Ninguno' }, ...c.map(x => ({ value: x.id, label: x.nombre, tipo: x.tipo }))]);
  };

  const elegirCultivo = (id) => {
    const cultivo = cultivos.find(c => c.value === id);
    setForm(f => ({ ...f, cultivo_id: id, producto: f.producto.trim() && !cultivos.some(c => c.tipo === f.producto) ? f.producto : cultivo?.tipo || '' }));
  };

  const seVende = form.destino === 'venta' || form.destino === 'plaza_mercado';
  const total = (parseNumero(form.cantidad) || 0) * (parseNumero(form.precio_unitario) || 0);
  const puedeSerIngreso = seVende && total > 0 && !cosecha?.ingreso_creado;
  const crearIngreso = puedeSerIngreso && comoIngreso;

  const handleSave = async () => {
    if (!form.producto.trim()) { Alert.alert('Requerido', 'El producto es requerido.'); return; }
    if (!(parseNumero(form.cantidad) > 0)) { Alert.alert('Requerido', 'La cantidad es requerida.'); return; }
    setSaving(true);
    try {
      const cant = parseNumero(form.cantidad);
      const precio = form.precio_unitario ? parseNumero(form.precio_unitario) : null;
      const data = {
        producto: form.producto.trim(), cantidad: cant, unidad: form.unidad,
        precio_unitario: precio, valor_estimado: precio ? cant * precio : null,
        fecha_cosecha: form.fecha_cosecha, calidad: form.calidad, destino: form.destino,
        comprador: form.comprador.trim() || null, observaciones: form.observaciones.trim() || null,
        foto: form.foto, cultivo_id: form.cultivo_id,
        merma_porcentaje: form.merma_porcentaje ? parseNumero(form.merma_porcentaje) : null,
        almacen_ubicacion: form.almacen_ubicacion.trim() || null,
        almacen_hasta: form.almacen_hasta || null,
      };
      await enTransaccion(async () => {
        const id = cosecha?.id ?? await insertRecord('cosechas', { ...data, usuario_id: usuario.id });
        if (cosecha?.id) await updateRecord('cosechas', id, { ...data, actualizado_en: nowISO() });
        if (!crearIngreso) return;
        await insertRecord('ingresos', {
          usuario_id: usuario.id, tipo: 'cosecha_propia', descripcion: data.producto, valor_total: data.valor_estimado,
          cantidad: cant, unidad: data.unidad, precio_unitario: precio, fecha: data.fecha_cosecha, comprador: data.comprador,
          cultivo_id: data.cultivo_id, cosecha_id: id,
        });
        await updateRecord('cosechas', id, { ingreso_creado: 1 });
      });
      navigation.goBack();
    } catch { Alert.alert('Error', 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  return (
    <PantallaFormulario>
      {cultivos.length > 1 && (
        <Chips label="¿De cuál cultivo?" value={form.cultivo_id} onChange={elegirCultivo} opciones={cultivos} />
      )}
      <Input label="Producto" value={form.producto} onChangeText={set('producto')} placeholder="Ej: Plátano dominico" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="100" style={{ flex: 1 }} />
        <Input label="Unidad" value={form.unidad} onChangeText={set('unidad')} placeholder="kg" style={{ flex: 1 }} />
      </View>
      <FechaRapida value={form.fecha_cosecha} onChange={set('fecha_cosecha')} />
      <Chips label="¿Para dónde va?" value={form.destino} onChange={set('destino')} opciones={DESTINOS} />
      {seVende && (
        <>
          <Input label={`Precio por ${unidadSingular(form.unidad.trim()) || 'unidad'} ($)`} value={conMiles(form.precio_unitario)} onChangeText={set('precio_unitario')} keyboardType="decimal-pad" placeholder="1.200" />
          {puedeSerIngreso && (
            <Interruptor titulo={`Anotar ingreso de ${formatCurrency(total)}`} detalle="Así no tienes que registrarlo dos veces" value={comoIngreso} onChange={setComoIngreso} />
          )}
        </>
      )}
      <MasDetalles abierto={Boolean(cosecha)} texto="Agregar comprador, calidad o foto">
        {seVende && <Input label="Comprador" value={form.comprador} onChangeText={set('comprador')} placeholder="¿A quién le vendiste?" />}
        <Chips label="Calidad" value={form.calidad} onChange={set('calidad')} opciones={CALIDADES} />
        <Input label="Pérdida (%)" value={form.merma_porcentaje} onChangeText={set('merma_porcentaje')} keyboardType="decimal-pad" placeholder="5" />
        {form.destino === 'almacenamiento' && (
          <>
            <Input label="¿Dónde se guarda?" value={form.almacen_ubicacion} onChangeText={set('almacen_ubicacion')} placeholder="Bodega, silo" />
            <DateField label="Guardado hasta" value={form.almacen_hasta} onChange={set('almacen_hasta')} opcional />
          </>
        )}
        <Input label="Notas" value={form.observaciones} onChangeText={set('observaciones')} multiline numberOfLines={3} />
        <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto de la cosecha" />
      </MasDetalles>
        <Button title={saving ? 'Guardando...' : 'Guardar cosecha'} onPress={handleSave} loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />
    </PantallaFormulario>
  );
}
