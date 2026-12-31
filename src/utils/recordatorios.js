// src/utils/recordatorios.js
// Notificaciones que programa el propio celular. No usan servidor ni internet.
// Se importa cada función por separado: el índice del paquete activa las notificaciones remotas, que la app no usa.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelAllScheduledNotificationsAsync } from 'expo-notifications/build/cancelAllScheduledNotificationsAsync';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications/build/NotificationPermissions';
import { setNotificationHandler } from 'expo-notifications/build/NotificationsHandler';
import { scheduleNotificationAsync } from 'expo-notifications/build/scheduleNotificationAsync';
import { setNotificationChannelAsync } from 'expo-notifications/build/setNotificationChannelAsync';
import { armarAvisos } from './avisosAgenda';
import { todayISO } from './helpers';

const CLAVE = '@agrogranja_recordatorios';
const CANAL = 'agenda';
const IMPORTANCIA_NORMAL = 5; // AndroidImportance.DEFAULT
export const HORAS = ['05:00', '06:00', '07:00', '18:00'];

setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export const leerAjustes = async () => {
  try { return { activo: false, hora: '06:00', ...JSON.parse(await AsyncStorage.getItem(CLAVE)) }; } catch { return { activo: false, hora: '06:00' }; }
};

let programados = null; // lo último que se programó, para no repetir trabajo
let cola = Promise.resolve();
const enOrden = (tarea) => {
  cola = cola.then(tarea).catch(e => { programados = null; console.warn('[recordatorios]', e.message); });
  return cola;
};

export const programarRecordatorios = (uid) => enOrden(async () => {
  const { activo, hora } = await leerAjustes();
  if (!activo) return;
  const avisos = await armarAvisos(uid, todayISO(), new Date(), hora);
  const firma = JSON.stringify(avisos);
  if (firma === programados) return;
  await cancelAllScheduledNotificationsAsync();
  for (const a of avisos) {
    await scheduleNotificationAsync({ content: { title: a.titulo, body: a.cuerpo }, trigger: { type: 'date', date: a.fecha, channelId: CANAL } });
  }
  programados = firma;
});

export const cancelarRecordatorios = () => enOrden(async () => { programados = null; await cancelAllScheduledNotificationsAsync(); });

// Devuelve un mensaje si no se pudo activar
export const cambiarRecordatorios = async (uid, ajustes) => {
  if (ajustes.activo) {
    // En Android 13 o superior el permiso solo se puede pedir si ya hay un canal
    await setNotificationChannelAsync(CANAL, { name: 'Agenda de la finca', importance: IMPORTANCIA_NORMAL });
    const permiso = await getPermissionsAsync();
    const { granted } = permiso.granted ? permiso : await requestPermissionsAsync();
    if (!granted) return 'Android no tiene permitidas las notificaciones de AgroGranja. Actívalas en los ajustes del celular.';
  }
  await AsyncStorage.setItem(CLAVE, JSON.stringify(ajustes));
  if (ajustes.activo) await programarRecordatorios(uid); else await cancelarRecordatorios();
  return null;
};
