// src/navigation/AppNavigator.js
import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { ConTeclado } from '../components/common/ConTeclado';
import { BotonFlor } from '../components/common/Flor';
import { programarRecordatorios } from '../utils/recordatorios';
import { Colors } from '../utils/theme';

import DashboardScreen from '../screens/dashboard/DashboardScreen';
import CultivosScreen from '../screens/cultivos/CultivosScreen';
import CultivoDetailScreen from '../screens/cultivos/CultivoDetailScreen';
import CultivoFormScreen from '../screens/cultivos/CultivoFormScreen';
import AnimalesScreen from '../screens/animales/AnimalesScreen';
import AnimalDetailScreen from '../screens/animales/AnimalDetailScreen';
import AnimalFormScreen from '../screens/animales/AnimalFormScreen';
import { GastosScreen, IngresosScreen } from '../screens/finanzas/MovimientosScreen';
import GastoFormScreen from '../screens/finanzas/GastoFormScreen';
import IngresoFormScreen from '../screens/finanzas/IngresoFormScreen';
import CosechasScreen from '../screens/cosechas/CosechasScreen';
import CosechaFormScreen from '../screens/cosechas/CosechaFormScreen';
import InventarioScreen from '../screens/inventario/InventarioScreen';
import InventarioDetailScreen from '../screens/inventario/InventarioDetailScreen';
import InventarioFormScreen from '../screens/inventario/InventarioFormScreen';
import TareasScreen from '../screens/tareas/TareasScreen';
import TareaFormScreen from '../screens/tareas/TareaFormScreen';
import PersonasScreen from '../screens/personas/PersonasScreen';
import PersonaDetailScreen from '../screens/personas/PersonaDetailScreen';
import PersonaFormScreen from '../screens/personas/PersonaFormScreen';
import ReportesScreen from '../screens/finanzas/ReportesScreen';
import PerfilScreen from '../screens/perfil/PerfilScreen';
import MasScreen from '../screens/MasScreen';
import CopiaScreen from '../screens/ajustes/CopiaScreen';
import PrivacidadScreen from '../screens/ajustes/PrivacidadScreen';
import RecordatoriosScreen from '../screens/ajustes/RecordatoriosScreen';
import FlorScreen from '../screens/flor/FlorScreen';
import DeudasScreen from '../screens/deudas/DeudasScreen';
import DeudaFormScreen from '../screens/deudas/DeudaFormScreen';
import DeudaDetailScreen from '../screens/deudas/DeudaDetailScreen';
import CompaniasScreen from '../screens/companias/CompaniasScreen';
import CompaniaDetailScreen from '../screens/companias/CompaniaDetailScreen';
import CompaniaFormScreen from '../screens/companias/CompaniaFormScreen';
import LluviaLunaScreen from '../screens/clima/LluviaLunaScreen';
import LineasScreen from '../screens/lineas/LineasScreen';
import BovinoScreen from '../screens/lineas/BovinoScreen';
import AvicolaScreen from '../screens/lineas/AvicolaScreen';
import PorcicolaScreen from '../screens/lineas/PorcicolaScreen';

const Raiz = createNativeStackNavigator();
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const H = (title) => ({
  title,
  headerStyle: { backgroundColor: Colors.primary },
  headerTintColor: Colors.white,
  headerTitleStyle: { fontWeight: '700', fontSize: 16 },
  headerRight: () => <BotonFlor />,
});

// Secciones de Finanzas: cambian entre sí sin animación y con pestañas propias
const HF = (title) => ({ ...H(title), animation: 'none', headerBackVisible: false, headerLeft: () => null });

// ── Inicio ────────────────────────────────────────────────
const InicioStack = () => (
  <Stack.Navigator screenLayout={ConTeclado}>
    <Stack.Screen name="DashboardHome" component={DashboardScreen}
      options={{ headerShown: false }} />
  </Stack.Navigator>
);

