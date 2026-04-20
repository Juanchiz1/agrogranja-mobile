// src/database/sync.js
import axios from 'axios';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system';
import { dbQuery, dbRun, dbGet } from './db';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Estado de conectividad ───────────────────────────────
export const isOnline = async () => {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected && state.isInternetReachable;
  } catch {
    return false;
  }
};

// ─── Obtener configuración del servidor ──────────────────
export const getServerConfig = async () => {
  const token = await AsyncStorage.getItem('api_token');
  const url = await AsyncStorage.getItem('servidor_url') || 'http://192.168.1.100:8000';
  return { token, baseURL: url };
};

// ─── Cliente axios configurado ────────────────────────────
const getAxiosClient = async () => {
  const { token, baseURL } = await getServerConfig();
  return axios.create({
    baseURL: `${baseURL}/api`,
    timeout: 15000,
    headers: {
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });
};

// ─── Subir foto al servidor ───────────────────────────────
export const uploadPhoto = async (localPath, endpoint) => {
  try {
    const { token, baseURL } = await getServerConfig();
    const filename = localPath.split('/').pop();
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    const formData = new FormData();
    formData.append('foto', { uri: localPath, name: filename, type });

    const response = await axios.post(
      `${baseURL}/api/${endpoint}`,
      formData,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000,
      }
    );
    return response.data?.ruta || null;
  } catch (err) {
    console.warn('[SYNC] Error subiendo foto:', err.message);
    return null;
  }
};

// ─── Sincronización de cultivos ───────────────────────────
const syncCultivos = async (client, usuarioId) => {
  const pendientes = await dbQuery(
    'SELECT * FROM cultivos WHERE pendiente_sync = 1 AND usuario_id = ?',
    [usuarioId]
  );

  for (const cultivo of pendientes) {
    try {
      const payload = {
        tipo: cultivo.tipo,
        nombre: cultivo.nombre,
        fecha_siembra: cultivo.fecha_siembra,
        area: cultivo.area,
        unidad: cultivo.unidad,
        estado: cultivo.estado,
        notas: cultivo.notas,
      };

      let serverId = cultivo.server_id;
      if (serverId) {
        await client.put(`/cultivos/${serverId}`, payload);
      } else {
        const res = await client.post('/cultivos', payload);
        serverId = res.data?.id;
      }

      await dbRun(
        'UPDATE cultivos SET pendiente_sync = 0, server_id = ? WHERE id = ?',
        [serverId, cultivo.id]
      );
    } catch (err) {
      console.warn(`[SYNC] Cultivo ${cultivo.id} error:`, err.message);
    }
  }
};

// ─── Sincronización de animales ───────────────────────────
const syncAnimales = async (client, usuarioId) => {
  const pendientes = await dbQuery(
    'SELECT * FROM animales WHERE pendiente_sync = 1 AND usuario_id = ?',
    [usuarioId]
  );

  for (const animal of pendientes) {
    try {
      const payload = {
        especie: animal.especie,
        nombre_lote: animal.nombre_lote,
        cantidad: animal.cantidad,
        fecha_ingreso: animal.fecha_ingreso,
        estado: animal.estado,
        peso_promedio: animal.peso_promedio,
        unidad_peso: animal.unidad_peso,
        notas: animal.notas,
        ubicacion: animal.ubicacion,
        etapa_vida: animal.etapa_vida,
        produccion: animal.produccion,
      };

      let serverId = animal.server_id;
      if (serverId) {
        await client.put(`/animales/${serverId}`, payload);
      } else {
        const res = await client.post('/animales', payload);
        serverId = res.data?.id;
      }

      await dbRun(
        'UPDATE animales SET pendiente_sync = 0, server_id = ? WHERE id = ?',
        [serverId, animal.id]
      );
    } catch (err) {
      console.warn(`[SYNC] Animal ${animal.id} error:`, err.message);
    }
  }
};

