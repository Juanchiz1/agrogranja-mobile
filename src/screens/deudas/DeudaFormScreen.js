// src/screens/deudas/DeudaFormScreen.js
import React, { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, SelectField } from '../../components/common';
import { DateField } from '../../components/common/DateField';
import { CampoValor, Chips, FechaRapida, PantallaFormulario } from '../../components/common/Registro';
import { CATEGORIAS_GASTO, opcionesDe } from '../../datos/catalogos';
import { guardarDeuda, nombresConocidos } from '../../datos/deudas';
import { useDatos } from '../../hooks/useDatos';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { todayISO } from '../../utils/fechas';
import { numeroATexto, parseNumero } from '../../utils/numeros';

export default function DeudaFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const { deuda, inicial } = route.params || {};
  const { form, set } = useFormulario(() => {
    const d = deuda || inicial || {};
    return {
      tipo: d.tipo || 'me_deben', persona: d.persona || '', concepto: d.concepto || '', categoria: d.categoria || 'Otro',
      valor: numeroATexto(d.valor), fecha: d.fecha || todayISO(), fecha_limite: d.fecha_limite || '',
    };
  });
  const [conocidos] = useDatos(useCallback(() => nombresConocidos(uid), [uid]), []);
  const [guardando, setGuardando] = useState(false);
  const meDeben = form.tipo === 'me_deben';

  const guardar = async () => {
    const valor = parseNumero(form.valor);
    if (!(valor > 0)) return faltaDato('Falta el valor', 'Escribe de cuánto es.');
    if (!form.persona.trim()) return faltaDato('Falta la persona', meDeben ? 'Escribe quién te debe.' : 'Escribe a quién le debes.');
    setGuardando(true);
    const datos = { ...form, valor, persona: form.persona.trim(), concepto: form.concepto.trim() || null, categoria: meDeben ? null : form.categoria, fecha_limite: form.fecha_limite || null };
    if (await intentar(() => guardarDeuda(uid, deuda?.id, datos))) navigation.goBack(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      <Chips value={form.tipo} onChange={set('tipo')} opciones={[{ value: 'me_deben', label: 'Me deben' }, { value: 'debo', label: 'Yo debo' }]} />
      <CampoValor label="¿Cuánto?" value={form.valor} onChange={set('valor')} autoFocus={!deuda && !inicial?.valor} />
      <Input label={meDeben ? '¿Quién te debe?' : '¿A quién le debes?'} value={form.persona} onChangeText={set('persona')} placeholder="Nombre" />
      {!form.persona && conocidos.length > 0 && <Chips value={form.persona} onChange={set('persona')} opciones={opcionesDe(conocidos)} />}
      <Input label="¿Por qué? (opcional)" value={form.concepto} onChangeText={set('concepto')} placeholder={meDeben ? 'Ej: 2 bultos de yuca' : 'Ej: Concentrado'} />
      {!meDeben && <SelectField label="Al pagar, anotar como gasto en" value={form.categoria} onSelect={set('categoria')} options={opcionesDe(CATEGORIAS_GASTO)} />}
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <DateField label="¿Para cuándo quedó el pago? (opcional)" value={form.fecha_limite} onChange={set('fecha_limite')} placeholder="Sin fecha" opcional />
    </PantallaFormulario>
  );
}