// ── Cultivos (tab dedicado) ───────────────────────────────
const CultivosStack = () => (
  <Stack.Navigator screenLayout={ConTeclado}>
    <Stack.Screen name="CultivosList" component={CultivosScreen}
      options={H('Cultivos')} />
    <Stack.Screen name="CultivoDetail" component={CultivoDetailScreen}
      options={H('Cultivo')} />
    <Stack.Screen name="CultivoForm" component={CultivoFormScreen}
      options={({ route }) => H(route.params?.id ? 'Editar cultivo' : 'Nuevo cultivo')} />
  </Stack.Navigator>
);

// ── Animales ──────────────────────────────────────────────
const AnimalesStack = () => (
  <Stack.Navigator screenLayout={ConTeclado}>
    <Stack.Screen name="AnimalesList" component={AnimalesScreen}
      options={H('Animales')} />
    <Stack.Screen name="AnimalDetail" component={AnimalDetailScreen}
      options={H('Animal')} />
    <Stack.Screen name="AnimalForm" component={AnimalFormScreen}
      options={({ route }) => H(route.params?.id ? 'Editar animal' : 'Nuevo animal')} />
  </Stack.Navigator>
);

// ── Finanzas ──────────────────────────────────────────────
const FinanzasStack = () => (
  <Stack.Navigator screenLayout={ConTeclado}>
    <Stack.Screen name="Gastos" component={GastosScreen} options={HF('Gastos')} />
    <Stack.Screen name="GastoForm" component={GastoFormScreen}
      options={({ route }) => H(route.params?.gasto ? 'Editar gasto' : 'Nuevo gasto')} />
    <Stack.Screen name="Ingresos" component={IngresosScreen} options={HF('Ingresos')} />
    <Stack.Screen name="IngresoForm" component={IngresoFormScreen}
      options={({ route }) => H(route.params?.ingreso ? 'Editar ingreso' : 'Nuevo ingreso')} />
    <Stack.Screen name="Cosechas" component={CosechasScreen} options={HF('Cosechas')} />
    <Stack.Screen name="CosechaForm" component={CosechaFormScreen}
      options={({ route }) => H(route.params?.cosecha ? 'Editar cosecha' : 'Nueva cosecha')} />
    <Stack.Screen name="Reportes" component={ReportesScreen} options={HF('Reportes')} />
  </Stack.Navigator>
);

// ── Más (módulos secundarios) ─────────────────────────────
const MasStack = () => (
  <Stack.Navigator screenLayout={ConTeclado}>
    <Stack.Screen name="MasMenu" component={MasScreen} options={H('Más')} />
    {/* Inventario */}
    <Stack.Screen name="Inventario" component={InventarioScreen} options={H('Inventario')} />
    <Stack.Screen name="InventarioDetail" component={InventarioDetailScreen} options={H('Producto')} />
    <Stack.Screen name="InventarioForm" component={InventarioFormScreen}
      options={({ route }) => H(route.params?.id ? 'Editar producto' : 'Nuevo producto')} />
    {/* Tareas */}
    <Stack.Screen name="Tareas" component={TareasScreen} options={H('Tareas')} />
    <Stack.Screen name="TareaForm" component={TareaFormScreen}
      options={({ route }) => H(route.params?.tarea ? 'Editar tarea' : 'Nueva tarea')} />
    {/* Personas */}
    <Stack.Screen name="Personas" component={PersonasScreen} options={H('Personas')} />
    <Stack.Screen name="PersonaDetail" component={PersonaDetailScreen} options={H('Persona')} />
    <Stack.Screen name="PersonaForm" component={PersonaFormScreen}
      options={({ route }) => H(route.params?.id ? 'Editar persona' : 'Nueva persona')} />
    {/* Fiados */}
    <Stack.Screen name="Deudas" component={DeudasScreen} options={H('Fiados y deudas')} />
    <Stack.Screen name="DeudaDetail" component={DeudaDetailScreen} options={H('Fiado')} />
    <Stack.Screen name="DeudaForm" component={DeudaFormScreen}
      options={({ route }) => H(route.params?.deuda ? 'Editar fiado' : 'Anotar fiado')} />
    {/* Ganado en compañía */}
    <Stack.Screen name="Companias" component={CompaniasScreen} options={H('Ganado en compañía')} />
    <Stack.Screen name="CompaniaDetail" component={CompaniaDetailScreen} options={H('Compañía')} />
    <Stack.Screen name="CompaniaForm" component={CompaniaFormScreen}
      options={({ route }) => H(route.params?.compania ? 'Editar compañía' : 'Nueva compañía')} />
    <Stack.Screen name="LluviaLuna" component={LluviaLunaScreen} options={H('Lluvia y luna')} />
    {/* Líneas productivas */}
    <Stack.Screen name="LineasMenu" component={LineasScreen} options={H('Producción')} />
    <Stack.Screen name="LineasBovino" component={BovinoScreen} options={H('Ganado y leche')} />
    <Stack.Screen name="LineasAvicola" component={AvicolaScreen} options={H('Gallinas y huevos')} />
    <Stack.Screen name="LineasPorcino" component={PorcicolaScreen} options={H('Cerdos y camadas')} />
    {/* Ajustes */}
    <Stack.Screen name="Perfil" component={PerfilScreen} options={H('Mi finca')} />
    <Stack.Screen name="Copia" component={CopiaScreen} options={H('Copia y seguridad')} />
    <Stack.Screen name="Recordatorios" component={RecordatoriosScreen} options={H('Recordatorios')} />
    <Stack.Screen name="Privacidad" component={PrivacidadScreen} options={H('Privacidad')} />
  </Stack.Navigator>
);

