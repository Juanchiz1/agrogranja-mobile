// src/screens/inventario/InventarioFormScreen.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { DateField } from '../../components/common/DateField';
import { Pares } from '../../components/common/Detalle';
import { ICONO_CATEGORIA } from '../../components/common/Icono';
import { CampoPlata, Chips, MasDetalles, Opciones, PantallaFormulario } from '../../components/common/Registro';
import { CATEGORIAS_INVENTARIO, USO_INVENTARIO, opciones } from '../../datos/catalogos';
import { guardarProducto, leerProducto } from '../../datos/inventario';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { numeroATexto, parseNumero } from '../../utils/numeros';

const TEXTOS = ['nombre', 'unidad', 'proveedor', 'fecha_vencimiento', 'notas', 'ubicacion'];
const NUMEROS = ['cantidad_actual', 'stock_minimo', 'precio_unitario'];
const VACIO = { categoria: null, uso_principal: 'cultivo', foto: null, ...Object.fromEntries([...TEXTOS, ...NUMEROS].map(k => [k, ''])) };

export default function InventarioFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const id = route.params?.id;
  const { form, set, reiniciar } = useFormulario(VACIO);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (id) leerProducto(id).then(p => p && reiniciar({
      ...Object.fromEntries(Object.keys(VACIO).map(k => [k, p[k] ?? VACIO[k]])), ...Object.fromEntries(NUMEROS.map(k => [k, numeroATexto(p[k])])),
    })).catch(e => console.warn('[producto]', e.message));
  }, [id, reiniciar]);

  const guardar = async () => {
    if (!form.nombre.trim()) return faltaDato('Falta el nombre', 'Escribe qué producto es.');
    if (!form.categoria) return faltaDato('Falta la categoría', 'Elige una.');
    if (!form.unidad.trim()) return faltaDato('Falta la unidad', 'Por ejemplo: kg, bultos o litros.');
    setGuardando(true);
    const datos = {
      ...Object.fromEntries(TEXTOS.map(k => [k, form[k].trim() || null])), categoria: form.categoria, uso_principal: form.uso_principal, foto: form.foto,
      cantidad_actual: parseNumero(form.cantidad_actual) || 0, stock_minimo: parseNumero(form.stock_minimo) || 0, precio_unitario: parseNumero(form.precio_unitario),
    };
    if (await intentar(() => guardarProducto(uid, id, datos))) navigation.goBack(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      <Input label="Producto" value={form.nombre} onChangeText={set('nombre')} placeholder="Ej: Urea" />
      <Opciones label="Categoría" value={form.categoria} onChange={set('categoria')} opciones={CATEGORIAS_INVENTARIO.map(c => ({ value: c, label: c, icono: ICONO_CATEGORIA[c] }))} />
      <Pares>
        <Input label="¿Cuánto hay?" value={form.cantidad_actual} onChangeText={set('cantidad_actual')} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Input label="Unidad" value={form.unidad} onChangeText={set('unidad')} placeholder="kg, bultos" style={{ flex: 1 }} />
      </Pares>
      <Input label="Avisarme cuando queden" value={form.stock_minimo} onChangeText={set('stock_minimo')} keyboardType="decimal-pad" placeholder="0" />
      <MasDetalles abierto={Boolean(id)} texto="Agregar precio, proveedor o vencimiento">
        <CampoPlata label="Precio por unidad" value={form.precio_unitario} onChange={set('precio_unitario')} />
        <Input label="Proveedor" value={form.proveedor} onChangeText={set('proveedor')} />
        <DateField label="¿Cuándo vence?" value={form.fecha_vencimiento} onChange={set('fecha_vencimiento')} opcional />
        <Input label="¿Dónde está?" value={form.ubicacion} onChangeText={set('ubicacion')} placeholder="Bodega, estante" />
        <Chips label="Se usa en" value={form.uso_principal} onChange={set('uso_principal')} opciones={opciones(USO_INVENTARIO)} />
        <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto" />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline />
      </MasDetalles>
    </PantallaFormulario>
  );
}
