// src/components/common/FormEvento.js
// Formulario del historial. Lo usan los animales y los cultivos.
import React, { useState } from 'react';
import { Button, Input } from './index';
import { DateField } from './DateField';
import { CampoPlata, Chips, FechaRapida, Interruptor } from './Registro';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { sumarDias, todayISO } from '../../utils/fechas';
import { parseNumero } from '../../utils/numeros';

const REPETIR = [[0, 'No se repite'], [15, '15 días'], [30, '1 mes'], [90, '3 meses'], [180, '6 meses'], [365, '1 año']];

// tipos: [{ value, label }]. conDosis: tipos que se repiten. onGuardar(evento, gasto) guarda y avisa a la pantalla
export const FormEvento = ({ tipos, conDosis = [], ejemplo, onGuardar }) => {
  const { form, set, cambiar } = useFormulario({ tipo: tipos[0].value, titulo: '', descripcion: '', fecha: todayISO(), dosis: '', proxima_dosis: '', costo: false, valor: '', proveedor: '' });
  const [guardando, setGuardando] = useState(false);
  const seRepite = conDosis.includes(form.tipo);
  const dias = REPETIR.find(([d]) => (d ? form.proxima_dosis === sumarDias(form.fecha, d) : !form.proxima_dosis))?.[0];

  const guardar = async () => {
    const valor = parseNumero(form.valor);
    if (form.costo && !(valor > 0)) return faltaDato('Falta el valor', 'Escribe cuánto costó o apaga "Tuvo un costo".');
    if (seRepite && form.proxima_dosis && form.proxima_dosis <= form.fecha) return faltaDato('Revisa la fecha', 'La próxima dosis va después de esta.');
    setGuardando(true);
    const titulo = form.titulo.trim() || tipos.find(t => t.value === form.tipo).label;
    const evento = { tipo: form.tipo, titulo, descripcion: form.descripcion.trim(), fecha: form.fecha, dosis: seRepite ? form.dosis.trim() : null, proxima_dosis: seRepite ? form.proxima_dosis : null };
    if (!await intentar(() => onGuardar(evento, form.costo ? { valor, proveedor: form.proveedor.trim() } : null))) setGuardando(false);
  };

  return (
    <>
      <Chips label="¿Qué se hizo?" value={form.tipo} onChange={tipo => cambiar({ tipo, proxima_dosis: '' })} opciones={tipos} />
      <Input label="Detalle" value={form.titulo} onChangeText={set('titulo')} placeholder={ejemplo} />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      {seRepite && (
        <>
          <Input label="Cantidad aplicada (opcional)" value={form.dosis} onChangeText={set('dosis')} placeholder="La que indicó el veterinario" />
          <Chips label="¿Cuándo se repite?" value={dias} onChange={d => cambiar({ proxima_dosis: d ? sumarDias(form.fecha, d) : '' })} opciones={REPETIR.map(([value, label]) => ({ value, label }))} />
          <DateField label="Próxima dosis" value={form.proxima_dosis} onChange={set('proxima_dosis')} placeholder="Sin fecha" opcional />
        </>
      )}
      <Input label="Notas (opcional)" value={form.descripcion} onChangeText={set('descripcion')} multiline />
      <Interruptor titulo="Tuvo un costo" detalle="Se anota también en Gastos" value={form.costo} onChange={set('costo')} />
      {form.costo && (
        <>
          <CampoPlata label="¿Cuánto costó?" value={form.valor} onChange={set('valor')} placeholder="50.000" />
          <Input label="Proveedor (opcional)" value={form.proveedor} onChangeText={set('proveedor')} />
        </>
      )}
      <Button title="Guardar" loading={guardando} onPress={guardar} />
    </>
  );
};
