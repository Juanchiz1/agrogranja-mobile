// src/components/common/CampoRelacion.js
// A cuál cultivo o animal pertenece un gasto, un ingreso o una tarea.
import React, { useCallback } from 'react';
import { SelectField } from './index';
import { listarAnimales } from '../../datos/animales';
import { listarCultivos } from '../../datos/cultivos';
import { useDatos } from '../../hooks/useDatos';

const NINGUNO = { value: null, label: 'Ninguno' };
const cargar = async (uid) => {
  const [cultivos, animales] = await Promise.all([listarCultivos(uid), listarAnimales(uid, {})]);
  return {
    cultivos: [NINGUNO, ...cultivos.map(c => ({ value: c.id, label: c.nombre }))],
    animales: [NINGUNO, ...animales.map(a => ({ value: a.id, label: a.nombre_lote ? `${a.nombre_lote} (${a.especie})` : a.especie }))],
  };
};

export const CampoRelacion = ({ uid, form, set, cultivo = '¿Para cuál cultivo?', animal = '¿Para cuál animal?' }) => {
  const [opciones] = useDatos(useCallback(() => cargar(uid), [uid]), { cultivos: [], animales: [] });
  return (
    <>
      <SelectField label={cultivo} value={form.cultivo_id} options={opciones.cultivos} onSelect={set('cultivo_id')} />
      <SelectField label={animal} value={form.animal_id} options={opciones.animales} onSelect={set('animal_id')} />
    </>
  );
};
