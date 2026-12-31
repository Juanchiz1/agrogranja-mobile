// src/screens/animales/registros/Crias.js
// Servicio, preñez y parto. Sirve para vacas, cerdas, cabras, yeguas y conejas.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Input } from '../../../components/common';
import { Etiqueta, Pares } from '../../../components/common/Detalle';
import { Chips, FechaRapida, Interruptor } from '../../../components/common/Registro';
import { TIPO_SERVICIO, familiaDe, opciones } from '../../../datos/catalogos';
import { confirmarPrenez, nombreAnimal, partoProbable, registrarParto, registrarServicio } from '../../../datos/animales';
import { useFormulario } from '../../../hooks/useFormulario';
import { faltaDato, intentar } from '../../../utils/avisos';
import { cuantoFalta, formatDate, todayISO } from '../../../utils/fechas';
import { parseEntero, plural } from '../../../utils/numeros';
import { Colors } from '../../../utils/theme';

const ElegirMadre = ({ animales, value, onChange }) => (animales.length > 1
  ? <Chips label="¿Cuál?" value={value} onChange={onChange} opciones={animales.map(a => ({ value: a.id, label: nombreAnimal(a) }))} /> : null);

export const FormServicio = ({ uid, animales, onListo }) => {
  const { form, set } = useFormulario({ animal_id: animales.length === 1 ? animales[0].id : null, tipo: 'monta_natural', fecha: todayISO(), macho: '', observaciones: '' });
  const [guardando, setGuardando] = useState(false);
  const animal = animales.find(a => a.id === form.animal_id);
  const parto = animal && partoProbable(animal, form.fecha);
  const guardar = async () => {
    if (!animal) return faltaDato('Falta el animal', 'Elige cuál fue servida.');
    setGuardando(true);
    if (await intentar(() => registrarServicio(uid, animal, form))) onListo(); else setGuardando(false);
  };
  return (
    <>
      <ElegirMadre animales={animales} value={form.animal_id} onChange={set('animal_id')} />
      <Chips label="¿Cómo fue?" value={form.tipo} onChange={set('tipo')} opciones={opciones(TIPO_SERVICIO)} />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Input label="Padre o pajilla (opcional)" value={form.macho} onChangeText={set('macho')} />
      <Input label="Notas (opcional)" value={form.observaciones} onChangeText={set('observaciones')} />
      {parto && <Text style={styles.pista}>Pariría cerca del {formatDate(parto)}. Te lo recordaremos.</Text>}
      <Button title="Guardar servicio" loading={guardando} onPress={guardar} />
    </>
  );
};

export const FormParto = ({ uid, animal, servicio, onListo, onCancelar }) => {
  const { form, set } = useFormulario({ fecha: todayISO(), vivas: '', muertas: '', agregar: true });
  const [guardando, setGuardando] = useState(false);
  const guardar = async () => {
    const vivas = parseEntero(form.vivas);
    const muertas = parseEntero(form.muertas) || 0;
    if (vivas === null || vivas < 0 || vivas + muertas === 0) return faltaDato('Faltan las crías', 'Escribe cuántas nacieron vivas. Si ninguna, pon 0 y anota las muertas.');
    setGuardando(true);
    if (await intentar(() => registrarParto(uid, animal, servicio, { ...form, vivas, muertas }))) onListo(); else setGuardando(false);
  };
  return (
    <View style={styles.parto}>
      <Pares>
        <Input label="Crías vivas" value={form.vivas} onChangeText={set('vivas')} keyboardType="number-pad" placeholder={familiaDe(animal).camadas ? '10' : '1'} style={{ flex: 1 }} />
        <Input label="Muertas" value={form.muertas} onChangeText={set('muertas')} keyboardType="number-pad" placeholder="0" style={{ flex: 1 }} />
      </Pares>
      <FechaRapida value={form.fecha} onChange={set('fecha')} />
      <Interruptor titulo="Agregar las crías a mis animales" value={form.agregar} onChange={set('agregar')} />
      <Pares>
        {onCancelar && <Button title="Cancelar" variant="secondary" onPress={onCancelar} style={{ flex: 1 }} />}
        <Button title="Guardar parto" loading={guardando} onPress={guardar} style={{ flex: 1 }} />
      </Pares>
    </View>
  );
};

