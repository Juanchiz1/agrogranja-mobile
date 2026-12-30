// src/navigation/AppNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../utils/theme';

import DashboardScreen from '../screens/dashboard/DashboardScreen';
import CultivosScreen from '../screens/cultivos/CultivosScreen';
import CultivoDetailScreen from '../screens/cultivos/CultivoDetailScreen';
import CultivoFormScreen from '../screens/cultivos/CultivoFormScreen';
import AnimalesScreen from '../screens/animales/AnimalesScreen';
import AnimalDetailScreen from '../screens/animales/AnimalDetailScreen';
import AnimalFormScreen from '../screens/animales/AnimalFormScreen';
import GastosScreen from '../screens/gastos/GastosScreen';
import GastoFormScreen from '../screens/gastos/GastoFormScreen';
import IngresosScreen from '../screens/ingresos/IngresosScreen';
import IngresoFormScreen from '../screens/ingresos/IngresoFormScreen';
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
import ReportesScreen from '../screens/reportes/ReportesScreen';
import PerfilScreen from '../screens/perfil/PerfilScreen';
import MasScreen from '../screens/MasScreen';
import EncuestaScreen from '../screens/encuesta/EncuestaScreen';
import LineasScreen from '../screens/lineas/LineasScreen';
import BovinoScreen from '../screens/lineas/BovinoScreen';
import AvicolaScreen from '../screens/lineas/AvicolaScreen';
import PorcicolaScreen from '../screens/lineas/PorcicolaScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const H = (title) => ({
  title,
  headerStyle: { backgroundColor: Colors.primary },
  headerTintColor: Colors.white,
  headerTitleStyle: { fontWeight: '700', fontSize: 16 },
});

// Secciones de Finanzas: cambian entre sí sin animación y con pestañas propias
const HF = (title) => ({ ...H(title), animation: 'none', headerBackVisible: false, headerLeft: () => null });

// ── Inicio ────────────────────────────────────────────────
const InicioStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="DashboardHome" component={DashboardScreen}
      options={{ headerShown: false }} />
  </Stack.Navigator>
);

// ── Cultivos (tab dedicado) ───────────────────────────────
const CultivosStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="CultivosList" component={CultivosScreen}
      options={H('Cultivos')} />
    <Stack.Screen name="CultivoDetail" component={CultivoDetailScreen}
      options={H('Detalle del cultivo')} />
    <Stack.Screen name="CultivoForm" component={CultivoFormScreen}
      options={({ route }) => H(route.params?.id ? 'Editar cultivo' : 'Nuevo cultivo')} />
  </Stack.Navigator>
);

// ── Animales ──────────────────────────────────────────────
const AnimalesStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="AnimalesList" component={AnimalesScreen}
      options={H('Animales')} />
    <Stack.Screen name="AnimalDetail" component={AnimalDetailScreen}
      options={H('Detalle del animal')} />
    <Stack.Screen name="AnimalForm" component={AnimalFormScreen}
      options={({ route }) => H(route.params?.id ? 'Editar animal' : 'Nuevo animal')} />
  </Stack.Navigator>
);

// ── Finanzas ──────────────────────────────────────────────
const FinanzasStack = () => (
  <Stack.Navigator>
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
  <Stack.Navigator>
    <Stack.Screen name="MasMenu" component={MasScreen} options={H('Más')} />
    {/* Inventario */}
    <Stack.Screen name="Inventario" component={InventarioScreen} options={H('Inventario')} />
    <Stack.Screen name="InventarioDetail" component={InventarioDetailScreen} options={H('Detalle del producto')} />
    <Stack.Screen name="InventarioForm" component={InventarioFormScreen}
      options={({ route }) => H(route.params?.id ? 'Editar producto' : 'Nuevo producto')} />
    {/* Tareas */}
    <Stack.Screen name="Tareas" component={TareasScreen} options={H('Tareas')} />
    <Stack.Screen name="TareaForm" component={TareaFormScreen}
      options={({ route }) => H(route.params?.tarea ? 'Editar tarea' : 'Nueva tarea')} />
    {/* Personas */}
    <Stack.Screen name="Personas" component={PersonasScreen} options={H('Personas')} />
    <Stack.Screen name="PersonaDetail" component={PersonaDetailScreen} options={H('Detalle de la persona')} />
    <Stack.Screen name="PersonaForm" component={PersonaFormScreen}
      options={({ route }) => H(route.params?.id ? 'Editar persona' : 'Nueva persona')} />
    {/* Duplicados para acceso desde Más */}
    <Stack.Screen name="CosechasMas" component={CosechasScreen} options={H('Cosechas')} />
    <Stack.Screen name="CosechaFormMas" component={CosechaFormScreen}
      options={({ route }) => H(route.params?.cosecha ? 'Editar cosecha' : 'Nueva cosecha')} />
    <Stack.Screen name="IngresosMas" component={IngresosScreen} options={H('Ingresos')} />
    <Stack.Screen name="IngresoFormMas" component={IngresoFormScreen}
      options={({ route }) => H(route.params?.ingreso ? 'Editar ingreso' : 'Nuevo ingreso')} />
    <Stack.Screen name="ReportesMas" component={ReportesScreen} options={H('Reportes')} />
    {/* Líneas productivas */}
    <Stack.Screen name="LineasMenu" component={LineasScreen} options={H('Mis líneas productivas')} />
    <Stack.Screen name="LineasBovino" component={BovinoScreen} options={H('Módulo Bovino')} />
    <Stack.Screen name="LineasAvicola" component={AvicolaScreen} options={H('Módulo Avícola')} />
    <Stack.Screen name="LineasPorcino" component={PorcicolaScreen} options={H('Módulo Porcícola')} />
    {/* Perfil y encuesta */}
    <Stack.Screen name="Perfil" component={PerfilScreen} options={H('Mi perfil')} />
    <Stack.Screen name="Encuesta" component={EncuestaScreen} options={H('Encuesta de impacto')} />
  </Stack.Navigator>
);

// ── Tabs principales ──────────────────────────────────────
export const AppNavigator = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarStyle: {
        backgroundColor: Colors.white,
        borderTopColor: Colors.borderLight,
        height: 58,
        paddingBottom: 8,
        paddingTop: 4,
      },
      tabBarActiveTintColor: Colors.secondary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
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
