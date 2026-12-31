// src/components/common/Flor.js
// Flor del Campo, la asistente. El dibujo sale de scripts/flor.svg.
import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { FLOR } from './ilustraciones';
import { Colors } from '../../utils/theme';

// animo: normal | feliz | pensando
export const Flor = ({ size = 48, animo = 'normal' }) => (
  <SvgXml xml={`<svg viewBox="20 20 472 440">${FLOR.base}${FLOR[animo]}</svg>`} width={size} height={size} />
);

export const FlorRedonda = ({ size = 44, animo, style }) => (
  <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: Colors.secondaryLight, alignItems: 'center', justifyContent: 'center' }, style]}>
    <Flor size={size * 0.84} animo={animo} />
  </View>
);

export const BotonFlor = () => {
  const navigation = useNavigation();
  return (
    <TouchableOpacity onPress={() => navigation.navigate('Flor')} accessibilityRole="button" accessibilityLabel="Hablar con Flor" style={{ padding: 4 }}>
      <FlorRedonda size={38} />
    </TouchableOpacity>
  );
};
