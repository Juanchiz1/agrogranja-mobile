// src/screens/animales/registros/Salida.js
// Venta o muerte de un animal, o de una parte del lote.
import React, { useState } from 'react';
import { Text } from 'react-native';
import { Button, Input } from '../../../components/common';
import { CampoValor, Chips, FechaRapida } from '../../../components/common/Registro';
import { registrarSalida } from '../../../datos/animales';
import { useFormulario } from '../../../hooks/useFormulario';
import { faltaDato, intentar } from '../../../utils/avisos';
import { todayISO } from '../../../utils/fechas';
import { parseEntero, parseNumero, plural } from '../../../utils/numeros';
import { Colors } from '../../../utils/theme';

export const FormSalida = ({ uid, animal, motivo: inicial = 'venta', onListo }) => {
  const { form, set } = useFormulario({ motivo: inicial, cantidad: animal.cantidad > 1 ? '' : '1', valor: '', fecha: todayISO(), detalle: '' });
  const [guardando, setGuardando] = useState(false);
  const vendio = form.motivo === 'venta';
  const cantidad = parseEntero(form.cantidad);

  const guardar = async () => {
    const valor = parseNumero(form.valor);
    if (!(cantidad > 0)) return faltaDato('Falta la cantidad', 'Escribe cuántos animales.');
    if (cantidad > animal.cantidad) return faltaDato('Revisa la cantidad', `En este lote hay ${plural(animal.cantidad, 'animal', 'animales')}.`);
    if (vendio && !(valor > 0)) return faltaDato('Falta el valor', 'Escribe cuánto recibiste en total.');
    setGuardando(true);
    const datos = { motivo: form.motivo, cantidad, fecha: form.fecha, valor, comprador: vendio ? form.detalle.trim() : null, detalle: vendio ? null : form.detalle.trim() };
    if (await intentar(() => registrarSalida(uid, animal, datos))) onListo(); else setGuardando(false);
  };

  return (
    <>
      <Chips value={form.motivo} onChange={set('motivo')} opciones={[{ value: 'venta', label: 'Se vendió' }, { value: 'muerte', label: 'Se murió' }]} />
      {animal.cantidad > 1 && <Input label={`¿Cuántos de los ${animal.cantidad}?`} value={form.cantidad} onChangeText={set('cantidad')} keyboardType="number-pad" placeholder="1" />}
      {vendio && <CampoValor label="¿Cuánto recibiste en total?" value={form.valor} onChange={set('valor')} />}
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Input label={vendio ? 'Comprador (opcional)' : 'Causa (opcional)'} value={form.detalle} onChangeText={set('detalle')} />
      {vendio && <Text style={{ fontSize: 14, color: Colors.textSecondary, marginBottom: 12 }}>El ingreso queda anotado en tus cuentas.</Text>}
      <Button title="Guardar" loading={guardando} onPress={guardar} />
    </>
  );
};
