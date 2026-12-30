// src/screens/cultivos/CultivoDetailScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Alert, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dbGet, dbQuery, dbRun, insertRecord } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { Card, Button, SelectField } from '../../components/common';
import { DateField } from '../../components/common/DateField';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, estadoCultivoLabel, unidadCultivoLabel, formatNumber, formatCurrency, nowISO, todayISO, parseNumero } from '../../utils/helpers';

const ESTADO_COLORS = { activo: Colors.success, cosechado: Colors.warning, vendido: Colors.info };

const TIPOS_EVENTO = [
  { value: 'aplicacion', label: '🧪 Aplicación de insumo' },
  { value: 'riego', label: '💧 Riego' },
  { value: 'fertilizacion', label: '🌱 Fertilización' },
  { value: 'fumigacion', label: '🌿 Fumigación' },
  { value: 'poda', label: '✂️ Poda' },
  { value: 'siembra', label: '🌾 Resiembra/trasplante' },
  { value: 'plaga', label: '🐛 Plaga detectada' },
  { value: 'enfermedad', label: '🤒 Enfermedad' },
  { value: 'cambio_estado', label: '🔄 Cambio de estado' },
  { value: 'cosecha_parcial', label: '🌾 Cosecha parcial' },
  { value: 'nota', label: '📝 Nota general' },
  { value: 'otro', label: '📋 Otro' },
];

const EVT_EMOJI = {
  aplicacion:'🧪', riego:'💧', fertilizacion:'🌱', fumigacion:'🌿',
  poda:'✂️', siembra:'🌾', plaga:'🐛', enfermedad:'🤒',
  cambio_estado:'🔄', cosecha_parcial:'🌾', nota:'📝', otro:'📋',
};

