// src/screens/ingresos/IngresoFormScreen.js
import React, { useState, useEffect } from 'react';
import { Alert, View, StyleSheet } from 'react-native';
import { dbQuery, insertRecord, updateRecord, deleteRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Input, Button, SelectField } from '../../components/common';
import { ICONO_INGRESO } from '../../components/common/Icono';
import { PantallaFormulario, CampoValor, Opciones, Chips, FechaRapida, MasDetalles } from '../../components/common/Registro';
import { todayISO, nowISO, parseNumero, numeroATexto, formatCurrency, tipoIngresoLabel } from '../../utils/helpers';

const vacio = () => ({
  tipo: null, descripcion: '', valor_total: '', cantidad: '', unidad: '', fecha: todayISO(),
  comprador: '', notas: '', cultivo_id: null, animal_id: null,
});

export default function IngresoFormScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const ingreso = route.params?.ingreso;
  const [form, setForm] = useState(() => {
    // inicial: lo que entendió Flor, para terminarlo a mano
    const base = ingreso || route.params?.inicial || {};
    return {
      ...vacio(), ...Object.fromEntries(Object.keys(vacio()).map(k => [k, base[k] ?? vacio()[k]])),
      valor_total: numeroATexto(base.valor_total ?? base.valor), cantidad: numeroATexto(base.cantidad),
    };
  });
  const [frecuentes, setFrecuentes] = useState([]);
  const [cultivos, setCultivos] = useState([]);
  const [animales, setAnimales] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    (async () => {
      const uid = [usuario.id];
      const [repetidos, c, a] = await Promise.all([
        dbQuery(`SELECT tipo, descripcion, comprador, unidad, MAX(fecha) AS fecha FROM ingresos
                 WHERE usuario_id=? GROUP BY tipo, descripcion ORDER BY fecha DESC LIMIT 60`, uid),
        dbQuery('SELECT id, nombre FROM cultivos WHERE usuario_id=? ORDER BY nombre', uid),
        dbQuery('SELECT id, especie, nombre_lote FROM animales WHERE usuario_id=? ORDER BY nombre_lote', uid),
      ]);
      setFrecuentes(repetidos);
      setCultivos([{ value: null, label: 'Ninguno' }, ...c.map(x => ({ value: x.id, label: x.nombre }))]);
      setAnimales([{ value: null, label: 'Ninguno' }, ...a.map(x => ({ value: x.id, label: x.nombre_lote || x.especie }))]);
    })().catch(e => console.warn('[ingreso]', e.message));
  }, [usuario.id]);

  const sugeridos = frecuentes.filter(f => f.tipo === form.tipo).slice(0, 4);
  const usarFrecuente = (descripcion) => {
    const f = sugeridos.find(x => x.descripcion === descripcion);
    setForm(p => ({ ...p, descripcion, comprador: f.comprador || p.comprador, unidad: f.unidad || p.unidad }));
  };

  const guardar = async (otro) => {
    const valor = parseNumero(form.valor_total);
    if (!(valor > 0)) { Alert.alert('Falta el valor', 'Escribe cuánto recibiste.'); return; }
    if (!form.tipo) { Alert.alert('Falta el tipo', 'Elige qué vendiste.'); return; }
    setSaving(true);
    try {
      const cantidad = parseNumero(form.cantidad);
      const descripcion = form.descripcion.trim() || tipoIngresoLabel[form.tipo];
      const datos = {
        tipo: form.tipo, descripcion, valor_total: valor, cantidad, unidad: form.unidad.trim() || null,
        precio_unitario: cantidad > 0 ? Math.round((valor / cantidad) * 100) / 100 : null,
        fecha: form.fecha, comprador: form.comprador.trim() || null, notas: form.notas.trim() || null,
        cultivo_id: form.cultivo_id, animal_id: form.animal_id,
      };
      if (ingreso?.id) await updateRecord('ingresos', ingreso.id, datos);
      else await insertRecord('ingresos', { ...datos, usuario_id: usuario.id, creado_en: nowISO() });
      if (otro) {
        setForm({ ...vacio(), fecha: form.fecha });
        Alert.alert('Ingreso guardado', `${descripcion}: ${formatCurrency(valor)}`);
      } else navigation.goBack();
    } catch (e) {
      console.warn('[ingreso]', e.message);
      Alert.alert('No se pudo guardar', 'Inténtalo de nuevo.');
    } finally { setSaving(false); }
  };

  const eliminar = () => Alert.alert('Eliminar ingreso', `Se borrará "${ingreso.descripcion}".`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => { await deleteRecord('ingresos', ingreso.id); navigation.goBack(); } },
  ]);

  return (
    <PantallaFormulario pie={<>
      {!ingreso && <Button title="Guardar y otro" variant="secondary" disabled={saving} onPress={() => guardar(true)} style={styles.boton} />}
      <Button title={ingreso ? 'Guardar cambios' : 'Guardar'} loading={saving} onPress={() => guardar(false)} style={styles.boton} />
    </>}>
      <CampoValor label="¿Cuánto recibiste?" value={form.valor_total} onChange={set('valor_total')} autoFocus={!ingreso && !route.params?.inicial} />
      <Opciones label="¿Por qué?" value={form.tipo} onChange={set('tipo')}
        opciones={Object.entries(tipoIngresoLabel).map(([value, label]) => ({ value, label, icono: ICONO_INGRESO[value] }))} />
      {sugeridos.length > 0 && !ingreso && (
        <Chips label="Lo mismo de antes" value={form.descripcion} onChange={usarFrecuente}
          opciones={sugeridos.map(f => ({ value: f.descripcion, label: f.descripcion }))} />
      )}
      <Input label="Descripción (opcional)" value={form.descripcion} onChangeText={set('descripcion')} placeholder="Ej: Leche de la semana" />
      <FechaRapida value={form.fecha} onChange={set('fecha')} />

      <MasDetalles abierto={Boolean(ingreso)} texto="Agregar comprador, cantidad o cultivo">
        <Input label="Comprador" value={form.comprador} onChangeText={set('comprador')} placeholder="¿A quién le vendiste?" />
        <View style={styles.fila}>
          <Input label="Cantidad" value={form.cantidad} onChangeText={set('cantidad')} keyboardType="decimal-pad" placeholder="100" style={{ flex: 1 }} />
          <Input label="Unidad" value={form.unidad} onChangeText={set('unidad')} placeholder="litros" style={{ flex: 1 }} />
        </View>
        <SelectField label="¿De cuál cultivo?" value={form.cultivo_id} options={cultivos} onSelect={set('cultivo_id')} />
        <SelectField label="¿De cuál animal?" value={form.animal_id} options={animales} onSelect={set('animal_id')} />
        <Input label="Notas" value={form.notas} onChangeText={set('notas')} multiline numberOfLines={3} />
      </MasDetalles>
      {ingreso && <Button title="Eliminar ingreso" variant="ghost" icon="trash-outline" onPress={eliminar} />}
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 8 },
  boton: { flex: 1 },
});
