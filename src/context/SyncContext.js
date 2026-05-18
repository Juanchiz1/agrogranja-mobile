// src/context/SyncContext.js
import React, { createContext, useContext, useState, useCallback } from 'react';
import axios from 'axios';
import { dbQuery, dbRun, dbGet } from '../database/db';

const SUPABASE_URL = 'https://ksepwyzjlqwvwwbmfmzh.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzZXB3eXpqbHF3dnd3Ym1mbXpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNTU0MzMsImV4cCI6MjA5MTkzMTQzM30.TXtsi9jDQi5s_p5FhEJUl6meLV2BV6Mg7D1CU6VO_Ns';

const HEADERS = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=minimal',
};

// Tablas de registros crudos a sincronizar
const SYNC_TABLES = [
  'animales', 'cultivos', 'gastos', 'ingresos', 'cosechas',
  'inventario', 'tareas', 'personas',
  'animal_eventos', 'animal_pesos', 'animal_ordenos',
  'animal_lactancia', 'animal_reproduccion',
  'avicola_postura', 'porcicola_camadas',
  'cultivo_eventos', 'inventario_movimientos', 'usuario_lineas',
];

const supabasePost = async (table, payload, prefer = 'return=minimal') => {
  await axios.post(`${SUPABASE_URL}/rest/v1/${table}`, payload, {
    headers: { ...HEADERS, Prefer: prefer },
    timeout: 12000,
  });
};

// ─── Cálculo de métricas por período ─────────────────────
const calcularMetricas = async (uid, instancia, periodo, tipo_periodo) => {
  const [desde, hasta] = (() => {
    const hoy = new Date();
    if (tipo_periodo === 'mensual') {
      const ini = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      const fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
      return [ini.toISOString().slice(0,10), fin.toISOString().slice(0,10)];
    }
    if (tipo_periodo === 'trimestral') {
      const ini = new Date(hoy.getFullYear(), Math.floor(hoy.getMonth()/3)*3, 1);
      const fin = new Date(hoy.getFullYear(), Math.floor(hoy.getMonth()/3)*3 + 3, 0);
      return [ini.toISOString().slice(0,10), fin.toISOString().slice(0,10)];
    }
    if (tipo_periodo === 'anual') {
      return [`${hoy.getFullYear()}-01-01`, `${hoy.getFullYear()}-12-31`];
    }
    return ['2020-01-01', hoy.toISOString().slice(0,10)];
  })();

  const [ingresos, gastos, cosechas, cultivosActivos, animales,
         gastosCount, ingresosCount, tareasComp] = await Promise.all([
    dbGet(`SELECT COALESCE(SUM(valor_total),0) as t FROM ingresos WHERE usuario_id=? AND fecha BETWEEN ? AND ?`, [uid, desde, hasta]),
    dbGet(`SELECT COALESCE(SUM(valor),0) as t FROM gastos WHERE usuario_id=? AND fecha BETWEEN ? AND ?`, [uid, desde, hasta]),
    dbGet(`SELECT COUNT(*) as n FROM cosechas WHERE usuario_id=? AND fecha_cosecha BETWEEN ? AND ?`, [uid, desde, hasta]),
    dbGet(`SELECT COUNT(*) as n FROM cultivos WHERE usuario_id=? AND estado='activo'`, [uid]),
    dbGet(`SELECT COALESCE(SUM(cantidad),0) as n FROM animales WHERE usuario_id=? AND estado='activo'`, [uid]),
    dbGet(`SELECT COUNT(*) as n FROM gastos WHERE usuario_id=? AND fecha BETWEEN ? AND ?`, [uid, desde, hasta]),
    dbGet(`SELECT COUNT(*) as n FROM ingresos WHERE usuario_id=? AND fecha BETWEEN ? AND ?`, [uid, desde, hasta]),
    dbGet(`SELECT COUNT(*) as n FROM tareas WHERE usuario_id=? AND completada=1 AND fecha BETWEEN ? AND ?`, [uid, desde, hasta]),
  ]);

  // ROI promedio por cultivo en el período
  const cultivosRoi = await dbQuery(
    `SELECT c.id,
       COALESCE((SELECT SUM(g.valor) FROM gastos g WHERE g.cultivo_id=c.id AND g.fecha BETWEEN ? AND ?),0) as gastos_c,
       COALESCE((SELECT SUM(i.valor_total) FROM ingresos i WHERE i.cultivo_id=c.id AND i.fecha BETWEEN ? AND ?),0) as ingresos_c
     FROM cultivos c WHERE c.usuario_id=? AND c.estado='activo'`,
    [desde, hasta, desde, hasta, uid]
  );
  let roiPromedio = 0;
  if (cultivosRoi?.length > 0) {
    const rois = cultivosRoi
      .filter(c => c.gastos_c > 0)
      .map(c => ((c.ingresos_c - c.gastos_c) / c.gastos_c) * 100);
    roiPromedio = rois.length > 0 ? rois.reduce((a,b) => a+b, 0) / rois.length : 0;
  }

  const totalIngresos = ingresos?.t || 0;
  const totalGastos   = gastos?.t   || 0;

  return {
    usuario_id: String(uid),
    instancia:  instancia || 'AgroGranja Mobile',
    periodo,
    tipo_periodo,
    total_ingresos:          totalIngresos,
    total_gastos:            totalGastos,
    balance:                 totalIngresos - totalGastos,
    roi_promedio:            Math.round(roiPromedio * 100) / 100,
    num_cosechas:            cosechas?.n       || 0,
    num_cultivos_activos:    cultivosActivos?.n || 0,
    num_animales:            animales?.n        || 0,
    num_gastos_registrados:  gastosCount?.n     || 0,
    num_ingresos_registrados:ingresosCount?.n   || 0,
    num_tareas_completadas:  tareasComp?.n      || 0,
  };
};

