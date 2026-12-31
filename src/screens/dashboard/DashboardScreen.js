// src/screens/dashboard/DashboardScreen.js
import React, { useCallback, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Balance, Cifras } from '../../components/common/Detalle';
import { FilaTarea } from '../../components/common/FilaTarea';
import { FlorRedonda } from '../../components/common/Flor';
import { BarrasMeses } from '../../components/common/Graficos';
import { ICONO_LINEA, Icono, IconoCaja, iconoEspecie } from '../../components/common/Icono';
import { nombreAnimal } from '../../datos/animales';
import { resumenInicio } from '../../datos/finca';
import { marcarTarea } from '../../datos/tareas';
import { cargarContexto } from '../../flor/contexto';
import { observar } from '../../flor/responder';
import { useDatos } from '../../hooks/useDatos';
import { cuantoFalta, diasEntre, nombreMes, todayISO } from '../../utils/fechas';
import { formatNumber, plural } from '../../utils/numeros';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';
import { abrirLinea } from '../lineas/LineasScreen';

const DIAS_SIN_COPIA = 30;
const saludo = () => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 18 ? 'Buenas tardes' : 'Buenas noches'; };

const Titulo = ({ children, enlace, onPress }) => (
  <View style={styles.tituloFila}>
    <Text style={styles.titulo}>{children}</Text>
    {enlace && <TouchableOpacity onPress={onPress} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}><Text style={styles.enlace}>{enlace}</Text></TouchableOpacity>}
  </View>
);

const Lista = ({ items, children }) => <View style={styles.lista}>{items.map((x, i) => <View key={x.clave ?? x.id ?? i} style={i > 0 && styles.borde}>{children(x)}</View>)}</View>;

const Enlace = ({ icono, texto, onPress }) => (
  <TouchableOpacity style={styles.fila} onPress={onPress} activeOpacity={0.7}>
    <IconoCaja name={icono} size={38} /><Text style={styles.filaTxt}>{texto}</Text><Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
  </TouchableOpacity>
);

