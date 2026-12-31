// src/screens/finanzas/IngresoFormScreen.js
import React, { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/common';
import { CampoRelacion } from '../../components/common/CampoRelacion';
import { Pares } from '../../components/common/Detalle';
import { ICONO_INGRESO } from '../../components/common/Icono';
import { CampoValor, Chips, FechaRapida, MasDetalles, Opciones, PantallaFormulario } from '../../components/common/Registro';
import { TIPO_INGRESO, opciones } from '../../datos/catalogos';
import { anotadosAntes, eliminarDelLibro, guardarIngreso } from '../../datos/finanzas';
import { useDatos } from '../../hooks/useDatos';
import { useFormulario } from '../../hooks/useFormulario';
import { confirmar, faltaDato, intentar } from '../../utils/avisos';
import { todayISO } from '../../utils/fechas';
import { formatCurrency, numeroATexto, parseNumero } from '../../utils/numeros';

const VACIO = { tipo: null, descripcion: '', valor_total: '', cantidad: '', unidad: '', fecha: '', comprador: '', notas: '', cultivo_id: null, animal_id: null };

// ingreso: el que se edita. inicial: lo que entendió Flor, para terminarlo a mano
export default function IngresoFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const { ingreso, inicial } = route.params || {};
  const { form, set, cambiar, reiniciar } = useFormulario(() => {
    const base = ingreso || inicial || {};
    return {
      ...Object.fromEntries(Object.keys(VACIO).map(k => [k, base[k] ?? VACIO[k]])), fecha: base.fecha || todayISO(),
      valor_total: numeroATexto(base.valor_total ?? base.valor), cantidad: numeroATexto(base.cantidad),
    };
  });
  const [antes] = useDatos(useCallback(() => anotadosAntes('ingresos', uid), [uid]), []);
  const [guardando, setGuardando] = useState(false);

  const sugeridos = ingreso ? [] : antes.filter(a => a.grupo === form.tipo).slice(0, 4);
  const repetir = (descripcion) => {
    const a = sugeridos.find(x => x.descripcion === descripcion);
    cambiar(f => ({ descripcion, comprador: a.tercero || f.comprador, unidad: a.unidad || f.unidad }));
  };

  const guardar = async (otro) => {
    const valor = parseNumero(form.valor_total);
    const cantidad = parseNumero(form.cantidad);
    if (!(valor > 0)) return faltaDato('Falta el valor', 'Escribe cuánto recibiste.');
    if (!form.tipo) return faltaDato('Falta el tipo', 'Elige por qué fue.');
    setGuardando(true);
    const descripcion = form.descripcion.trim() || TIPO_INGRESO[form.tipo];
    const guardado = await intentar(() => guardarIngreso(uid, ingreso?.id, {
      ...form, descripcion, valor_total: valor, cantidad, precio_unitario: cantidad > 0 ? Math.round((valor / cantidad) * 100) / 100 : null,
      unidad: form.unidad.trim() || null, comprador: form.comprador.trim() || null, notas: form.notas.trim() || null,
    }));
    if (guardado && !otro) return navigation.goBack();
    if (guardado) {
      reiniciar({ ...VACIO, fecha: form.fecha });
      Alert.alert('Ingreso guardado', `${descripcion}: ${formatCurrency(valor)}`);
    }
    return setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<>
      {!ingreso && <Button title="Guardar y otro" variant="secondary" disabled={guardando} onPress={() => guardar(true)} style={{ flex: 1 }} />}
      <Button title={ingreso ? 'Guardar cambios' : 'Guardar'} loading={guardando} onPress={() => guardar(false)} style={{ flex: 1 }} />
    </>}>
      <CampoValor label="¿Cuánto recibiste?" value={form.valor_total} onChange={set('valor_total')} autoFocus={!ingreso && !inicial} />
      <Opciones label="¿Por qué?" value={form.tipo} onChange={set('tipo')} opciones={opciones(TIPO_INGRESO).map(o => ({ ...o, icono: ICONO_INGRESO[o.value] }))} />
      {sugeridos.length > 0 && <Chips label="Lo mismo de antes" value={form.descripcion} onChange={repetir} opciones={sugeridos.map(a => ({ value: a.descripcion, label: a.descripcion }))} />}
      <Input label="Descripción (opcional)" value={form.descripcion} onChangeText={set('descripcion')} placeholder="Ej: Leche de la semana" />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <MasDetalles abierto={Boolean(ingreso)} texto="Agregar comprador, cantidad o cultivo">
        <Input label="Comprador" value={form.comprador} onChangeText={set('comprador')} placeholder="¿A quién le vendiste?" />
        <Pares>
          <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="100" style={{ flex: 1 }} />
          <Input label="Unidad" value={form.unidad} onChangeText={set('unidad')} placeholder="litros" style={{ flex: 1 }} />
        </Pares>
        <CampoRelacion uid={uid} form={form} set={set} cultivo="¿De cuál cultivo?" animal="¿De cuál animal?" />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline />
      </MasDetalles>
      {ingreso && (
        <Button title="Eliminar ingreso" variant="ghost" icon="trash-outline"
          onPress={() => confirmar('Eliminar ingreso', `Se borrará "${ingreso.descripcion}".`, 'Eliminar', async () => { await eliminarDelLibro('ingresos', ingreso.id); navigation.goBack(); })} />
      )}
    </PantallaFormulario>
  );
}