// Una monta o camada con los pasos que le faltan: confirmar la preñez y anotar el parto
export const Servicio = ({ uid, animal, servicio: s, conNombre, onCambio, onBorrar }) => {
  const [anotarParto, setAnotarParto] = useState(false);
  const esCamada = familiaDe(animal).camadas;
  const pario = Boolean(s.fecha_parto_real);
  const vivas = esCamada ? s.lechones_nacidos_vivos : s.num_crias_vivas;
  const muertas = esCamada ? s.lechones_nacidos_muertos : (s.num_crias_nacidas || 0) - (s.num_crias_vivas || 0);
  const estado = pario ? ['Parió', Colors.success] : s.resultado_diagnostico === 'negativo' ? ['No quedó', Colors.danger]
    : s.resultado_diagnostico === 'positivo' ? ['Preñada', Colors.success] : ['Por confirmar', Colors.warning];
  const porConfirmar = !pario && !esCamada && s.resultado_diagnostico !== 'positivo' && s.resultado_diagnostico !== 'negativo';
  const confirmar = (quedo) => intentar(() => confirmarPrenez(s.id, quedo)).then(onCambio);

  return (
    <View style={styles.servicio}>
      <View style={styles.top}>
        <Text style={styles.titulo}>{[esCamada ? `Camada ${s.numero_camada}` : TIPO_SERVICIO[s.tipo_servicio], conNombre && nombreAnimal(animal)].filter(Boolean).join(', ')}</Text>
        <Etiqueta texto={estado[0]} color={estado[1]} />
      </View>
      <Text style={styles.detalle}>Servicio: {formatDate(s.fecha_servicio)}{s.macho_descripcion || s.verraco_descripcion ? `, con ${s.macho_descripcion || s.verraco_descripcion}` : ''}</Text>
      {pario ? <Text style={styles.detalle}>Parto: {formatDate(s.fecha_parto_real)}{vivas != null ? `, ${plural(vivas, 'cría viva', 'crías vivas')}${muertas > 0 ? ` y ${plural(muertas, 'muerta', 'muertas')}` : ''}` : ''}</Text>
        : s.resultado_diagnostico !== 'negativo' && s.fecha_probable_parto ? <Text style={styles.detalle}>Parto probable: {formatDate(s.fecha_probable_parto)}, {cuantoFalta(s.fecha_probable_parto)}</Text> : null}
      {s.observaciones ? <Text style={styles.nota}>{s.observaciones}</Text> : null}
      {anotarParto ? <FormParto uid={uid} animal={animal} servicio={s} onCancelar={() => setAnotarParto(false)} onListo={() => { setAnotarParto(false); onCambio(); }} /> : (
        <View style={styles.acciones}>
          {porConfirmar && <Button size="sm" title="Quedó preñada" onPress={() => confirmar(true)} />}
          {porConfirmar && <Button size="sm" title="No quedó" variant="secondary" onPress={() => confirmar(false)} />}
          {!pario && s.resultado_diagnostico !== 'negativo' && <Button size="sm" title="Ya parió" variant={porConfirmar ? 'secondary' : 'primary'} onPress={() => setAnotarParto(true)} />}
          <Button size="sm" title="Borrar" variant="ghost" onPress={onBorrar} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  pista: { fontSize: 14, lineHeight: 20, color: Colors.textSecondary, marginBottom: 12 },
  parto: { marginTop: 12 },
  servicio: { paddingVertical: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6 },
  titulo: { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  detalle: { fontSize: 14, lineHeight: 20, color: Colors.textSecondary },
  nota: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
});