const SyncContext = createContext(null);

export const SyncProvider = ({ children }) => {
  const [syncing,      setSyncing]      = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSync,     setLastSync]     = useState(null);
  const [syncLog,      setSyncLog]      = useState([]);

  // ── Contar pendientes ─────────────────────────────────
  const refreshPending = useCallback(async () => {
    let total = 0;
    for (const tabla of SYNC_TABLES) {
      try {
        const r = await dbGet(`SELECT COUNT(*) as n FROM ${tabla} WHERE pendiente_sync=1`);
        total += r?.n || 0;
      } catch {}
    }
    setPendingCount(total);
    return total;
  }, []);

  // ── Sincronización principal ──────────────────────────
  const syncAll = useCallback(async (usuario) => {
    if (syncing) return;
    setSyncing(true);
    const log = [];
    let totalOk = 0;
    let totalErr = 0;

    try {
      // 1. Registros crudos
      for (const tabla of SYNC_TABLES) {
        try {
          const rows = await dbQuery(
            `SELECT * FROM ${tabla} WHERE pendiente_sync=1 LIMIT 100`
          );
          if (!rows?.length) continue;

          for (const row of rows) {
            try {
              const { pendiente_sync, ...data } = row;
              await supabasePost(tabla, data, 'return=minimal,resolution=ignore-duplicates');
              await dbRun(`UPDATE ${tabla} SET pendiente_sync=0 WHERE id=?`, [row.id]);
              totalOk++;
            } catch (e) {
              totalErr++;
              log.push(`❌ ${tabla}#${row.id}: ${e?.response?.status||e.message}`);
            }
          }
          log.push(`✅ ${tabla}: ${rows.length} reg.`);
        } catch (e) {
          log.push(`⚠️ ${tabla}: ${e.message}`);
        }
      }

      // 2. Métricas de período → metricas_periodo
      if (usuario?.id) {
        const uid = usuario.id;
        const inst = usuario.nombre_finca || 'AgroGranja Mobile';
        const ahora = new Date();
        const mesStr = `${ahora.getFullYear()}-${String(ahora.getMonth()+1).padStart(2,'0')}`;
        const triStr = `${ahora.getFullYear()}-T${Math.floor(ahora.getMonth()/3)+1}`;
        const añoStr = String(ahora.getFullYear());

        const periodos = [
          { periodo: mesStr,  tipo_periodo: 'mensual'    },
          { periodo: triStr,  tipo_periodo: 'trimestral' },
          { periodo: añoStr,  tipo_periodo: 'anual'      },
        ];

        for (const { periodo, tipo_periodo } of periodos) {
          try {
            const metricas = await calcularMetricas(uid, inst, periodo, tipo_periodo);
            await supabasePost('metricas_periodo', metricas, 'return=minimal');
            log.push(`📊 métricas ${tipo_periodo} ${periodo} → OK`);
          } catch (e) {
            log.push(`⚠️ métricas ${tipo_periodo}: ${e?.response?.status||e.message}`);
          }
        }
      }

      setLastSync(new Date().toISOString());
      setSyncLog(log);
      await refreshPending();
    } finally {
      setSyncing(false);
    }

    return { ok: totalOk, err: totalErr, log };
  }, [syncing, refreshPending]);

  return (
    <SyncContext.Provider value={{
      syncing, pendingCount, lastSync, syncLog,
      syncAll, refreshPending,
    }}>
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => {
  const ctx = useContext(SyncContext);
  if (!ctx) return {
    syncing: false, pendingCount: 0, lastSync: null, syncLog: [],
    syncAll: async () => {}, refreshPending: async () => {},
  };
  return ctx;
};
