// src/utils/avisos.js
import { Alert } from 'react-native';

export const confirmar = (titulo, mensaje, boton, accion) => Alert.alert(titulo, mensaje, [
  { text: 'Cancelar', style: 'cancel' },
  { text: boton, style: 'destructive', onPress: accion },
]);

export const faltaDato = (titulo, mensaje) => { Alert.alert(titulo, mensaje); return false; };

// Ejecuta un guardado. Si falla lo dice y devuelve false; el detalle queda en la consola
export const intentar = async (tarea, titulo = 'No se pudo guardar') => {
  try {
    await tarea();
    return true;
  } catch (e) {
    console.warn('[guardar]', e.message);
    Alert.alert(titulo, 'Inténtalo de nuevo.');
    return false;
  }
};