// ─── Sincronización de gastos ─────────────────────────────
const syncGastos = async (client, usuarioId) => {
  const pendientes = await dbQuery(
    'SELECT * FROM gastos WHERE pendiente_sync = 1 AND usuario_id = ?',
    [usuarioId]
  );

  for (const gasto of pendientes) {
    try {
      const payload = {
        categoria: gasto.categoria,
        descripcion: gasto.descripcion,
        valor: gasto.valor,
        fecha: gasto.fecha,
        proveedor: gasto.proveedor,
        notas: gasto.notas,
        cultivo_id: gasto.cultivo_id,
        animal_id: gasto.animal_id,
      };

      let serverId = gasto.server_id;
      if (serverId) {
        await client.put(`/gastos/${serverId}`, payload);
      } else {
        const res = await client.post('/gastos', payload);
        serverId = res.data?.id;
      }

      await dbRun(
        'UPDATE gastos SET pendiente_sync = 0, server_id = ? WHERE id = ?',
        [serverId, gasto.id]
      );
    } catch (err) {
      console.warn(`[SYNC] Gasto ${gasto.id} error:`, err.message);
    }
  }
};

// ─── Sincronización de ingresos ───────────────────────────
const syncIngresos = async (client, usuarioId) => {
  const pendientes = await dbQuery(
    'SELECT * FROM ingresos WHERE pendiente_sync = 1 AND usuario_id = ?',
    [usuarioId]
  );

  for (const ingreso of pendientes) {
    try {
      const payload = {
        tipo: ingreso.tipo,
        descripcion: ingreso.descripcion,
        valor_total: ingreso.valor_total,
        fecha: ingreso.fecha,
        comprador: ingreso.comprador,
        notas: ingreso.notas,
      };

      let serverId = ingreso.server_id;
      if (serverId) {
        await client.put(`/ingresos/${serverId}`, payload);
      } else {
        const res = await client.post('/ingresos', payload);
        serverId = res.data?.id;
      }

      await dbRun(
        'UPDATE ingresos SET pendiente_sync = 0, server_id = ? WHERE id = ?',
        [serverId, ingreso.id]
      );
    } catch (err) {
      console.warn(`[SYNC] Ingreso ${ingreso.id} error:`, err.message);
    }
  }
};

// ─── Sincronización de tareas ─────────────────────────────
const syncTareas = async (client, usuarioId) => {
  const pendientes = await dbQuery(
    'SELECT * FROM tareas WHERE pendiente_sync = 1 AND usuario_id = ?',
    [usuarioId]
  );

  for (const tarea of pendientes) {
    try {
      const payload = {
        titulo: tarea.titulo,
        tipo: tarea.tipo,
        fecha: tarea.fecha,
        hora: tarea.hora,
        completada: tarea.completada,
        prioridad: tarea.prioridad,
        notas: tarea.notas,
        responsable: tarea.responsable,
        cultivo_id: tarea.cultivo_id,
        animal_id: tarea.animal_id,
      };

      let serverId = tarea.server_id;
      if (serverId) {
        await client.put(`/tareas/${serverId}`, payload);
      } else {
        const res = await client.post('/tareas', payload);
        serverId = res.data?.id;
      }

      await dbRun(
        'UPDATE tareas SET pendiente_sync = 0, server_id = ? WHERE id = ?',
        [serverId, tarea.id]
      );
    } catch (err) {
      console.warn(`[SYNC] Tarea ${tarea.id} error:`, err.message);
    }
  }
};

// ─── Sincronización de cosechas ───────────────────────────
const syncCosechas = async (client, usuarioId) => {
  const pendientes = await dbQuery(
    'SELECT * FROM cosechas WHERE pendiente_sync = 1 AND usuario_id = ?',
    [usuarioId]
  );

  for (const cosecha of pendientes) {
    try {
      const payload = {
        producto: cosecha.producto,
        cantidad: cosecha.cantidad,
        unidad: cosecha.unidad,
        precio_unitario: cosecha.precio_unitario,
        valor_estimado: cosecha.valor_estimado,
        fecha_cosecha: cosecha.fecha_cosecha,
        calidad: cosecha.calidad,
        destino: cosecha.destino,
        comprador: cosecha.comprador,
        observaciones: cosecha.observaciones,
        cultivo_id: cosecha.cultivo_id,
      };

      let serverId = cosecha.server_id;
      if (serverId) {
        await client.put(`/cosechas/${serverId}`, payload);
      } else {
        const res = await client.post('/cosechas', payload);
        serverId = res.data?.id;
      }

      await dbRun(
        'UPDATE cosechas SET pendiente_sync = 0, server_id = ? WHERE id = ?',
        [serverId, cosecha.id]
      );
    } catch (err) {
      console.warn(`[SYNC] Cosecha ${cosecha.id} error:`, err.message);
    }
  }
};

