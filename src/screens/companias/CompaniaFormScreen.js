// src/screens/companias/CompaniaFormScreen.js
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/common';
import { Chips, Interruptor, PantallaFormulario } from '../../components/common/Registro';
import { ROL_COMPANIA, opciones } from '../../datos/catalogos';
import { eliminarCompania, guardarCompania } from '../../datos/companias';
import { useFormulario } from '../../hooks/useFormulario';
import { confirmar, faltaDato, intentar } from '../../utils/avisos';
import { formatNumber, numeroATexto, parseNumero } from '../../utils/numeros';
import { Colors } from '../../utils/theme';

const PARTES = [50, 55, 45, 40];

export default function CompaniaFormScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const compania = route.params?.compania;
  const { form, set } = useFormulario({
    nombre: compania?.nombre || '', ubicacion: compania?.ubicacion || '', socio: compania?.socio || '', socio_telefono: compania?.socio_telefono || '',
    rol: compania?.rol || 'capital', socio_pct: numeroATexto(compania?.socio_pct ?? 50), cerrada: Boolean(compania?.cerrada), notas: compania?.notas || '',
  });
  const [guardando, setGuardando] = useState(false);
  const pct = parseNumero(form.socio_pct);
  const cuidoYo = form.rol === 'socio';

  const guardar = async () => {
    if (!form.nombre.trim()) return faltaDato('Falta el nombre', 'Por ejemplo, el nombre de la finca donde está el ganado.');
    if (!form.socio.trim()) return faltaDato('Falta el socio', 'Escribe con quién es la compañía.');
    if (pct === null || pct < 0 || pct > 100) return faltaDato('Revisa el porcentaje', 'Escribe un número entre 0 y 100.');
    setGuardando(true);
    const datos = {
      ...Object.fromEntries(['nombre', 'ubicacion', 'socio', 'socio_telefono', 'notas'].map(k => [k, form[k].trim() || null])), rol: form.rol, socio_pct: pct, cerrada: form.cerrada ? 1 : 0,
    };
    if (await intentar(() => guardarCompania(uid, compania?.id, datos))) navigation.goBack(); else setGuardando(false);
  };

  return (
    <PantallaFormulario pie={<Button title="Guardar" loading={guardando} onPress={guardar} style={{ flex: 1 }} />}>
      <Input label="Nombre" value={form.nombre} onChangeText={set('nombre')} placeholder="Ej: Novillos de La Esperanza" />
      <Chips label="¿Qué haces tú?" value={form.rol} onChange={set('rol')} opciones={opciones(ROL_COMPANIA)} />
      <Input label={cuidoYo ? '¿Quién pone la plata?' : '¿Quién cuida los animales?'} value={form.socio} onChangeText={set('socio')} placeholder="Nombre del socio" />
      <Chips label="De la utilidad, ¿cuánto es para quien cuida?" value={pct} onChange={v => set('socio_pct')(String(v))} opciones={PARTES.map(p => ({ value: p, label: `${p}%` }))} />
      <Input label="Otro porcentaje" value={form.socio_pct} onChangeText={set('socio_pct')} keyboardType="decimal-pad" />
      {pct >= 0 && pct <= 100 && <Text style={styles.nota}>{`${formatNumber(pct)}% para quien cuida y ${formatNumber(100 - pct)}% para quien pone la plata. Antes de repartir se devuelve lo invertido.`}</Text>}
      <Input label="¿Dónde está el ganado? (opcional)" value={form.ubicacion} onChangeText={set('ubicacion')} />
      <Input label="Teléfono del socio (opcional)" value={form.socio_telefono} onChangeText={set('socio_telefono')} keyboardType="phone-pad" />
      <Input label="Notas (opcional)" value={form.notas} onChangeText={set('notas')} multiline />
      {compania && <Interruptor titulo="Compañía cerrada" detalle="Queda guardada al final de la lista" value={form.cerrada} onChange={set('cerrada')} />}
      {compania && (
        <Button title="Eliminar compañía" variant="ghost" icon="trash-outline"
          onPress={() => confirmar('Eliminar compañía', 'Se borran todos sus movimientos y cuadres. Los ingresos que ya se anotaron se conservan.', 'Eliminar', async () => { await eliminarCompania(compania.id); navigation.popTo('Companias'); })} />
      )}
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({ nota: { fontSize: 14, lineHeight: 20, color: Colors.textSecondary, marginBottom: 16 } });
