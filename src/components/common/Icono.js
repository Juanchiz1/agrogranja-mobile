// src/components/common/Icono.js
// Dibujos a color para lo que hay en la finca (animales, cultivos, insumos) e íconos
// de línea para las acciones. Se ven igual en todos los celulares.
import React from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../utils/theme';
import { ILUSTRACIONES } from './ilustraciones';

export * from '../../utils/iconos';

export const Icono = ({ name, size = 22, color = Colors.primaryLight, style }) => {
  const dibujo = ILUSTRACIONES[name];
  if (dibujo) return <SvgXml xml={`<svg viewBox="0 0 32 32">${dibujo}</svg>`} width={size} height={size} style={style} />;
  return <MaterialCommunityIcons name={name || 'dots-horizontal'} size={size} color={color} style={style} />;
};

export const IconoCaja = ({ name, color = Colors.primaryLight, size = 44, style }) => {
  const esDibujo = Boolean(ILUSTRACIONES[name]);
  return (
    <View style={[{
      width: size, height: size, borderRadius: size * 0.28, alignItems: 'center', justifyContent: 'center',
      backgroundColor: esDibujo ? Colors.surfaceAlt : `${color}14`,
    }, style]}>
      <Icono name={name} size={size * (esDibujo ? 0.64 : 0.54)} color={color} />
    </View>
  );
};
