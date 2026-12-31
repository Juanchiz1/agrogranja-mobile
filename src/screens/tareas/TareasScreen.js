// src/screens/tareas/TareasScreen.js
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { Pestanas } from '../../components/common/Detalle';
import { FilaTarea } from '../../components/common/FilaTarea';
import { BotonAgregar } from '../../components/common/Lista';
import { Calendario } from './Calendario';
import { listarTareas, marcarTarea } from '../../datos/tareas';
import { useDatos } from '../../hooks/useDatos';
import { fechaCercana, primerDiaDelMes, sumarDias, todayISO } from '../../utils/fechas';
import { programarRecordatorios } from '../../utils/recordatorios';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

const VISTAS = [['pendiente', 'Pendientes'], ['calendario', 'Calendario'], ['completada', 'Hechas']];

const grupos = (tareas) => {
  const hoy = todayISO();
  const semana = sumarDias(hoy, 7);
  return [
    ['Atrasadas', t => t.fecha < hoy], ['Hoy', t => t.fecha === hoy], ['Esta semana', t => t.fecha > hoy && t.fecha <= semana], ['Más adelante', t => t.fecha > semana],
  ].map(([titulo, cumple]) => ({ titulo, tareas: tareas.filter(cumple) })).filter(g => g.tareas.length);
};

export default function TareasScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [vista, setVista] = useState('pendiente');
  const [mes, setMes] = useState(primerDiaDelMes(todayISO()));
  const [dia, setDia] = useState(todayISO());
  const [tareas, recargar] = useDatos(useCallback(() => listarTareas(uid, vista === 'calendario' ? null : vista), [uid, vista]));

  const marcar = async (t) => { await marcarTarea(t.id, t.completada ? 0 : 1); programarRecordatorios(uid); recargar(); };
  const nueva = () => navigation.navigate('TareaForm', vista === 'calendario' ? { inicial: { fecha: dia } } : undefined);
  const lista = (filas, conFecha) => (
    <View style={styles.tarjeta}>
      {filas.map((t, i) => <View key={t.id} style={i > 0 && styles.borde}><FilaTarea tarea={t} conFecha={conFecha} onPress={() => navigation.navigate('TareaForm', { tarea: t })} onMarcar={() => marcar(t)} /></View>)}
    </View>
  );

  const delDia = (tareas || []).filter(t => t.fecha === dia);
  const marcados = {};
  (tareas || []).forEach(t => { if (!t.completada) marcados[t.fecha] = (marcados[t.fecha] || 0) + 1; });

  return (
    <View style={styles.pantalla}>
      <Pestanas pestanas={VISTAS} value={vista} onChange={setVista} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {vista === 'pendiente' && tareas && (tareas.length ? grupos(tareas).map(g => (
          <View key={g.titulo}><Text style={styles.titulo}>{g.titulo}</Text>{lista(g.tareas, g.titulo !== 'Hoy')}</View>
        )) : <EmptyState title="Todo al día" subtitle="No tienes tareas pendientes." actionLabel="Agregar tarea" action={nueva} />)}
        {vista === 'completada' && tareas && (tareas.length ? lista(tareas, true) : <EmptyState title="Aún no hay tareas hechas" subtitle="Las que marques quedan aquí." />)}
        {vista === 'calendario' && (
          <>
            <Calendario mes={mes} onMes={setMes} dia={dia} onDia={setDia} marcados={marcados} />
            <Text style={styles.titulo}>{fechaCercana(dia)}</Text>
            {delDia.length ? lista(delDia) : <Text style={styles.vacio}>No hay tareas ese día.</Text>}
          </>
        )}
      </ScrollView>
      <BotonAgregar label="Agregar tarea" onPress={nueva} />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, padding: Spacing.base, paddingBottom: 100 },
  titulo: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  tarjeta: { paddingHorizontal: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  borde: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  vacio: { fontSize: 14, color: Colors.textMuted },
});
