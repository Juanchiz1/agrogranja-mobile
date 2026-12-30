// src/components/common/Icono.js
// Íconos vectoriales de la app. Se ven igual en todos los celulares, a diferencia
// de los emojis, que cada marca dibuja a su manera.
import React from 'react';
import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../utils/theme';

export const ICONO_LINEA = {
  cultivos: 'sprout', bovino: 'cow', porcino: 'pig', avicola: 'egg', piscicola: 'fish',
  caprino_ovino: 'sheep', apicola: 'bee', equino: 'horse-variant', cunicola: 'rabbit',
};

export const ICONO_CATEGORIA = {
  Semillas: 'seed-outline', Fertilizantes: 'flask-outline', Plaguicidas: 'spray-bottle',
  'Mano de obra': 'account-hard-hat', Veterinario: 'stethoscope', 'Alimento animal': 'barley',
  'Medicamentos animales': 'pill', 'Medicamentos veterinarios': 'pill', Herramientas: 'hammer-wrench',
  Transporte: 'truck-outline', Servicios: 'lightbulb-outline', Arriendo: 'home-outline',
  Impuestos: 'file-document-outline', Equipos: 'tractor-variant', Otro: 'package-variant',
};

export const ICONO_INGRESO = {
  venta: 'cash-plus', cosecha_propia: 'barley', animal: 'cow', produccion_animal: 'cup-water', otro: 'package-variant',
};

export const ICONO_PERSONA = {
  trabajador: 'account-hard-hat', proveedor: 'store-outline', comprador: 'handshake-outline',
  vecino: 'home-account', familiar: 'account-heart-outline', contacto: 'card-account-details-outline', otro: 'account-outline',
};

export const ICONO_EVENTO = {
  // Cultivos
  aplicacion: 'flask-outline', riego: 'water-outline', fertilizacion: 'sprout', fumigacion: 'spray-bottle',
  poda: 'content-cut', siembra: 'seed-outline', plaga: 'bug-outline', cambio_estado: 'swap-horizontal',
  cosecha_parcial: 'barley', cosecha: 'barley',
  // Animales
  vacunacion: 'needle', traslado: 'truck-outline', tratamiento: 'pill', monta: 'cow', parto: 'baby-bottle-outline',
  desparasitacion: 'bug-outline', peso: 'scale-balance', produccion: 'cup-water', visita_veterinario: 'stethoscope',
  enfermedad: 'emoticon-sick-outline', nota: 'note-text-outline', otro: 'clipboard-text-outline',
};

export const iconoEspecie = (especie) => {
  const e = (especie || '').toLowerCase();
  const es = (...palabras) => palabras.some(p => e.includes(p));
  if (es('bovino', 'vaca', 'res')) return 'cow';
  if (es('cerd', 'porcin')) return 'pig';
  if (es('gallina', 'pollo', 'aviar')) return 'egg';
  if (es('cabra', 'oveja', 'ovino')) return 'sheep';
  if (es('conejo')) return 'rabbit';
  if (es('pato', 'ganso')) return 'duck';
  if (es('pavo')) return 'turkey';
  if (es('pez', 'peces', 'tilapia', 'trucha', 'cachama')) return 'fish';
  if (es('abeja')) return 'bee';
  if (es('caballo', 'equino', 'mula')) return 'horse-variant';
  return 'paw';
};

export const Icono = ({ name, size = 22, color = Colors.primaryLight, style }) => (
  <MaterialCommunityIcons name={name || 'package-variant'} size={size} color={color} style={style} />
);

// Ícono dentro de un cuadro con el mismo color, muy suave
export const IconoCaja = ({ name, color = Colors.primaryLight, size = 44, style }) => (
  <View style={[{
    width: size, height: size, borderRadius: size * 0.28,
    backgroundColor: color + '14', alignItems: 'center', justifyContent: 'center',
  }, style]}>
    <Icono name={name} size={size * 0.54} color={color} />
  </View>
);
