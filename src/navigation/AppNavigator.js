// src/navigation/AppNavigator.js
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../utils/theme';
import { useSync } from '../context/SyncContext';

// Screens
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

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// ─── Header estilo AgroGranja ──────────────────────────────
const screenOptions = (title) => ({
  headerStyle: { backgroundColor: Colors.primary, elevation: 0, shadowOpacity: 0 },
  headerTintColor: Colors.white,
  headerTitleStyle: { fontWeight: '700', fontSize: 17 },
  headerTitle: title,
  headerBackTitleVisible: false,
});

// ─── Stacks individuales ──────────────────────────────────
const DashboardStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="DashboardHome" component={DashboardScreen} />
  </Stack.Navigator>
);

const CultivosStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="CultivosList" component={CultivosScreen}
      options={screenOptions('🌱 Cultivos')} />
    <Stack.Screen name="CultivoDetail" component={CultivoDetailScreen}
      options={screenOptions('Detalle')} />
    <Stack.Screen name="CultivoForm" component={CultivoFormScreen}
      options={({ route }) => screenOptions(route.params?.cultivo ? 'Editar Cultivo' : 'Nuevo Cultivo')} />
  </Stack.Navigator>
);

const AnimalesStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="AnimalesList" component={AnimalesScreen}
      options={screenOptions('🐾 Animales')} />
    <Stack.Screen name="AnimalDetail" component={AnimalDetailScreen}
      options={screenOptions('Detalle')} />
    <Stack.Screen name="AnimalForm" component={AnimalFormScreen}
      options={({ route }) => screenOptions(route.params?.animal ? 'Editar Animal' : 'Nuevo Animal')} />
  </Stack.Navigator>
);

const FinanzasStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="Gastos" component={GastosScreen}
      options={screenOptions('💸 Gastos')} />
    <Stack.Screen name="GastoForm" component={GastoFormScreen}
      options={({ route }) => screenOptions(route.params?.gasto ? 'Editar Gasto' : 'Nuevo Gasto')} />
    <Stack.Screen name="Ingresos" component={IngresosScreen}
      options={screenOptions('💰 Ingresos')} />
    <Stack.Screen name="IngresoForm" component={IngresoFormScreen}
      options={({ route }) => screenOptions(route.params?.ingreso ? 'Editar Ingreso' : 'Nuevo Ingreso')} />
    <Stack.Screen name="Cosechas" component={CosechasScreen}
      options={screenOptions('🌾 Cosechas')} />
    <Stack.Screen name="CosechaForm" component={CosechaFormScreen}
      options={({ route }) => screenOptions(route.params?.cosecha ? 'Editar Cosecha' : 'Nueva Cosecha')} />
    <Stack.Screen name="Reportes" component={ReportesScreen}
      options={screenOptions('📊 Reportes')} />
  </Stack.Navigator>
);

const MasStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="MasMenu" component={MasScreen}
      options={screenOptions('Más')} />
    <Stack.Screen name="Inventario" component={InventarioScreen}
      options={screenOptions('📦 Inventario')} />
    <Stack.Screen name="InventarioDetail" component={InventarioDetailScreen}
      options={screenOptions('Detalle')} />
    <Stack.Screen name="InventarioForm" component={InventarioFormScreen}
      options={({ route }) => screenOptions(route.params?.item ? 'Editar Producto' : 'Nuevo Producto')} />
    <Stack.Screen name="Tareas" component={TareasScreen}
      options={screenOptions('📋 Tareas')} />
    <Stack.Screen name="TareaForm" component={TareaFormScreen}
      options={({ route }) => screenOptions(route.params?.tarea ? 'Editar Tarea' : 'Nueva Tarea')} />
    <Stack.Screen name="Personas" component={PersonasScreen}
      options={screenOptions('👥 Personas')} />
    <Stack.Screen name="PersonaDetail" component={PersonaDetailScreen}
      options={screenOptions('Perfil')} />
    <Stack.Screen name="PersonaForm" component={PersonaFormScreen}
      options={({ route }) => screenOptions(route.params?.persona ? 'Editar Persona' : 'Nueva Persona')} />
    <Stack.Screen name="Perfil" component={PerfilScreen}
      options={screenOptions('Mi Perfil')} />
  </Stack.Navigator>
);

// ─── Tab Icon con badge de sync ───────────────────────────
const TabIcon = ({ name, focused, color, badge }) => (
  <View>
    <Ionicons name={focused ? name : `${name}-outline`} size={24} color={color} />
    {badge > 0 && (
      <View style={styles.tabBadge}>
        <Text style={styles.tabBadgeText}>{badge > 99 ? '99+' : badge}</Text>
      </View>
    )}
  </View>
);

// ─── Bottom Tabs ──────────────────────────────────────────
export const AppNavigator = () => {
  const { pendingCount } = useSync();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.secondary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardStack}
        options={{
          tabBarLabel: 'Inicio',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name="home" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Cultivos"
        component={CultivosStack}
        options={{
          tabBarLabel: 'Cultivos',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name="leaf" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="AnimalesTab"
        component={AnimalesStack}
        options={{
          tabBarLabel: 'Animales',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name="paw" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Finanzas"
        component={FinanzasStack}
        options={{
          tabBarLabel: 'Finanzas',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name="wallet" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Mas"
        component={MasStack}
        options={{
          tabBarLabel: 'Más',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name="grid" focused={focused} color={color} badge={pendingCount} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.white,
    borderTopColor: Colors.borderLight,
    borderTopWidth: 1,
    height: 60,
    paddingBottom: 8,
    paddingTop: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: Colors.pendingSync,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  tabBadgeText: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: '700',
  },
});
