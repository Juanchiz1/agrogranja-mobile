// src/screens/cultivos/CultivoFormScreen.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { DateField } from '../../components/common/DateField';
import { Pares } from '../../components/common/Detalle';
import { iconoCultivo } from '../../components/common/Icono';
import { Chips, Opciones, PantallaFormulario } from '../../components/common/Registro';
import { ESTADO_CULTIVO, TIPOS_CULTIVO, UNIDAD_AREA, opciones } from '../../datos/catalogos';
import { guardarCultivo, leerCultivo } from '../../datos/cultivos';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { todayISO } from '../../utils/fechas';
import { numeroATexto, parseNumero } from '../../utils/numeros';

const VACIO = { tipo: '', nombre: '', fecha_siembra: '', area: '', unidad: 'hectareas', estado: 'activo', notas: '', imagen: null };

export default function CultivoFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const id = route.params?.id;
  const { form, set, reiniciar } = useFormulario({ ...VACIO, fecha_siembra: todayISO() });
  const [guardando, setGuardando] = useState(false);
  const tipos = form.tipo && !TIPOS_CULTIVO.includes(form.tipo) ? [form.tipo, ...TIPOS_CULTIVO] : TIPOS_CULTIVO;

  useEffect(() => {
    if (id) leerCultivo(id).then(c => c && reiniciar({ ...Object.fromEntries(Object.keys(VACIO).map(k => [k, c[k] ?? VACIO[k]])), area: numeroATexto(c.area) })).catch(e => console.warn('[cultivo]', e.message));
  }, [id, reiniciar]);

  const guardar = async () => {
    if (!form.tipo) return faltaDato('Falta el cultivo', 'Elige qué sembraste.');
    if (!form.fecha_siembra) return faltaDato('Falta la fecha', 'Elige cuándo lo sembraste.');
    setGuardando(true);
    const datos = { ...form, nombre: form.nombre.trim() || form.tipo, area: parseNumero(form.area), notas: form.notas.trim() || null };
    if (await intentar(() => guardarCultivo(uid, id, datos))) navigation.goBack(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      <Opciones label="¿Qué sembraste?" value={form.tipo} onChange={set('tipo')} visibles={6} opciones={tipos.map(t => ({ value: t, label: t, icono: iconoCultivo(t) }))} />
      <Input label="Nombre o lote" value={form.nombre} onChangeText={set('nombre')} placeholder={form.tipo ? `Ej: ${form.tipo}, lote 1` : 'Ej: Maíz, lote 1'} />
      <DateField label="¿Cuándo?" value={form.fecha_siembra} onChange={set('fecha_siembra')} />
      <Pares>
        <Input label="Área" value={form.area} onChangeText={set('area')} placeholder="2,5" keyboardType="decimal-pad" style={{ flex: 1 }} />
        <SelectField label="Unidad" value={form.unidad} options={opciones(UNIDAD_AREA)} onSelect={set('unidad')} style={{ flex: 1.4 }} />
      </Pares>
      {id && <Chips label="Estado" value={form.estado} onChange={set('estado')} opciones={opciones(ESTADO_CULTIVO)} />}
      <CameraButton currentPhoto={form.imagen} onPhotoSelected={set('imagen')} label="Foto" />
      <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline />
    </PantallaFormulario>
  );
}
