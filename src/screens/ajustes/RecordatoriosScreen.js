// src/screens/ajustes/RecordatoriosScreen.js
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { FlorRedonda } from '../../components/common/Flor';
import { Chips, Interruptor } from '../../components/common/Registro';
import { cambiarRecordatorios, HORAS, leerAjustes } from '../../utils/recordatorios';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

const enPalabras = (h) => { const n = Number(h.slice(0, 2)); return `${n > 12 ? n - 12 : n} ${n < 12 ? 'a. m.' : 'p. m.'}`; };

export default function RecordatoriosScreen() {
  const { usuario } = useAuth();
  const [ajustes, setAjustes] = useState(null);
  useEffect(() => { leerAjustes().then(setAjustes); }, []);
  if (!ajustes) return <View style={styles.pantalla} />;

  const cambiar = async (cambio) => {
    const nuevos = { ...ajustes, ...cambio };
    setAjustes(nuevos);
    try {
      const problema = await cambiarRecordatorios(usuario.id, nuevos);
      if (problema) { setAjustes({ ...nuevos, activo: false }); Alert.alert('No se pudo activar', problema); }
    } catch (e) {
      console.warn('[recordatorios]', e.message);
      setAjustes(ajustes);
      Alert.alert('No se pudo cambiar', 'Inténtalo de nuevo.');
    }
  };

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.scroll}>
      <View style={styles.tarjeta}>
        <FlorRedonda size={56} animo={ajustes.activo ? 'feliz' : 'normal'} />
        <Text style={styles.texto}>Te aviso de las tareas a su hora. Cada día con pendientes te mando un resumen con tareas, vacunas, partos y pagos.</Text>
      </View>
      <Interruptor titulo="Recibir recordatorios" detalle="Los programa tu celular, sin internet" value={ajustes.activo} onChange={activo => cambiar({ activo })} />
      {ajustes.activo && <Chips label="¿A qué hora te mando el resumen?" value={ajustes.hora} onChange={hora => cambiar({ hora })} opciones={HORAS.map(h => ({ value: h, label: enPalabras(h) }))} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.base },
  tarjeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.base, marginBottom: Spacing.md, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  texto: { flex: 1, fontSize: 15, lineHeight: 22, color: Colors.textSecondary },
});