export default function DashboardScreen({ navigation }) {
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();
  const [r, recargar] = useDatos(useCallback(() => resumenInicio(usuario.id), [usuario.id]));
  // Lo de Flor va aparte: si falla, el inicio sigue completo
  const [avisosFlor] = useDatos(useCallback(async () => observar(await cargarContexto(usuario.id)), [usuario.id]), []);
  const [refrescando, setRefrescando] = useState(false);

  // initial:false deja la lista debajo, así el botón atrás no saca de la sección
  const abrir = (tab, screen, params) => navigation.navigate(tab, { screen, params, initial: false });
  const marcar = async (t) => { await marcarTarea(t.id, 1); recargar(); };
  const refrescar = async () => { setRefrescando(true); await recargar(); setRefrescando(false); };
  if (!r) return <View style={styles.pantalla} />;

  // Se recuerda la copia cuando ya hay información que duela perder
  const diasDesde = diasEntre(usuario.ultima_copia || usuario.creado_en, todayISO());
  const sinCopia = !usuario.es_demo && (usuario.ultima_copia ? diasDesde > DIAS_SIN_COPIA : diasDesde >= 7);

  const tiene = (codigo) => r.lineas.some(l => l.codigo === codigo);
  const registrar = [
    ['Gasto', 'gasto', () => abrir('Finanzas', 'GastoForm')], ['Ingreso', 'bolsa', () => abrir('Finanzas', 'IngresoForm')],
    ['Cosecha', 'canasto', () => abrir('Finanzas', 'CosechaForm')], ['Tarea', 'calendario', () => abrir('Mas', 'TareaForm')],
    tiene('bovino') && ['Leche', 'leche', () => abrir('Mas', 'LineasBovino', { registrar: true })],
    tiene('avicola') && ['Huevos', 'huevo', () => abrir('Mas', 'LineasAvicola', { registrar: true })],
  ].filter(Boolean);

  const avisos = [
    r.vencidas > 0 && { icono: 'alerta', texto: plural(r.vencidas, 'tarea atrasada', 'tareas atrasadas'), ir: () => abrir('Mas', 'Tareas') },
    r.porAgotarse > 0 && { icono: 'caja', texto: plural(r.porAgotarse, 'producto por agotarse', 'productos por agotarse'), ir: () => abrir('Mas', 'Inventario') },
    ...r.partos.map(p => ({ icono: iconoEspecie(p.especie), texto: `${nombreAnimal(p)} pariría ${cuantoFalta(p.fecha)}`, ir: () => abrir('Animales', 'AnimalDetail', { id: p.id, ver: 'crias' }) })),
    sinCopia && { icono: 'copia', texto: usuario.ultima_copia ? 'Hace más de un mes no guardas una copia' : 'Guarda una copia de tu finca', ir: () => abrir('Mas', 'Copia') },
  ].filter(Boolean);

  return (
    <View style={styles.pantalla}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.saludo}>{saludo()}, {usuario.nombre.split(' ')[0]}</Text>
          <Text style={styles.finca} numberOfLines={1}>{usuario.nombre_finca || 'Mi finca'}</Text>
        </View>
        <TouchableOpacity onPress={() => abrir('Mas', 'Perfil')} accessibilityLabel="Mi finca">
          {usuario.foto_perfil ? <Image source={{ uri: usuario.foto_perfil }} style={styles.avatar} />
            : <View style={[styles.avatar, styles.avatarLetra]}><Text style={styles.avatarTxt}>{usuario.nombre.charAt(0).toUpperCase()}</Text></View>}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[Colors.secondary]} tintColor={Colors.secondary} />}>
        <Balance titulo={`${r.ingresos >= r.gastos ? 'Te va quedando' : 'Te va faltando'} en ${nombreMes(todayISO())}`} entro={r.ingresos} salio={r.gastos} onPress={() => navigation.navigate('Finanzas', { screen: 'Reportes' })} />

        <TouchableOpacity style={styles.flor} activeOpacity={0.8} onPress={() => navigation.navigate('Flor')} accessibilityLabel="Hablar con Flor">
          <FlorRedonda size={68} animo={avisosFlor[0]?.animo} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={styles.florTxt}>{avisosFlor[0]?.texto || '¿Qué pasó hoy en la finca? Cuéntame y lo anoto.'}</Text>
            <View style={styles.florCampo}><Text style={styles.florPista} numberOfLines={1}>Gasté 85 mil en abono…</Text><Ionicons name="arrow-forward" size={18} color={Colors.secondary} /></View>
          </View>
        </TouchableOpacity>

        <Titulo>Registrar</Titulo>
        <View style={styles.acciones}>
          {registrar.map(([texto, icono, ir]) => (
            <TouchableOpacity key={texto} style={styles.accion} onPress={ir} activeOpacity={0.7}><Icono name={icono} size={34} /><Text style={styles.accionTxt}>{texto}</Text></TouchableOpacity>
          ))}
        </View>

        {avisos.length > 0 && <><Titulo>Necesita tu atención</Titulo><Lista items={avisos}>{a => <Enlace icono={a.icono} texto={a.texto} onPress={a.ir} />}</Lista></>}

        <Titulo enlace="Ver agenda" onPress={() => abrir('Mas', 'Tareas')}>Tareas de hoy</Titulo>
        {r.tareas.length ? (
          <Lista items={r.tareas}>{t => <View style={{ paddingHorizontal: Spacing.md }}><FilaTarea tarea={t} onPress={() => abrir('Mas', 'TareaForm', { tarea: t })} onMarcar={() => marcar(t)} /></View>}</Lista>
        ) : <View style={styles.lista}><Text style={styles.vacio}>No tienes tareas para hoy.</Text></View>}

        {r.meses.length > 1 && <><Titulo>Últimos meses</Titulo><View style={[styles.lista, { padding: Spacing.base }]}><BarrasMeses datos={r.meses} alto={120} /></View></>}

        <Titulo enlace="Ver todo" onPress={() => abrir('Mas', 'LineasMenu')}>Mi producción</Titulo>
        <Cifras cifras={[
          [r.cultivos === 1 ? 'cultivo activo' : 'cultivos activos', formatNumber(r.cultivos), () => navigation.navigate('Cultivos')],
          [r.animales === 1 ? 'animal' : 'animales', formatNumber(r.animales), () => navigation.navigate('Animales')],
        ]} />
        {r.lineas.length > 0 && <View style={{ marginTop: Spacing.md }}><Lista items={r.lineas}>{l => <Enlace icono={ICONO_LINEA[l.codigo]} texto={l.nombre} onPress={() => abrirLinea(navigation, l.codigo)} />}</Lista></View>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 18, paddingHorizontal: Spacing.base },
  saludo: { fontSize: 14, color: Colors.secondaryLight },
  finca: { fontSize: 22, fontWeight: '800', color: Colors.white, marginTop: 2 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarLetra: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 18, fontWeight: '800', color: Colors.white },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  flor: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: Spacing.md, padding: Spacing.md, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  florTxt: { fontSize: 15, lineHeight: 21, color: Colors.textPrimary },
  florCampo: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: 14, borderRadius: 21, backgroundColor: Colors.surfaceAlt },
  florPista: { flex: 1, fontSize: 14, color: Colors.textMuted },
  tituloFila: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: Spacing.xl, marginBottom: Spacing.sm },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  enlace: { fontSize: 14, fontWeight: '600', color: Colors.secondary },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  accion: { flexGrow: 1, flexBasis: '28%', margin: 4, alignItems: 'center', gap: 6, paddingVertical: 14, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  accionTxt: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  lista: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  borde: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.md, paddingVertical: 10, minHeight: 58 },
  filaTxt: { flex: 1, fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  vacio: { fontSize: 14, color: Colors.textMuted, padding: Spacing.base },
});
