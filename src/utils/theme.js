// src/utils/theme.js
export const Colors = {
  // Primarios (del logo)
  primary: '#0D3320',        // Verde muy oscuro (fondo logo)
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

  // Estado
  success: '#1A8449',
  warning: '#B9770E',
  danger: '#C0392B',
  info: '#2980B9',

  // Sobre fondo verde oscuro
  positivoOscuro: '#7FE0A8',
  negativoOscuro: '#FFB4A8',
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

// Color de cada estado, para etiquetas
export const COLOR_ESTADO = {
  activo: Colors.success, cosechado: Colors.warning, vendido: Colors.info, muerte: Colors.danger,
  excelente: Colors.success, buena: Colors.info, regular: Colors.warning, mala: Colors.danger,
  alta: Colors.danger, media: Colors.warning, baja: Colors.success,
};
