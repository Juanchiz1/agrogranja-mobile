// src/screens/dashboard/DashboardScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { dbQuery, dbGet, dbRun } from '../../database/db';
import { Icono, IconoCaja, ICONO_LINEA, ICONO_EVENTO, iconoEspecie } from '../../components/common/Icono';
import { FlorRedonda } from '../../components/common/Flor';
import { BarrasMeses } from '../../components/common/Graficos';
import { cargarContexto } from '../../flor/contexto';
import { observar } from '../../flor/responder';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { diasEntre, formatCurrency, nombreMes, nowISO, plural, primerDiaDelMes, sumarDias, todayISO } from '../../utils/helpers';

const DIAS_AVISO_PARTO = 30;
const DIAS_SIN_COPIA = 30;
const MESES_GRAFICA = 4;

const enCuanto = (fecha) => {
  const n = diasEntre(todayISO(), fecha);
  return n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`;
};

const VACIO = { cultivos: 0, animales: 0, vencidas: 0, stockBajo: 0, gastosMes: 0, ingresosMes: 0 };

export default function DashboardScreen({ navigation }) {
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState(VACIO);
  const [tareasHoy, setTareasHoy] = useState([]);
  const [partos, setPartos] = useState([]);
  const [lineas, setLineas] = useState([]);
  const [meses, setMeses] = useState([]);
  const [observacion, setObservacion] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!usuario) return;
    const uid = usuario.id;
    const hoy = todayISO();
    const mes = `${hoy.slice(0, 7)}%`;
    const limite = sumarDias(hoy, DIAS_AVISO_PARTO);

    const inicioGrafica = primerDiaDelMes(hoy, -(MESES_GRAFICA - 1));

    const [c, a, v, sb, gm, im, tt, pp, ul, pm] = await Promise.all([
      dbGet("SELECT COUNT(*) as n FROM cultivos WHERE usuario_id=? AND estado='activo'", [uid]),
      dbGet("SELECT SUM(cantidad) as n FROM animales WHERE usuario_id=? AND estado='activo'", [uid]),
      dbGet('SELECT COUNT(*) as n FROM tareas WHERE usuario_id=? AND completada=0 AND fecha<?', [uid, hoy]),
      dbGet('SELECT COUNT(*) as n FROM inventario WHERE usuario_id=? AND cantidad_actual<=stock_minimo AND stock_minimo>0', [uid]),
      dbGet('SELECT SUM(valor) as t FROM gastos WHERE usuario_id=? AND fecha LIKE ?', [uid, mes]),
      dbGet('SELECT SUM(valor_total) as t FROM ingresos WHERE usuario_id=? AND fecha LIKE ?', [uid, mes]),
      dbQuery(`SELECT * FROM tareas WHERE usuario_id=? AND fecha=? AND completada=0
               ORDER BY CASE prioridad WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, hora LIMIT 4`, [uid, hoy]),
      dbQuery(`SELECT an.id, an.especie, an.nombre_lote, p.fecha FROM (
                 SELECT animal_id, fecha_probable_parto AS fecha FROM animal_reproduccion
                   WHERE usuario_id=? AND fecha_parto_real IS NULL AND COALESCE(resultado_diagnostico,'')<>'negativo'
                 UNION ALL
                 SELECT cerda_id, fecha_probable_parto FROM porcicola_camadas
                   WHERE usuario_id=? AND fecha_parto_real IS NULL
               ) p JOIN animales an ON an.id=p.animal_id
               WHERE an.estado='activo' AND p.fecha BETWEEN ? AND ? ORDER BY p.fecha LIMIT 3`, [uid, uid, hoy, limite]),
      dbQuery(`SELECT ul.linea_codigo, lp.nombre FROM usuario_lineas ul
               JOIN lineas_productivas lp ON lp.codigo=ul.linea_codigo
               WHERE ul.usuario_id=? AND ul.activa=1 ORDER BY lp.orden`, [uid]),
      dbQuery(`SELECT mes, SUM(i) AS ingresos, SUM(g) AS gastos FROM (
                 SELECT substr(fecha,1,7) AS mes, valor_total AS i, 0 AS g FROM ingresos WHERE usuario_id=? AND fecha>=?
                 UNION ALL SELECT substr(fecha,1,7), 0, valor FROM gastos WHERE usuario_id=? AND fecha>=?
               ) GROUP BY mes`, [uid, inicioGrafica, uid, inicioGrafica]),
    ]);

    setStats({
      cultivos: c?.n || 0, animales: a?.n || 0, vencidas: v?.n || 0, stockBajo: sb?.n || 0,
      gastosMes: gm?.t || 0, ingresosMes: im?.t || 0,
    });
    setTareasHoy(tt || []);
    setPartos(pp || []);
    setLineas(ul || []);
    setMeses(pm.length < 2 ? [] : Array.from({ length: MESES_GRAFICA }, (_, i) => {
      const m = primerDiaDelMes(inicioGrafica, i);
      const fila = pm.find(x => x.mes === m.slice(0, 7));
      return { etiqueta: nombreMes(m).slice(0, 3), etiquetaLarga: `Te quedó en ${nombreMes(m)}`, ingresos: fila?.ingresos || 0, gastos: fila?.gastos || 0 };
    }));
    // Lo de Flor va aparte: si falla, el inicio sigue completo
    cargarContexto(uid).then(observar).then(o => setObservacion(o[0] || null)).catch(e => console.warn('[flor]', e.message));
  }, [usuario]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // initial:false deja la lista debajo, así el botón atrás no saca de la sección
  const abrir = (tab, screen, params) => navigation.navigate(tab, { screen, params, initial: false });

  const abrirLinea = (codigo) => {
    const rutas = { bovino: 'LineasBovino', avicola: 'LineasAvicola', porcino: 'LineasPorcino' };
    if (rutas[codigo]) abrir('Mas', rutas[codigo]);
    else navigation.navigate(codigo === 'cultivos' ? 'Cultivos' : 'Animales');
  };

  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 18 ? 'Buenas tardes' : 'Buenas noches';
  const utilidad = stats.ingresosMes - stats.gastosMes;

  // Se recuerda la copia cuando ya hay información que duela perder
  const diasDesde = diasEntre(usuario.ultima_copia || usuario.creado_en, todayISO());
  const sinCopia = !usuario.es_demo && (usuario.ultima_copia ? diasDesde > DIAS_SIN_COPIA : diasDesde >= 7);

  const completar = async (tarea) => {
    setTareasHoy(p => p.filter(t => t.id !== tarea.id));
    await dbRun('UPDATE tareas SET completada=1, fecha_completada=?, actualizado_en=? WHERE id=?', [nowISO(), nowISO(), tarea.id]);
    load();
  };

  const tiene = (linea) => lineas.some(l => l.linea_codigo === linea);
  const REGISTRAR = [
    { label: 'Gasto',   icono: 'gasto', ir: () => abrir('Finanzas', 'GastoForm') },
    { label: 'Ingreso', icono: 'bolsa',  ir: () => abrir('Finanzas', 'IngresoForm') },
    { label: 'Cosecha', icono: 'canasto',   ir: () => abrir('Finanzas', 'CosechaForm') },
    { label: 'Tarea',   icono: 'calendario', ir: () => abrir('Mas', 'TareaForm') },
    tiene('bovino') && { label: 'Leche', icono: 'leche', ir: () => abrir('Mas', 'LineasBovino', { registrar: true }) },
    tiene('avicola') && { label: 'Huevos', icono: 'huevo', ir: () => abrir('Mas', 'LineasAvicola', { registrar: true }) },
  ].filter(Boolean);

  const AVISOS = [
    stats.vencidas > 0 && {
      icono: 'alerta', color: Colors.danger,
      texto: plural(stats.vencidas, 'tarea vencida', 'tareas vencidas'), ir: () => abrir('Mas', 'Tareas'),
    },
    stats.stockBajo > 0 && {
      icono: 'caja', color: Colors.warning,
      texto: plural(stats.stockBajo, 'producto por agotarse', 'productos por agotarse'), ir: () => abrir('Mas', 'Inventario'),
    },
    ...partos.map(p => ({
      icono: iconoEspecie(p.especie), color: Colors.info,
      texto: `${p.nombre_lote || p.especie} tendría cría ${enCuanto(p.fecha)}`,
      ir: () => abrir('Animales', 'AnimalDetail', { id: p.id }),
    })),
    sinCopia && {
      icono: 'copia', color: Colors.textSecondary,
      texto: usuario.ultima_copia ? 'Hace más de un mes no guardas una copia' : 'Guarda una copia de tu finca', ir: () => abrir('Mas', 'Copia'),
    },
  ].filter(Boolean);

  return (
    <View style={s.container}>
            <View style={[s.header, { paddingTop: Math.max(insets.top, 24) + 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.saludo}>{saludo}, {usuario?.nombre?.split(' ')[0] || 'productor'}</Text>
          <Text style={s.finca} numberOfLines={1}>{usuario?.nombre_finca || 'Mi finca'}</Text>
        </View>
        <TouchableOpacity onPress={() => abrir('Mas', 'Perfil')} accessibilityLabel="Mi perfil">
          {usuario?.foto_perfil
            ? <Image source={{ uri: usuario.foto_perfil }} style={s.avatar} />
            : <View style={[s.avatar, s.avatarLetra]}>
                <Text style={s.avatarTxt}>{(usuario?.nombre || 'U').charAt(0).toUpperCase()}</Text>
              </View>}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.secondary]} tintColor={Colors.secondary} />}>

        {/* Balance del mes */}
        <TouchableOpacity style={s.balance} activeOpacity={0.9} onPress={() => navigation.navigate('Finanzas', { screen: 'Reportes' })}>
          <Text style={s.balanceLbl}>{utilidad >= 0 ? 'Te va quedando' : 'Te va faltando'} en {nombreMes(todayISO())}</Text>
          <Text style={[s.balanceVal, utilidad < 0 && { color: Colors.negativoOscuro }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(Math.abs(utilidad))}
          </Text>
          <View style={s.balanceFila}>
            <View style={{ flex: 1 }}>
              <Text style={s.balanceSub}>Entró</Text>
              <Text style={[s.balanceMonto, { color: Colors.positivoOscuro }]}>{formatCurrency(stats.ingresosMes)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.balanceSub}>Salió</Text>
              <Text style={[s.balanceMonto, { color: Colors.negativoOscuro }]}>{formatCurrency(stats.gastosMes)}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Flor */}
        <TouchableOpacity style={s.flor} activeOpacity={0.8} onPress={() => navigation.navigate('Flor')} accessibilityLabel="Hablar con Flor">
          <FlorRedonda size={62} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={s.florTxt}>{observacion?.texto || '¿Qué pasó hoy en la finca? Cuéntame y lo anoto.'}</Text>
            <View style={s.florCampo}><Text style={s.florPista} numberOfLines={1}>Gasté 85 mil en abono…</Text><Ionicons name="arrow-forward" size={18} color={Colors.secondary} /></View>
          </View>
        </TouchableOpacity>

        {/* Registro rápido */}
        <Text style={s.titulo}>Registrar</Text>
        <View style={s.acciones}>
          {REGISTRAR.map(a => (
            <TouchableOpacity key={a.label} style={s.accion} onPress={a.ir} activeOpacity={0.7}>
              <Icono name={a.icono} size={34} />
              <Text style={s.accionTxt}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Avisos */}
        {AVISOS.length > 0 && (
          <>
            <Text style={s.titulo}>Necesita tu atención</Text>
            <View style={s.lista}>
              {AVISOS.map((a, i) => (
                <TouchableOpacity key={i} style={[s.fila, i > 0 && s.filaBorde]} onPress={a.ir} activeOpacity={0.7}>
                  <IconoCaja name={a.icono} color={a.color} size={38} />
                  <Text style={s.filaTxt}>{a.texto}</Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Tareas de hoy */}
        <View style={s.tituloFila}>
          <Text style={s.titulo}>Tareas de hoy</Text>
          <TouchableOpacity onPress={() => abrir('Mas', 'Tareas')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={s.enlace}>Ver agenda</Text>
          </TouchableOpacity>
        </View>
        <View style={s.lista}>
          {tareasHoy.length === 0 && <Text style={s.vacio}>No tienes tareas para hoy.</Text>}
          {tareasHoy.map((t, i) => (
            <TouchableOpacity key={t.id} style={[s.fila, i > 0 && s.filaBorde]} activeOpacity={0.7}
              onPress={() => abrir('Mas', 'TareaForm', { tarea: t })}>
              <IconoCaja name={ICONO_EVENTO[t.tipo] || ICONO_EVENTO.otro} size={38} />
              <View style={{ flex: 1 }}>
                <Text style={s.filaTxt} numberOfLines={1}>{t.titulo}</Text>
                {t.responsable ? <Text style={s.filaSub}>{t.responsable}</Text> : null}
              </View>
              {t.hora ? <Text style={s.filaSub}>{t.hora.slice(0, 5)}</Text> : null}
              <TouchableOpacity style={s.listo} onPress={() => completar(t)} accessibilityLabel={`Marcar ${t.titulo} como hecha`}>
                <Ionicons name="checkmark" size={20} color={Colors.secondary} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>

        {/* Últimos meses */}
        {meses.length > 0 && (
          <>
            <Text style={s.titulo}>Últimos meses</Text>
            <View style={s.tarjeta}><BarrasMeses datos={meses} alto={120} /></View>
          </>
        )}

        {/* Producción */}
        <View style={s.tituloFila}>
          <Text style={s.titulo}>Mi producción</Text>
          <TouchableOpacity onPress={() => abrir('Mas', 'LineasMenu')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={s.enlace}>Ver líneas</Text>
          </TouchableOpacity>
        </View>
        <View style={s.resumen}>
          <TouchableOpacity style={s.resumenItem} onPress={() => navigation.navigate('Cultivos')} activeOpacity={0.7}>
            <Text style={s.resumenNum}>{stats.cultivos}</Text>
            <Text style={s.resumenTxt}>{stats.cultivos === 1 ? 'cultivo activo' : 'cultivos activos'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.resumenItem} onPress={() => navigation.navigate('Animales')} activeOpacity={0.7}>
            <Text style={s.resumenNum}>{stats.animales}</Text>
            <Text style={s.resumenTxt}>{stats.animales === 1 ? 'animal' : 'animales'}</Text>
          </TouchableOpacity>
        </View>
        {lineas.length > 0 && (
          <View style={[s.lista, { marginTop: Spacing.md }]}>
            {lineas.map((l, i) => (
              <TouchableOpacity key={l.linea_codigo} style={[s.fila, i > 0 && s.filaBorde]}
                onPress={() => abrirLinea(l.linea_codigo)} activeOpacity={0.7}>
                <IconoCaja name={ICONO_LINEA[l.linea_codigo]} size={38} />
                <Text style={s.filaTxt}>{l.nombre}</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 18, paddingHorizontal: Spacing.base },
  saludo: { fontSize: 14, color: Colors.secondaryLight },
  finca: { fontSize: 22, fontWeight: '800', color: Colors.white, marginTop: 2 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarLetra: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 18, fontWeight: '800', color: Colors.white },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  balance: { backgroundColor: Colors.primary, borderRadius: BorderRadius.lg, padding: Spacing.lg },
  balanceLbl: { fontSize: 14, color: Colors.secondaryLight },
  balanceVal: { fontSize: 34, fontWeight: '800', color: Colors.white, marginTop: 2, marginBottom: Spacing.md },
  balanceFila: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.16)', paddingTop: Spacing.md },
  balanceSub: { fontSize: 13, color: Colors.secondaryLight },
  balanceMonto: { fontSize: 17, fontWeight: '700', marginTop: 2 },
  flor: { flexDirection: 'row', gap: 12, marginTop: Spacing.md, padding: Spacing.md, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  florTxt: { fontSize: 15, lineHeight: 21, color: Colors.textPrimary },
  florCampo: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: 14, borderRadius: 21, backgroundColor: Colors.surfaceAlt },
  florPista: { flex: 1, fontSize: 14, color: Colors.textMuted },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.xl, marginBottom: Spacing.sm },
  tituloFila: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  enlace: { fontSize: 14, fontWeight: '600', color: Colors.secondary },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  accion: { flexGrow: 1, flexBasis: '28%', margin: 4, alignItems: 'center', gap: 6, paddingVertical: 14, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  accionTxt: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  lista: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.md, paddingVertical: 10, minHeight: 58 },
  filaBorde: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  filaTxt: { flex: 1, fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  filaSub: { fontSize: 13, color: Colors.textMuted },
  listo: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
  tarjeta: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.base, ...Shadows.small },
  vacio: { fontSize: 14, color: Colors.textMuted, padding: Spacing.base },
  resumen: { flexDirection: 'row', gap: Spacing.md },
  resumenItem: { flex: 1, padding: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  resumenNum: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary },
  resumenTxt: { fontSize: 13, color: Colors.textMuted },
});
