// src/screens/deudas/DeudaFormScreen.js
import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { dbQuery, insertRecord, updateRecord } from '../../database/db';
import { Button, Input, SelectField } from '../../components/common';
import { DateField } from '../../components/common/DateField';
import { CampoValor, Chips, FechaRapida, PantallaFormulario } from '../../components/common/Registro';
import { CATEGORIAS_GASTO } from '../../flor/contexto';
import { nowISO, numeroATexto, parseNumero, todayISO } from '../../utils/helpers';

export default function DeudaFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const { deuda, inicial } = route.params || {};
  const [form, setForm] = useState(() => {
    const d = deuda || inicial || {};
    return {
      tipo: d.tipo || 'me_deben', persona: d.persona || '', concepto: d.concepto || '', categoria: d.categoria || 'Otro',
      valor: numeroATexto(d.valor), fecha: d.fecha || todayISO(), fecha_limite: d.fecha_limite || '',
    };
  });
  const [conocidos, setConocidos] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));
  const meDeben = form.tipo === 'me_deben';

  useEffect(() => {
    dbQuery(`SELECT nombre FROM (SELECT persona AS nombre, MAX(fecha) AS f FROM deudas WHERE usuario_id=? GROUP BY persona
             UNION ALL SELECT nombre, '' FROM personas WHERE usuario_id=?) GROUP BY nombre ORDER BY MAX(f) DESC LIMIT 6`, [usuario.id, usuario.id])
      .then(p => setConocidos(p.map(x => ({ value: x.nombre, label: x.nombre })))).catch(e => console.warn('[fiado]', e.message));
  }, [usuario.id]);

  const guardar = async () => {
    const valor = parseNumero(form.valor);
    if (!(valor > 0)) { Alert.alert('Falta el valor', 'Escribe de cuánto es.'); return; }
    if (!form.persona.trim()) { Alert.alert('Falta la persona', meDeben ? 'Escribe quién te debe.' : 'Escribe a quién le debes.'); return; }
    setSaving(true);
    try {
      const datos = {
        tipo: form.tipo, persona: form.persona.trim(), concepto: form.concepto.trim() || null, categoria: meDeben ? null : form.categoria,
        valor, fecha: form.fecha, fecha_limite: form.fecha_limite || null, actualizado_en: nowISO(),
      };
      if (deuda) await updateRecord('deudas', deuda.id, datos);
      else await insertRecord('deudas', { ...datos, usuario_id: usuario.id, creado_en: nowISO() });
      navigation.goBack();
    } catch (e) {
      console.warn('[fiado]', e.message);
      Alert.alert('No se pudo guardar', 'Inténtalo de nuevo.');
    } finally { setSaving(false); }
  };

  return (
    <PantallaFormulario pie={<Button title={deuda ? 'Guardar cambios' : 'Guardar'} loading={saving} onPress={guardar} style={{ flex: 1 }} />}>
      <Chips value={form.tipo} onChange={set('tipo')} opciones={[{ value: 'me_deben', label: 'Me deben' }, { value: 'debo', label: 'Yo debo' }]} />
      <CampoValor label="¿Cuánto?" value={form.valor} onChange={set('valor')} autoFocus={!deuda && !inicial?.valor} />
      <Input label={meDeben ? '¿Quién te debe?' : '¿A quién le debes?'} value={form.persona} onChangeText={set('persona')} placeholder="Nombre" />
      {!form.persona && conocidos.length > 0 && <Chips value={form.persona} onChange={set('persona')} opciones={conocidos} />}
      <Input label="¿Por qué? (opcional)" value={form.concepto} onChangeText={set('concepto')} placeholder={meDeben ? 'Ej: 2 bultos de yuca' : 'Ej: Concentrado'} />
      {!meDeben && <SelectField label="Al pagar, anotar como gasto en" value={form.categoria} onSelect={set('categoria')} options={CATEGORIAS_GASTO.map(c => ({ value: c, label: c }))} />}
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <DateField label="¿Para cuándo quedó el pago? (opcional)" value={form.fecha_limite} onChange={set('fecha_limite')} placeholder="Sin fecha" opcional />
    </PantallaFormulario>
  );
}
