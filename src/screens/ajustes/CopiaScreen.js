// src/screens/ajustes/CopiaScreen.js
import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useBloqueo } from '../../context/BloqueoContext';
import { Button } from '../../components/common';
import { Interruptor } from '../../components/common/Registro';
import { Icono } from '../../components/common/Icono';
import { guardarCopiaEnCelular, compartirCopia, elegirCopia, restaurarCopia } from '../../utils/archivos';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { diasEntre, formatDate, todayISO } from '../../utils/fechas';
import { plural } from '../../utils/numeros';

const cuando = (fecha) => {
  if (!fecha) return 'Todavía no has guardado una copia.';
  const dias = diasEntre(fecha, todayISO());
  return `Última copia: ${dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : `hace ${dias} días`}.`;
};

export default function CopiaScreen() {
  const { usuario, abrirFinca, cerrarFinca, eliminarFinca, recargar } = useAuth();
  const { bloqueoActivo, cambiarBloqueo } = useBloqueo();
  const [ocupado, setOcupado] = useState(null);

  const hacer = async (cual, tarea) => {
    setOcupado(cual);
    try { await tarea(); } catch (e) {
      console.warn('[copia]', e.message);
      Alert.alert('No se pudo completar', e.message);
    } finally { setOcupado(null); }
  };

  const guardar = () => hacer('guardar', async () => {
    const nombre = await guardarCopiaEnCelular(usuario);
    if (!nombre) return;
    await recargar();
    Alert.alert('Copia guardada', `El archivo se llama ${nombre}. Pásalo a una memoria o a otro celular para no perderlo si este se daña.`);
  });

  const compartir = () => hacer('compartir', async () => { await compartirCopia(usuario); await recargar(); });

  const restaurar = () => hacer('restaurar', async () => {
    const copia = await elegirCopia();
    if (!copia) return;
    const { finca, fecha, registros } = copia.resumen;
    Alert.alert('Restaurar copia', `${finca}, del ${formatDate(fecha?.slice(0, 10))}, con ${plural(registros, 'registro', 'registros')}. Se abrirá como otra finca; la actual no se borra.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Restaurar', onPress: () => hacer('restaurar', async () => { await abrirFinca(await restaurarCopia(copia.respaldo)); }) },
    ]);
  });

  const cambiar = async (nuevo) => {
    const aviso = await cambiarBloqueo(nuevo);
    if (aviso) Alert.alert('No se pudo activar', aviso);
  };

  const eliminar = () => Alert.alert('Borrar esta finca', `Se borrará todo lo de ${usuario.nombre_finca || 'esta finca'}: cuentas, animales, cultivos y fotos. No se puede deshacer.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Borrar todo', style: 'destructive', onPress: () => hacer('borrar', eliminarFinca) },
  ]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.tarjeta}>
        <Icono name="copia" size={40} />
        <Text style={styles.titulo}>Copia de la finca</Text>
        <Text style={styles.texto}>
          Tus datos están solo en este celular. La copia es un archivo con todo, también las fotos, para recuperarlo si cambias de celular.
        </Text>
        <Text style={styles.estado}>{cuando(usuario.ultima_copia)}</Text>
        <Button title="Guardar copia en el celular" icon="download-outline" loading={ocupado === 'guardar'} disabled={Boolean(ocupado)} onPress={guardar} />
        <Button title="Pasar la copia a otro lado" variant="secondary" icon="share-outline" loading={ocupado === 'compartir'} disabled={Boolean(ocupado)} onPress={compartir} />
        <Button title="Restaurar una copia" variant="ghost" loading={ocupado === 'restaurar'} disabled={Boolean(ocupado)} onPress={restaurar} />
      </View>

      <Text style={styles.seccion}>Seguridad</Text>
      <Interruptor titulo="Bloquear la app" detalle="Pide la huella o el PIN del celular al abrir" value={bloqueoActivo} onChange={cambiar} />

      <Text style={styles.seccion}>Fincas</Text>
      <Button title="Cambiar de finca" variant="secondary" icon="swap-horizontal-outline" onPress={cerrarFinca} />
      <Button title="Borrar esta finca" variant="ghost" icon="trash-outline" loading={ocupado === 'borrar'} disabled={Boolean(ocupado)} onPress={eliminar} textStyle={{ color: Colors.danger }} style={{ marginTop: Spacing.sm }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxxl },
  tarjeta: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.lg, gap: 10, ...Shadows.small },
  titulo: { fontSize: 19, fontWeight: '800', color: Colors.textPrimary },
  texto: { fontSize: 15, lineHeight: 22, color: Colors.textSecondary },
  estado: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  seccion: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.xl, marginBottom: Spacing.sm },
});
