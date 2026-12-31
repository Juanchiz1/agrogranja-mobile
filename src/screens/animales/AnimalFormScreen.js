// src/screens/animales/AnimalFormScreen.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { DateField } from '../../components/common/DateField';
import { Pares } from '../../components/common/Detalle';
import { iconoEspecie } from '../../components/common/Icono';
import { Chips, MasDetalles, Opciones, PantallaFormulario } from '../../components/common/Registro';
import { ESPECIES, ESTADO_ANIMAL, ETAPA_ANIMAL, UNIDAD_PESO, opciones } from '../../datos/catalogos';
import { guardarAnimal, leerAnimal } from '../../datos/animales';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { todayISO } from '../../utils/fechas';
import { numeroATexto, parseEntero, parseNumero } from '../../utils/numeros';

const VACIO = {
  especie: '', nombre_lote: '', cantidad: '1', etapa_vida: 'adulto', raza: '', fecha_ingreso: '', fecha_nacimiento: '', peso_promedio: '', unidad_peso: 'kg',
  ubicacion: '', produccion: '', estado: 'activo', notas: '', foto: null,
};
const TEXTOS = ['especie', 'nombre_lote', 'raza', 'ubicacion', 'produccion', 'notas', 'fecha_ingreso', 'fecha_nacimiento'];

const aFormulario = (a) => ({
  ...Object.fromEntries(Object.keys(VACIO).map(k => [k, a[k] ?? VACIO[k]])), cantidad: numeroATexto(a.cantidad ?? 1), peso_promedio: numeroATexto(a.peso_promedio),
});

export default function AnimalFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const { id, inicial } = route.params || {};
  const { form, set, reiniciar } = useFormulario({ ...VACIO, fecha_ingreso: id ? '' : todayISO(), ...inicial });
  const [guardando, setGuardando] = useState(false);
  const especies = form.especie && !ESPECIES.includes(form.especie) ? [form.especie, ...ESPECIES] : ESPECIES;

  useEffect(() => { if (id) leerAnimal(id).then(a => a && reiniciar(aFormulario(a))).catch(e => console.warn('[animal]', e.message)); }, [id, reiniciar]);

  const guardar = async () => {
    const cantidad = parseEntero(form.cantidad);
    if (!form.especie) return faltaDato('Falta la especie', 'Elige qué animal es.');
    if (!(cantidad > 0)) return faltaDato('Revisa la cantidad', 'Escribe cuántos animales son.');
    setGuardando(true);
    const datos = {
      ...Object.fromEntries(TEXTOS.map(k => [k, form[k].trim() || null])), cantidad, etapa_vida: form.etapa_vida, estado: form.estado,
      peso_promedio: parseNumero(form.peso_promedio), unidad_peso: form.unidad_peso, foto: form.foto,
    };
    if (await intentar(() => guardarAnimal(uid, id, datos))) navigation.goBack(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      <Opciones label="¿Qué animal es?" value={form.especie} onChange={set('especie')} visibles={6} opciones={especies.map(e => ({ value: e, label: e, icono: iconoEspecie(e) }))} />
      <Pares>
        <Input label="Nombre o lote" value={form.nombre_lote} onChangeText={set('nombre_lote')} placeholder="Ej: Mariposa" style={{ flex: 2 }} />
        <Input label="¿Cuántos?" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="number-pad" style={{ flex: 1 }} />
      </Pares>
      <Chips label="Etapa" value={form.etapa_vida} onChange={set('etapa_vida')} opciones={opciones(ETAPA_ANIMAL)} />
      <CameraButton currentPhoto={form.foto} onPhotoSelected={set('foto')} label="Foto" />
      <MasDetalles abierto={Boolean(id)} texto="Agregar peso, raza o ubicación">
        <Pares>
          <Input label="Peso" value={form.peso_promedio} onChangeText={set('peso_promedio')} keyboardType="decimal-pad" style={{ flex: 1 }} />
          <SelectField label="Unidad" value={form.unidad_peso} options={opciones(UNIDAD_PESO)} onSelect={set('unidad_peso')} style={{ flex: 1 }} />
        </Pares>
        <Input label="Raza" value={form.raza} onChangeText={set('raza')} placeholder="Ej: Romosinuano" />
        <Input label="¿Dónde está?" value={form.ubicacion} onChangeText={set('ubicacion')} placeholder="Potrero, corral, estanque" />
        <Input label="¿Qué produce?" value={form.produccion} onChangeText={set('produccion')} placeholder="Leche, carne, huevos" />
        <DateField label="¿Cuándo nació?" value={form.fecha_nacimiento} onChange={set('fecha_nacimiento')} opcional />
        <DateField label="¿Cuándo llegó?" value={form.fecha_ingreso} onChange={set('fecha_ingreso')} opcional />
        {id && <SelectField label="Estado" value={form.estado} options={opciones(ESTADO_ANIMAL)} onSelect={set('estado')} />}
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline />
      </MasDetalles>
    </PantallaFormulario>
  );
}
