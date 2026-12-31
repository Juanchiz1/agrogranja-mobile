// src/components/common/Flor.js
// Flor del Campo, la asistente. Las imágenes se generan con scripts/generar-imagenes.py desde arte/.
import React from 'react';
import { Image, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../../utils/theme';

const ANIMOS = {
  normal: require('../../../assets/flor/normal.webp'),
  feliz: require('../../../assets/flor/feliz.webp'),
  pensando: require('../../../assets/flor/pensando.webp'),
  preocupada: require('../../../assets/flor/preocupada.webp'),
  sorprendida: require('../../../assets/flor/sorprendida.webp'),
  guino: require('../../../assets/flor/guino.webp'),
};
const CUERPO = require('../../../assets/flor/cuerpo.webp');

export const FlorRedonda = ({ size = 44, animo = 'normal', style }) => (
  <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: Colors.secondaryLight, alignItems: 'center', justifyContent: 'center' }, style]}>
    <Image source={ANIMOS[animo] || ANIMOS.normal} style={{ width: size * 0.88, height: size * 0.88 }} resizeMode="contain" />
  </View>
);

export const FlorCompleta = ({ alto = 180 }) => <Image source={CUERPO} style={{ height: alto, width: alto * 0.75 }} resizeMode="contain" />;

export const BotonFlor = () => {
  const navigation = useNavigation();
  return (
    <TouchableOpacity onPress={() => navigation.navigate('Flor')} accessibilityRole="button" accessibilityLabel="Hablar con Flor" style={{ padding: 4 }}>
      <FlorRedonda size={38} />
    </TouchableOpacity>
  );
};
