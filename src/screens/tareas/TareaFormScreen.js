// src/screens/tareas/TareaFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, View } from 'react-native';
import { dbQuery, insertRecord, updateRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Input, Button, SelectField } from '../../components/common';
import { PantallaFormulario } from '../../components/common/Registro';
import { DateField } from '../../components/common/DateField';
import { Spacing } from '../../utils/theme';
import { programarRecordatorios } from '../../utils/recordatorios';
import { todayISO, nowISO } from '../../utils/helpers';

const TIPOS = [
  { value: 'riego', label: 'Riego' }, { value: 'fertilizacion', label: 'Fertilización' },
  { value: 'fumigacion', label: 'Fumigación' }, { value: 'cosecha', label: 'Cosecha' },
  { value: 'poda', label: 'Poda' }, { value: 'vacunacion', label: 'Vacunación' },
  { value: 'visita_veterinario', label: 'Veterinario' }, { value: 'siembra', label: 'Siembra' },
  { value: 'otro', label: 'Otro' },
];
const PRIORIDADES = [
  { value: 'baja', label: 'Baja' }, { value: 'media', label: 'Media' }, { value: 'alta', label: 'Alta' },
];

export default function TareaFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  
  const tarea = route.params?.tarea;

  const [form, setForm] = useState({
    titulo: '', tipo: 'otro', fecha: todayISO(), hora: '',
    prioridad: 'media', notas: '', responsable: '',
    cultivo_id: null, animal_id: null,
  });
  const [cultivos, setCultivos] = useState([]);
  const [animales, setAnimales] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    loadRelaciones();
    const base = tarea || route.params?.inicial; // inicial: lo que entendió Flor
    if (base) setForm({
      titulo: base.titulo || '', tipo: base.tipo || 'otro',
      fecha: base.fecha || todayISO(), hora: base.hora ? base.hora.slice(0, 5) : '',
      prioridad: base.prioridad || 'media', notas: base.notas || '',
      responsable: base.responsable || '',
      cultivo_id: base.cultivo_id || null, animal_id: base.animal_id || null,
    });
  }, []);

  const loadRelaciones = async () => {
    const uid = usuario.id;
    const c = await dbQuery("SELECT id, nombre FROM cultivos WHERE usuario_id=? AND estado='activo'", [uid]);
    const a = await dbQuery("SELECT id, especie, nombre_lote FROM animales WHERE usuario_id=? AND estado='activo'", [uid]);
    setCultivos([{ value: null, label: 'Ninguno' }, ...c.map(x => ({ value: x.id, label: x.nombre }))]);
    setAnimales([{ value: null, label: 'Ninguno' }, ...a.map(x => ({ value: x.id, label: `${x.especie} — ${x.nombre_lote || ''}` }))]);
  };

  const handleSave = async () => {
    if (!form.titulo.trim()) { Alert.alert('Requerido', 'El título de la tarea es requerido.'); return; }
    if (!form.fecha) { Alert.alert('Requerido', 'La fecha es requerida.'); return; }
    if (form.hora && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(form.hora)) { Alert.alert('Revisa la hora', 'Escríbela así: 08:00 o 16:30.'); return; }
    setSaving(true);
    try {
      const data = {
        titulo: form.titulo.trim(), tipo: form.tipo,
        fecha: form.fecha, hora: form.hora ? form.hora.padStart(5, '0') : null,
        prioridad: form.prioridad, notas: form.notas.trim() || null,
        responsable: form.responsable.trim() || null,
        cultivo_id: form.cultivo_id, animal_id: form.animal_id, actualizado_en: nowISO(),
      };
      if (tarea?.id) await updateRecord('tareas', tarea.id, data);
      else await insertRecord('tareas', { ...data, usuario_id: usuario.id, completada: 0, creado_en: nowISO() });
      programarRecordatorios(usuario.id);
      navigation.goBack();
    } catch { Alert.alert('Error', 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };

  return (
    <PantallaFormulario>
        <Input label="Título *" value={form.titulo} onChangeText={set('titulo')} placeholder="Ej: Riego lote maíz" />
        <SelectField label="Tipo de tarea" value={form.tipo} options={TIPOS} onSelect={set('tipo')} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <DateField label="Fecha *" value={form.fecha} onChange={set('fecha')} style={{ flex: 1 }} />
          <Input label="Hora" value={form.hora} onChangeText={set('hora')} placeholder="08:00" style={{ flex: 1 }} />
        </View>
        <SelectField label="Prioridad" value={form.prioridad} options={PRIORIDADES} onSelect={set('prioridad')} />
        <Input label="Responsable" value={form.responsable} onChangeText={set('responsable')} placeholder="Nombre del responsable" />
        <SelectField label="Cultivo asociado" value={form.cultivo_id} options={cultivos} onSelect={set('cultivo_id')} />
        <SelectField label="Animal asociado" value={form.animal_id} options={animales} onSelect={set('animal_id')} />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline numberOfLines={3} placeholder="Instrucciones adicionales..." />
        <Button title={saving ? 'Guardando...' : 'Guardar tarea'} onPress={handleSave} loading={saving} icon="checkmark-circle" style={{ marginTop: Spacing.lg }} />
    </PantallaFormulario>
  );
}
