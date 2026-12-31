// src/screens/personas/PersonaFormScreen.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { DateField } from '../../components/common/DateField';
import { Pares } from '../../components/common/Detalle';
import { CampoPlata, Chips, MasDetalles, PantallaFormulario } from '../../components/common/Registro';
import { CONTRATO, TIPO_PERSONA, opciones } from '../../datos/catalogos';
import { guardarPersona, leerPersona } from '../../datos/personas';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { numeroATexto, parseNumero } from '../../utils/numeros';

const TEXTOS = ['nombre', 'telefono', 'email', 'documento', 'direccion', 'cargo', 'fecha_ingreso', 'labores', 'notas'];
const VACIO = { tipo: 'trabajador', ...Object.fromEntries(TEXTOS.map(t => [t, ''])), foto: null, tipo_contrato: null, valor_jornal: '', valor_mensual: '' };

export default function PersonaFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const id = route.params?.id;
  const { form, set, reiniciar } = useFormulario(VACIO);
  const [guardando, setGuardando] = useState(false);
  const trabaja = form.tipo === 'trabajador';

  useEffect(() => {
    if (id) leerPersona(id).then(p => p && reiniciar({
      ...Object.fromEntries(Object.keys(VACIO).map(k => [k, p[k] ?? VACIO[k]])), valor_jornal: numeroATexto(p.valor_jornal), valor_mensual: numeroATexto(p.valor_mensual),
    })).catch(e => console.warn('[persona]', e.message));
  }, [id, reiniciar]);

  const guardar = async () => {
    if (!form.nombre.trim()) return faltaDato('Falta el nombre', 'Escribe cómo se llama.');
    setGuardando(true);
    const datos = {
      ...Object.fromEntries(TEXTOS.map(t => [t, form[t].trim() || null])), tipo: form.tipo, foto: form.foto, tipo_contrato: form.tipo_contrato,
      valor_jornal: parseNumero(form.valor_jornal), valor_mensual: parseNumero(form.valor_mensual),
    };
    if (await intentar(() => guardarPersona(uid, id, datos))) navigation.goBack(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      <Input label="Nombre" value={form.nombre} onChangeText={set('nombre')} />
      <Input label="Teléfono" value={form.telefono} onChangeText={set('telefono')} keyboardType="phone-pad" placeholder="300 123 4567" />
      <Chips label="¿Quién es?" value={form.tipo} onChange={set('tipo')} opciones={opciones(TIPO_PERSONA)} />
      {trabaja && (
        <Pares>
          <Input label="Cargo" value={form.cargo} onChangeText={set('cargo')} placeholder="Ej: Ordeñador" style={{ flex: 1 }} />
          <CampoPlata label="Jornal" value={form.valor_jornal} onChange={set('valor_jornal')} placeholder="60.000" style={{ flex: 1 }} />
        </Pares>
      )}
      <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto" />
      <MasDetalles abierto={Boolean(id)}>
        {trabaja && (
          <>
            <SelectField label="Contrato" value={form.tipo_contrato} options={CONTRATO} onSelect={set('tipo_contrato')} />
            <CampoPlata label="Sueldo al mes" value={form.valor_mensual} onChange={set('valor_mensual')} />
            <DateField label="¿Cuándo entró?" value={form.fecha_ingreso} onChange={set('fecha_ingreso')} opcional />
            <Input label="Labores" value={form.labores} onChangeText={set('labores')} placeholder="Siembra, ordeño, cercas" />
          </>
        )}
        <Input label="Documento" value={form.documento} onChangeText={set('documento')} keyboardType="number-pad" />
        <Input label="Correo" value={form.email} onChangeText={set('email')} keyboardType="email-address" />
        <Input label="Dirección" value={form.direccion} onChangeText={set('direccion')} />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline />
      </MasDetalles>
    </PantallaFormulario>
  );
}
