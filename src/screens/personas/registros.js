// src/screens/personas/registros.js
// Formularios de jornales y pagos.
import React, { useState } from 'react';
import { Text } from 'react-native';
import { Button, Input } from '../../components/common';
import { CampoPlata, CampoValor, Chips, FechaRapida } from '../../components/common/Registro';
import { Pares } from '../../components/common/Detalle';
import { METODO_PAGO, opciones } from '../../datos/catalogos';
import { registrarLabor, registrarPago, valorLabor } from '../../datos/personas';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { todayISO } from '../../utils/fechas';
import { formatCurrency, numeroATexto, parseNumero } from '../../utils/numeros';
import { Colors } from '../../utils/theme';

export const FormLabor = ({ uid, persona, onListo }) => {
  const { form, set } = useFormulario({ descripcion: '', fecha: todayISO(), horas: '8', jornal: numeroATexto(persona.valor_jornal) });
  const [guardando, setGuardando] = useState(false);
  const total = valorLabor(parseNumero(form.jornal), parseNumero(form.horas));
  const guardar = async () => {
    if (!form.descripcion.trim()) return faltaDato('Falta la labor', 'Escribe qué hizo.');
    setGuardando(true);
    const datos = { descripcion: form.descripcion.trim(), fecha: form.fecha, horas: parseNumero(form.horas), jornal: parseNumero(form.jornal) };
    if (await intentar(() => registrarLabor(uid, persona.id, datos))) onListo(); else setGuardando(false);
  };
  return (
    <>
      <Input label="¿Qué hizo?" value={form.descripcion} onChangeText={set('descripcion')} placeholder="Ej: Limpieza del lote 2" />
      <Pares>
        <CampoPlata label="Jornal" value={form.jornal} onChange={set('jornal')} placeholder="60.000" style={{ flex: 1.4 }} />
        <Input label="Horas" value={form.horas} onChangeText={set('horas')} keyboardType="decimal-pad" style={{ flex: 1 }} />
      </Pares>
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      {total > 0 && <Text style={{ fontSize: 15, color: Colors.textSecondary, marginBottom: 12 }}>Se le suman {formatCurrency(total)}.</Text>}
      <Button title="Guardar labor" loading={guardando} onPress={guardar} />
    </>
  );
};

export const FormPago = ({ uid, persona, saldo, onListo }) => {
  const { form, set } = useFormulario({ valor: saldo > 0 ? numeroATexto(saldo) : '', concepto: '', fecha: todayISO(), metodo: 'efectivo' });
  const [guardando, setGuardando] = useState(false);
  const guardar = async () => {
    const valor = parseNumero(form.valor);
    if (!(valor > 0)) return faltaDato('Falta el valor', 'Escribe cuánto le pagaste.');
    setGuardando(true);
    if (await intentar(() => registrarPago(uid, persona, { ...form, valor, concepto: form.concepto.trim() || 'Jornales' }))) onListo(); else setGuardando(false);
  };
  return (
    <>
      <CampoValor label="¿Cuánto le pagaste?" value={form.valor} onChange={set('valor')} />
      <Input label="Por (opcional)" value={form.concepto} onChangeText={set('concepto')} placeholder="Jornales" />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Chips label="¿Cómo?" value={form.metodo} onChange={set('metodo')} opciones={opciones(METODO_PAGO)} />
      <Button title="Guardar pago" loading={guardando} onPress={guardar} />
    </>
  );
};