export default function CultivoDetailScreen({ navigation, route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [cultivo, setCultivo] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [gastos, setGastos] = useState({ total: 0 });
  const [showEvt, setShowEvt] = useState(false);
  const [evtForm, setEvtForm] = useState({
    tipo: 'nota', titulo: '', descripcion: '', fecha: todayISO(),
    genera_gasto: false, valor_gasto: '', proveedor: '',
  });

  useFocusEffect(useCallback(() => { loadData(); }, [id]));

  const loadData = async () => {
    const c = await dbGet('SELECT * FROM cultivos WHERE id=?', [id]);
    setCultivo(c);
    const evts = await dbQuery(
      'SELECT * FROM cultivo_eventos WHERE cultivo_id=? ORDER BY fecha DESC, creado_en DESC LIMIT 25',
      [id]
    );
    setEventos(evts || []);
    const g = await dbGet('SELECT SUM(valor) as total FROM gastos WHERE cultivo_id=? AND usuario_id=?', [id, usuario.id]);
    setGastos({ total: g?.total || 0 });
  };

  const handleDelete = () => {
    Alert.alert('Eliminar cultivo', '¿Eliminar este cultivo y todos sus registros?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        await dbRun('DELETE FROM cultivos WHERE id=?', [id]);
        navigation.goBack();
      }},
    ]);
  };

  const guardarEvento = async () => {
    if (!evtForm.titulo.trim()) { Alert.alert('Requerido', 'Escribe un título.'); return; }
    if (evtForm.genera_gasto && !(parseNumero(evtForm.valor_gasto) > 0)) { Alert.alert('Requerido', 'Escribe el valor del gasto.'); return; }
    await insertRecord('cultivo_eventos', {
      cultivo_id: id, usuario_id: usuario.id,
      tipo: evtForm.tipo, titulo: evtForm.titulo.trim(),
      descripcion: evtForm.descripcion.trim() || null,
      fecha: evtForm.fecha, pendiente_sync: 1, creado_en: nowISO(),
    });
    if (evtForm.genera_gasto && evtForm.valor_gasto) {
      await insertRecord('gastos', {
        usuario_id: usuario.id, cultivo_id: id,
        categoria: evtForm.tipo === 'fertilizacion' ? 'Fertilizantes'
          : evtForm.tipo === 'fumigacion' ? 'Plaguicidas'
          : evtForm.tipo === 'aplicacion' ? 'Fertilizantes'
          : 'Otro',
        descripcion: `${TIPOS_EVENTO.find(t => t.value === evtForm.tipo)?.label || evtForm.tipo} — ${cultivo?.nombre}`,
        valor: parseNumero(evtForm.valor_gasto),
        fecha: evtForm.fecha,
        proveedor: evtForm.proveedor || null,
        pendiente_sync: 1, creado_en: nowISO(),
      });
    }
    setEvtForm({ tipo: 'nota', titulo: '', descripcion: '', fecha: todayISO(), genera_gasto: false, valor_gasto: '', proveedor: '' });
    setShowEvt(false);
    loadData();
    Alert.alert('✅ Guardado', evtForm.genera_gasto && evtForm.valor_gasto ? 'Evento y gasto registrados.' : 'Evento registrado.');
  };

  if (!cultivo) return null;
  const estadoColor = ESTADO_COLORS[cultivo.estado] || Colors.primary;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Foto o banner */}
      {cultivo.imagen ? (
        <Image source={{ uri: cultivo.imagen }} style={styles.foto} resizeMode="cover" />
      ) : (
        <View style={[styles.banner, { backgroundColor: estadoColor }]}>
          <Text style={styles.bannerEmoji}>🌱</Text>
        </View>
      )}

      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombre}>{cultivo.nombre}</Text>
            <Text style={styles.tipo}>{cultivo.tipo}</Text>
          </View>
          <View style={[styles.estadoBadge, { backgroundColor: estadoColor + '20' }]}>
            <Text style={[styles.estadoTxt, { color: estadoColor }]}>{estadoCultivoLabel[cultivo.estado] || cultivo.estado}</Text>
          </View>
        </View>

        {/* Info grid */}
        <View style={styles.infoGrid}>
          {[
            { l: 'Siembra', v: formatDate(cultivo.fecha_siembra), i: 'calendar-outline' },
            { l: 'Área', v: cultivo.area ? `${formatNumber(cultivo.area, 2)} ${unidadCultivoLabel[cultivo.unidad] || ''}` : '—', i: 'expand-outline' },
            { l: 'Gastos totales', v: formatCurrency(gastos.total), i: 'cash-outline' },
            { l: 'Registrado', v: formatDate(cultivo.creado_en), i: 'time-outline' },
          ].map((item, i) => (
            <View key={i} style={styles.infoItem}>
              <Ionicons name={item.i} size={15} color={Colors.textMuted} />
              <View>
                <Text style={styles.infoL}>{item.l}</Text>
                <Text style={styles.infoV}>{item.v}</Text>
              </View>
            </View>
          ))}
        </View>

        {cultivo.notas ? (
          <Card style={{ marginBottom: Spacing.md }}>
            <Text style={styles.notasLbl}>📝 Notas</Text>
            <Text style={styles.notasTxt}>{cultivo.notas}</Text>
          </Card>
        ) : null}

        {/* Acciones */}
        <View style={styles.actions}>
          <Button title="Editar" icon="pencil-outline" variant="outline" style={{ flex: 1 }}
            onPress={() => navigation.navigate('CultivoForm', { id: cultivo.id })} />
          <Button title="Eliminar" icon="trash-outline" variant="danger" style={{ flex: 1 }} onPress={handleDelete} />
        </View>

        {/* Historial de eventos */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>📋 Historial del cultivo</Text>
          <TouchableOpacity onPress={() => setShowEvt(!showEvt)} style={styles.addBtn}>
            <Ionicons name={showEvt ? 'close' : 'add'} size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>

        {/* Formulario nuevo evento */}
        {showEvt && (
          <Card style={{ marginBottom: Spacing.md }}>
            <Text style={styles.formTit}>Registrar evento</Text>

            <Text style={styles.fldLbl}>Tipo de evento</Text>
            <SelectField value={evtForm.tipo} options={TIPOS_EVENTO}
              onSelect={v => setEvtForm(p => ({ ...p, tipo: v }))} style={{ marginBottom: 10 }} />

            <Text style={styles.fldLbl}>Título *</Text>
            <TextInput style={[styles.fld, { marginBottom: 10 }]}
              value={evtForm.titulo} onChangeText={v => setEvtForm(p => ({ ...p, titulo: v }))}
              placeholder="Ej: Aplicación herbicida glifosato" />

            <Text style={styles.fldLbl}>Descripción (opcional)</Text>
            <TextInput style={[styles.fld, { marginBottom: 10, minHeight: 60 }]}
              value={evtForm.descripcion} onChangeText={v => setEvtForm(p => ({ ...p, descripcion: v }))}
              placeholder="Detalles adicionales..." multiline textAlignVertical="top" />

            <Text style={styles.fldLbl}>Fecha</Text>
            <DateField value={evtForm.fecha} onChange={v => setEvtForm(p => ({ ...p, fecha: v }))} compacto style={{ marginBottom: 10 }} />

            <TouchableOpacity style={styles.chkRow}
              onPress={() => setEvtForm(p => ({ ...p, genera_gasto: !p.genera_gasto }))}>
              <View style={[styles.chkBox, evtForm.genera_gasto && styles.chkBoxSel]}>
                {evtForm.genera_gasto && <Ionicons name="checkmark" size={13} color="#fff" />}
              </View>
              <Text style={styles.chkLbl}>Este evento generó un gasto</Text>
            </TouchableOpacity>

            {evtForm.genera_gasto && (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fldLbl}>Valor ($)</Text>
                  <TextInput style={styles.fld} value={evtForm.valor_gasto}
                    onChangeText={v => setEvtForm(p => ({ ...p, valor_gasto: v }))}
                    keyboardType="decimal-pad" placeholder="65000" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fldLbl}>Proveedor</Text>
                  <TextInput style={styles.fld} value={evtForm.proveedor}
                    onChangeText={v => setEvtForm(p => ({ ...p, proveedor: v }))}
                    placeholder="Agroproveedora..." />
                </View>
              </View>
            )}

            <Button title="Guardar evento" onPress={guardarEvento} icon="checkmark-circle" style={{ marginTop: 12 }} />
          </Card>
        )}

        {/* Timeline */}
        {eventos.length === 0 ? (
          <View style={styles.emptyEvts}>
            <Text style={styles.emptyTxt}>Sin eventos registrados.</Text>
            <Text style={styles.emptyTxt2}>Registra riegos, aplicaciones, plagas y más.</Text>
          </View>
        ) : (
          <View style={styles.timeline}>
            {eventos.map((evt, i) => (
              <View key={evt.id} style={styles.tlItem}>
                <View style={styles.tlLeft}>
                  <View style={styles.tlDot}>
                    <Text style={styles.tlEmoji}>{EVT_EMOJI[evt.tipo] || '📋'}</Text>
                  </View>
                  {i < eventos.length - 1 && <View style={styles.tlLine} />}
                </View>
                <View style={styles.tlContent}>
                  <View style={styles.tlHeader}>
                    <Text style={styles.tlTit}>{evt.titulo}</Text>
                    <Text style={styles.tlFecha}>{formatDate(evt.fecha)}</Text>
                  </View>
                  {evt.descripcion ? <Text style={styles.tlDesc}>{evt.descripcion}</Text> : null}
                  <View style={[styles.tlTipoBadge, { backgroundColor: Colors.secondary + '15' }]}>
                    <Text style={[styles.tlTipoTxt, { color: Colors.secondary }]}>
                      {TIPOS_EVENTO.find(t => t.value === evt.tipo)?.label || evt.tipo}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  foto: { width: '100%', height: 220 },
  banner: { height: 130, alignItems: 'center', justifyContent: 'center' },
  bannerEmoji: { fontSize: 60 },
  content: { padding: Spacing.base },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: Spacing.lg },
  nombre: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  tipo: { fontSize: 14, color: Colors.textMuted, marginTop: 2 },
  estadoBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  estadoTxt: { fontSize: 12, fontWeight: '700' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.md },
  infoItem: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', width: '47%', backgroundColor: Colors.surface, borderRadius: BorderRadius.md, padding: Spacing.md, ...Shadows.small },
  infoL: { fontSize: 11, color: Colors.textMuted },
  infoV: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  notasLbl: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginBottom: 4 },
  notasTxt: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.xl },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  addBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.cultivos, alignItems: 'center', justifyContent: 'center' },
  formTit: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.md },
  fldLbl: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4 },
  fld: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: BorderRadius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary, backgroundColor: '#F8FAF8' },
  chkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  chkBox: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  chkBoxSel: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  chkLbl: { fontSize: 13, color: Colors.textPrimary, flex: 1 },
  emptyEvts: { alignItems: 'center', paddingVertical: Spacing.xl },
  emptyTxt: { fontSize: 14, color: Colors.textMuted, fontWeight: '600' },
  emptyTxt2: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  timeline: { gap: 0 },
  tlItem: { flexDirection: 'row', gap: 12, paddingBottom: 20 },
  tlLeft: { alignItems: 'center' },
  tlDot: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.cultivos + '20', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  tlEmoji: { fontSize: 20 },
  tlLine: { width: 2, flex: 1, backgroundColor: Colors.borderLight, marginTop: 4 },
  tlContent: { flex: 1, paddingTop: 4 },
  tlHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 4 },
  tlTit: { flex: 1, fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  tlFecha: { fontSize: 12, color: Colors.textMuted },
  tlDesc: { fontSize: 13, color: Colors.textSecondary, marginBottom: 6, lineHeight: 18 },
  tlTipoBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  tlTipoTxt: { fontSize: 11, fontWeight: '600' },
});
