// src/screens/tareas/TareaFormScreen.js
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/common';
import { CampoRelacion } from '../../components/common/CampoRelacion';
import { DateField } from '../../components/common/DateField';
import { ICONO_EVENTO } from '../../components/common/Icono';
import { Chips, MasDetalles, Opciones, PantallaFormulario } from '../../components/common/Registro';
import { PRIORIDAD, TIPO_TAREA, opciones } from '../../datos/catalogos';
import { eliminarTarea, guardarTarea } from '../../datos/tareas';
import { useFormulario } from '../../hooks/useFormulario';
import { confirmar, faltaDato, intentar } from '../../utils/avisos';
import { sumarDias, todayISO } from '../../utils/fechas';
import { programarRecordatorios } from '../../utils/recordatorios';

const VACIO = { titulo: '', tipo: 'otro', fecha: '', hora: '', prioridad: 'media', notas: '', responsable: '', cultivo_id: null, animal_id: null };
const HORAS = [['', 'Sin hora'], ['06:00', '6 am'], ['08:00', '8 am'], ['14:00', '2 pm'], ['16:00', '4 pm']];

// tarea: la que se edita. inicial: lo que entendió Flor o el día elegido en el calendario
export default function TareaFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const { tarea, inicial } = route.params || {};
  const hoy = todayISO();
  const { form, set } = useFormulario(() => {
    const base = tarea || inicial || {};
    return { ...Object.fromEntries(Object.keys(VACIO).map(k => [k, base[k] ?? VACIO[k]])), fecha: base.fecha || hoy, hora: (base.hora || '').slice(0, 5) };
  });
  const [guardando, setGuardando] = useState(false);
  const terminar = () => { programarRecordatorios(uid); navigation.goBack(); };

  const guardar = async () => {
    if (!form.titulo.trim()) return faltaDato('Falta la tarea', 'Escribe qué hay que hacer.');
    if (form.hora && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(form.hora)) return faltaDato('Revisa la hora', 'Escríbela así: 08:00 o 16:30.');
    setGuardando(true);
    const datos = { ...form, titulo: form.titulo.trim(), hora: form.hora ? form.hora.padStart(5, '0') : null, notas: form.notas.trim() || null, responsable: form.responsable.trim() || null };
    if (await intentar(() => guardarTarea(uid, tarea?.id, datos))) terminar(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      <Input label="¿Qué hay que hacer?" value={form.titulo} onChangeText={set('titulo')} placeholder="Ej: Regar el maíz" />
      <Opciones value={form.tipo} onChange={set('tipo')} visibles={6} opciones={opciones(TIPO_TAREA).map(o => ({ ...o, icono: ICONO_EVENTO[o.value] || 'nota' }))} />
      <Chips label="¿Cuándo?" value={form.fecha} onChange={set('fecha')} opciones={[{ value: hoy, label: 'Hoy' }, { value: sumarDias(hoy, 1), label: 'Mañana' }, { value: sumarDias(hoy, 7), label: 'En 8 días' }]} />
      <DateField label="Otra fecha" value={form.fecha} onChange={set('fecha')} />
      <Chips label="¿A qué hora?" value={form.hora} onChange={set('hora')} opciones={HORAS.map(([value, label]) => ({ value, label }))} />
      <Input label="Otra hora" value={form.hora} onChangeText={set('hora')} placeholder="08:00" keyboardType="numbers-and-punctuation" />
      <MasDetalles abierto={Boolean(tarea)} texto="Agregar responsable, prioridad o notas">
        <Input label="¿Quién la hace?" value={form.responsable} onChangeText={set('responsable')} />
        <Chips label="Prioridad" value={form.prioridad} onChange={set('prioridad')} opciones={opciones(PRIORIDAD)} />
        <CampoRelacion uid={uid} form={form} set={set} />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline />
      </MasDetalles>
      {tarea && <Button title="Eliminar tarea" variant="ghost" icon="trash-outline" onPress={() => confirmar('Eliminar tarea', tarea.titulo, 'Eliminar', async () => { await eliminarTarea(tarea.id); terminar(); })} />}
    </PantallaFormulario>
  );
}