// ── Tabs principales ──────────────────────────────────────
const Pestanas = () => {
  const { bottom } = useSafeAreaInsets();
  return (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarStyle: {
        backgroundColor: Colors.white,
        borderTopColor: Colors.borderLight,
        height: 68 + bottom,
        paddingTop: 5,
        paddingBottom: bottom + 6,
      },
      tabBarHideOnKeyboard: true,
      tabBarActiveTintColor: Colors.secondary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
    }}
  >
    <Tab.Screen name="Inicio" component={InicioStack}
      options={{ tabBarIcon: ({ focused, color }) =>
        <Ionicons name={focused ? 'home' : 'home-outline'} size={24} color={color} /> }} />

    <Tab.Screen name="Cultivos" component={CultivosStack}
      options={{ tabBarIcon: ({ focused, color }) =>
        <Ionicons name={focused ? 'leaf' : 'leaf-outline'} size={24} color={color} /> }} />

    <Tab.Screen name="Animales" component={AnimalesStack}
      options={{ tabBarIcon: ({ focused, color }) =>
        <Ionicons name={focused ? 'paw' : 'paw-outline'} size={24} color={color} /> }} />

    <Tab.Screen name="Finanzas" component={FinanzasStack}
      options={{ tabBarIcon: ({ focused, color }) =>
        <Ionicons name={focused ? 'wallet' : 'wallet-outline'} size={24} color={color} /> }} />

    <Tab.Screen name="Mas" component={MasStack}
      options={{ tabBarLabel: 'Más', tabBarIcon: ({ focused, color }) =>
        <Ionicons name={focused ? 'menu' : 'menu-outline'} size={24} color={color} /> }} />
  </Tab.Navigator>
  );
};

// Flor va por encima de las pestañas: se abre desde cualquier pantalla y al volver todo sigue igual
export const AppNavigator = () => {
  const { usuario } = useAuth();
  useEffect(() => {
    programarRecordatorios(usuario.id);
    const oyente = AppState.addEventListener('change', estado => { if (estado === 'background') programarRecordatorios(usuario.id); });
    return () => oyente.remove();
  }, [usuario.id]);

  return (
    <Raiz.Navigator screenLayout={({ children, route }) => (route.name === 'Flor' ? <ConTeclado>{children}</ConTeclado> : children)}>
      <Raiz.Screen name="Tabs" component={Pestanas} options={{ headerShown: false }} />
      <Raiz.Screen name="Flor" component={FlorScreen} options={{ ...H('Flor del Campo'), headerRight: undefined }} />
    </Raiz.Navigator>
  );
};
