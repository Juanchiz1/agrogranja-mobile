// src/screens/animales/registros/Produccion.js
// Formularios de peso, leche y huevos. Los usan la ficha del animal y las pantallas de producción.
import React, { useState } from 'react';
import { Button, Input } from '../../../components/common';
import { Chips, FechaRapida } from '../../../components/common/Registro';
import { Fila, Pares } from '../../../components/common/Detalle';
import { SESION_ORDENO, opciones } from '../../../datos/catalogos';
import { nombreAnimal, registrarOrdeno, registrarPeso, registrarPostura } from '../../../datos/animales';
import { useFormulario } from '../../../hooks/useFormulario';
import { faltaDato, intentar } from '../../../utils/avisos';
import { fechaCercana, todayISO } from '../../../utils/fechas';
import { formatNumber, parseEntero, parseNumero, plural } from '../../../utils/numeros';

// Con un solo animal no se pregunta cuál es
const ElegirAnimal = ({ animales, value, onChange, label }) => (animales.length > 1
  ? <Chips label={label} value={value} onChange={onChange} opciones={animales.map(a => ({ value: a.id, label: nombreAnimal(a) }))} /> : null);

const useRegistro = (animales, inicial) => {
  const f = useFormulario({ animal_id: animales.length === 1 ? animales[0].id : null, fecha: todayISO(), ...inicial });
  const [guardando, setGuardando] = useState(false);
  const guardar = async (tarea, onListo) => {
    setGuardando(true);
    if (await intentar(tarea)) onListo(); else setGuardando(false);
  };
  return { ...f, animal: animales.find(a => a.id === f.form.animal_id), guardando, guardar };
};

export const FormPeso = ({ uid, animal, onListo }) => {
  const { form, set, guardando, guardar } = useRegistro([animal], { peso: '', unidad: animal.unidad_peso || 'kg' });
  const enviar = () => {
    const peso = parseNumero(form.peso);
    if (!(peso > 0)) return faltaDato('Falta el peso', 'Escribe cuánto pesó.');
    return guardar(() => registrarPeso(uid, animal.id, { ...form, peso }), onListo);
  };
  return (
    <>
      <Input label={animal.cantidad > 1 ? 'Peso promedio por animal' : '¿Cuánto pesó?'} value={form.peso} onChangeText={set('peso')} keyboardType="decimal-pad" placeholder="125" />
      <Chips value={form.unidad} onChange={set('unidad')} opciones={[{ value: 'kg', label: 'Kilos' }, { value: 'lb', label: 'Libras' }]} />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Button title="Guardar peso" loading={guardando} onPress={enviar} />
    </>
  );
};

export const FormOrdeno = ({ uid, animales, onListo }) => {
  const { form, set, guardando, guardar } = useRegistro(animales, { litros: '', sesion: new Date().getHours() < 12 ? 'am' : 'pm', observaciones: '' });
  const enviar = () => {
    const litros = parseNumero(form.litros);
    if (!form.animal_id) return faltaDato('Falta el animal', 'Elige cuál ordeñaste.');
    if (!(litros > 0)) return faltaDato('Faltan los litros', 'Escribe cuántos litros dio.');
    return guardar(() => registrarOrdeno(uid, form.animal_id, { ...form, litros }), onListo);
  };
  return (
    <>
      <ElegirAnimal label="¿Cuál ordeñaste?" animales={animales} value={form.animal_id} onChange={set('animal_id')} />
      <Input label="Litros" value={form.litros} onChangeText={set('litros')} keyboardType="decimal-pad" placeholder="8,5" />
      <Chips label="Jornada" value={form.sesion} onChange={set('sesion')} opciones={opciones(SESION_ORDENO)} />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Input label="Notas (opcional)" value={form.observaciones} onChangeText={set('observaciones')} />
      <Button title="Guardar ordeño" loading={guardando} onPress={enviar} />
    </>
  );
};

export const FormPostura = ({ uid, animales, onListo }) => {
  const { form, set, animal, guardando, guardar } = useRegistro(animales, { huevos: '', rotos: '', aves: '', alimento_kg: '' });
  const enviar = () => {
    const huevos = parseEntero(form.huevos);
    if (!animal) return faltaDato('Falta el lote', 'Elige de cuáles gallinas son.');
    if (huevos === null || huevos < 0) return faltaDato('Faltan los huevos', 'Escribe cuántos recogiste.');
    const rotos = parseEntero(form.rotos) || 0;
    if (rotos > huevos) return faltaDato('Revisa los rotos', 'No pueden ser más que los recogidos.');
    return guardar(() => registrarPostura(uid, animal.id, { huevos, rotos, aves: parseEntero(form.aves) || animal.cantidad, alimento_kg: parseNumero(form.alimento_kg), fecha: form.fecha }), onListo);
  };
  return (
    <>
      <ElegirAnimal label="¿De cuáles?" animales={animales} value={form.animal_id} onChange={set('animal_id')} />
      <Pares>
        <Input label="Huevos" value={form.huevos} onChangeText={set('huevos')} keyboardType="number-pad" placeholder="45" style={{ flex: 1 }} />
        <Input label="Rotos" value={form.rotos} onChangeText={set('rotos')} keyboardType="number-pad" placeholder="0" style={{ flex: 1 }} />
      </Pares>
      <Pares>
        <Input label="Gallinas ese día" value={form.aves} onChangeText={set('aves')} keyboardType="number-pad" placeholder={String(animal?.cantidad || '')} style={{ flex: 1 }} />
        <Input label="Alimento (kg)" value={form.alimento_kg} onChangeText={set('alimento_kg')} keyboardType="decimal-pad" placeholder="5" style={{ flex: 1 }} />
      </Pares>
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Button title="Guardar huevos" loading={guardando} onPress={enviar} />
    </>
  );
};

// conNombre: en las listas que mezclan varios animales
export const FilaOrdeno = ({ ordeno: o, conNombre, onBorrar }) => (
  <Fila icono={{ am: 'manana', pm: 'tarde' }[o.sesion] || 'leche'} titulo={conNombre ? nombreAnimal(o) : SESION_ORDENO[o.sesion]}
    detalle={[fechaCercana(o.fecha), conNombre && SESION_ORDENO[o.sesion]].filter(Boolean).join(' · ')} nota={o.observaciones} valor={`${formatNumber(o.litros, 1)} L`} onBorrar={onBorrar} />
);

export const FilaPostura = ({ postura: p, conNombre, onBorrar }) => (
  <Fila icono="huevo" titulo={conNombre ? nombreAnimal(p) : fechaCercana(p.fecha)}
    detalle={[conNombre && fechaCercana(p.fecha), p.porcentaje_postura && `${formatNumber(p.porcentaje_postura, 0)}% de postura`].filter(Boolean).join(' · ')}
    nota={[p.huevos_rotos > 0 && plural(p.huevos_rotos, 'roto', 'rotos'), p.alimento_kg && `${formatNumber(p.alimento_kg)} kg de alimento`].filter(Boolean).join(' · ')}
    valor={plural(p.huevos_total, 'huevo', 'huevos')} onBorrar={onBorrar} />
);
