// src/utils/theme.js

export const Colors = {
  // Primarios (del logo)
  primary: '#0D3320',        // Verde muy oscuro (fondo logo)
  primaryDark: '#081F14',    // Verde más oscuro
  primaryLight: '#1A5C3A',   // Verde medio
  secondary: '#1A8449',      // Verde de acción: contraste suficiente con blanco al sol
  secondaryLight: '#A8E6C3', // Verde claro
  accent: '#F0A500',         // Ámbar/dorado (semilla)
  accentLight: '#FDD068',    // Ámbar claro

  // Neutrales
  white: '#FFFFFF',
  background: '#F4F7F5',     // Fondo gris-verde muy suave
  surface: '#FFFFFF',
  surfaceAlt: '#EEF4F0',
  border: '#D4E4D8',
  borderLight: '#E8F2EB',

  // Texto
  textPrimary: '#0D2218',
  textSecondary: '#4A6E56',
  textMuted: '#5B7A67',
  textLight: '#FFFFFF',

  // Estado
  success: '#1A8449',
  warning: '#B9770E',
  danger: '#C0392B',
  info: '#2980B9',

  // Módulos (colores únicos por sección)
  cultivos: '#27AE60',
  animales: '#8E44AD',
  cosechas: '#F39C12',
  gastos: '#E74C3C',
  ingresos: '#27AE60',
  inventario: '#2980B9',
  tareas: '#16A085',
  personas: '#D35400',
  reportes: '#8E44AD',

  // Sobre fondo verde oscuro
  positivoOscuro: '#7FE0A8',
  negativoOscuro: '#FFB4A8',

  // Offline/sync
  offline: '#7F8C8D',
  pendingSync: '#E67E22',
  synced: '#27AE60',
};

export const Typography = {
  fontFamily: {
    regular: 'Nunito_400Regular',
    medium: 'Nunito_600SemiBold',
    bold: 'Nunito_700Bold',
    extraBold: 'Nunito_800ExtraBold',
  },
  size: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    xxl: 30,
    xxxl: 36,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 28,
  full: 999,
};

export const Shadows = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
};
