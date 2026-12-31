// src/utils/archivos.js
// Fotos y copias de seguridad: todo queda en el celular, nada se envía a internet.
import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { armarRespaldo, restaurarRespaldo, validarRespaldo, fotosEnUso } from '../database/respaldo';
import { updateRecord } from '../database/db';
import { nowISO, todayISO } from './helpers';

const carpetaFotos = () => {
  const carpeta = new Directory(Paths.document, 'fotos');
  if (!carpeta.exists) carpeta.create({ intermediates: true });
  return carpeta;
};

// La cámara entrega un archivo temporal que Android puede borrar; se copia a la carpeta de la app
export const guardarFotoLocal = async (uri) => {
  const destino = new File(carpetaFotos(), `foto_${Date.now()}.jpg`);
  await new File(uri).copy(destino);
  return destino.uri;
};

const leerFoto = async (uri) => {
  try {
    const archivo = new File(uri);
    return archivo.exists ? { nombre: uri.split('/').pop(), base64: await archivo.base64() } : null;
  } catch { return null; }
};

const escribirFoto = async (nombre, base64) => {
  // El nombre viene del archivo de copia: se descarta cualquier ruta
  const limpio = nombre.split(/[\\/]/).pop().replace(/[^\w.-]/g, '');
  const archivo = new File(carpetaFotos(), `r${Date.now()}_${limpio}`);
  await archivo.write(base64, { encoding: 'base64' });
  return archivo.uri;
};

export const limpiarFotosSinUso = async () => {
  try {
    const usadas = await fotosEnUso();
    for (const archivo of carpetaFotos().list()) {
      if (archivo instanceof File && !usadas.has(archivo.uri)) archivo.delete();
    }
  } catch (e) { console.warn('[fotos]', e.message); }
};

const nombreCopia = (usuario) => {
  const finca = (usuario.nombre_finca || usuario.nombre || 'finca')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
  return `AgroGranja-${finca}-${todayISO()}.json`;
};

const contenidoCopia = async (usuario) => JSON.stringify(await armarRespaldo(usuario.id, leerFoto));

const esCancelacion = (e) => /cancel/i.test(`${e?.code} ${e?.message}`);

// Devuelve el nombre del archivo, o null si la persona no eligió carpeta
export const guardarCopiaEnCelular = async (usuario) => {
  let carpeta;
  try { carpeta = await Directory.pickDirectoryAsync(); } catch (e) {
    if (esCancelacion(e)) return null;
    throw e;
  }
  if (!carpeta) return null;
  const nombre = nombreCopia(usuario);
  const archivo = carpeta.createFile(nombre, 'application/json');
  await archivo.write(await contenidoCopia(usuario));
  await updateRecord('usuarios', usuario.id, { ultima_copia: nowISO() });
  return nombre;
};

// Abre el menú de compartir de Android: la persona decide a dónde va el archivo
export const compartirCopia = async (usuario) => {
  const archivo = new File(Paths.cache, nombreCopia(usuario));
  if (archivo.exists) archivo.delete();
  archivo.create();
  await archivo.write(await contenidoCopia(usuario));
  await Sharing.shareAsync(archivo.uri, { mimeType: 'application/json', dialogTitle: 'Guardar copia de la finca' });
  await updateRecord('usuarios', usuario.id, { ultima_copia: nowISO() });
};

// Lee el archivo sin guardar nada todavía, para poder mostrar qué contiene
export const elegirCopia = async () => {
  let elegido;
  try { elegido = await File.pickFileAsync({ mimeTypes: ['application/json', 'application/octet-stream', 'text/plain'] }); } catch (e) {
    if (esCancelacion(e)) return null;
    throw e;
  }
  if (!elegido || elegido.canceled) return null;
  let respaldo;
  try { respaldo = JSON.parse(await elegido.result.text()); } catch { throw new Error('No se pudo leer el archivo. Elige el que termina en .json.'); }
  return { respaldo, resumen: validarRespaldo(respaldo) };
};

export const restaurarCopia = (respaldo) => restaurarRespaldo(respaldo, escribirFoto);