// ─── Sincronización de personas ───────────────────────────
const syncPersonas = async (client, usuarioId) => {
  const pendientes = await dbQuery(
    'SELECT * FROM personas WHERE pendiente_sync = 1 AND usuario_id = ?',
    [usuarioId]
  );

  for (const persona of pendientes) {
    try {
      const payload = {
        tipo: persona.tipo,
        nombre: persona.nombre,
        telefono: persona.telefono,
        email: persona.email,
        direccion: persona.direccion,
        cargo: persona.cargo,
        activo: persona.activo,
        notas: persona.notas,
      };

      let serverId = persona.server_id;
      if (serverId) {
        await client.put(`/personas/${serverId}`, payload);
      } else {
        const res = await client.post('/personas', payload);
        serverId = res.data?.id;
      }

      await dbRun(
        'UPDATE personas SET pendiente_sync = 0, server_id = ? WHERE id = ?',
        [serverId, persona.id]
      );
    } catch (err) {
      console.warn(`[SYNC] Persona ${persona.id} error:`, err.message);
    }
  }
};

// ─── Sincronización de inventario ────────────────────────
const syncInventario = async (client, usuarioId) => {
  const pendientes = await dbQuery(
    'SELECT * FROM inventario WHERE pendiente_sync = 1 AND usuario_id = ?',
    [usuarioId]
  );

  for (const item of pendientes) {
    try {
      const payload = {
        nombre: item.nombre,
        categoria: item.categoria,
        cantidad_actual: item.cantidad_actual,
        stock_minimo: item.stock_minimo,
        unidad: item.unidad,
        precio_unitario: item.precio_unitario,
        proveedor: item.proveedor,
        ubicacion: item.ubicacion,
        uso_principal: item.uso_principal,
      };

      let serverId = item.server_id;
      if (serverId) {
        await client.put(`/inventario/${serverId}`, payload);
      } else {
        const res = await client.post('/inventario', payload);
        serverId = res.data?.id;
      }

      await dbRun(
        'UPDATE inventario SET pendiente_sync = 0, server_id = ? WHERE id = ?',
        [serverId, item.id]
      );
    } catch (err) {
      console.warn(`[SYNC] Inventario ${item.id} error:`, err.message);
    }
  }
};

// ─── Contar registros pendientes ──────────────────────────
export const countPendingSync = async (usuarioId) => {
  const tables = [
    'cultivos', 'animales', 'gastos', 'ingresos',
    'tareas', 'cosechas', 'personas', 'inventario',
  ];
  let total = 0;
  for (const table of tables) {
    const row = await dbGet(
      `SELECT COUNT(*) as cnt FROM ${table} WHERE pendiente_sync = 1 AND usuario_id = ?`,
      [usuarioId]
    );
    total += row?.cnt || 0;
  }
  return total;
};

// ─── Sincronización completa ──────────────────────────────
export const syncAll = async (usuarioId) => {
  const online = await isOnline();
  if (!online) {
    console.log('[SYNC] Sin conexión — sincronización omitida');
    return { success: false, reason: 'offline', synced: 0 };
  }

  const { token } = await getServerConfig();
  if (!token) {
    console.log('[SYNC] Sin token de autenticación');
    return { success: false, reason: 'no_token', synced: 0 };
  }

  try {
    const client = await getAxiosClient();

    await syncCultivos(client, usuarioId);
    await syncAnimales(client, usuarioId);
    await syncGastos(client, usuarioId);
    await syncIngresos(client, usuarioId);
    await syncTareas(client, usuarioId);
    await syncCosechas(client, usuarioId);
    await syncPersonas(client, usuarioId);
    await syncInventario(client, usuarioId);

    const pending = await countPendingSync(usuarioId);
    console.log(`[SYNC] Completado. Pendientes restantes: ${pending}`);
    return { success: true, pending };
  } catch (err) {
    console.error('[SYNC] Error general:', err.message);
    return { success: false, reason: err.message };
  }
};
