// src/screens/lineas/LineasScreen.js
import React, { useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { ICONO_LINEA } from '../../components/common/Icono';
import { PantallaLista, Tarjeta } from '../../components/common/Lista';
import { lineasActivas } from '../../datos/finca';
import { useDatos } from '../../hooks/useDatos';

// Las líneas con pantalla propia. Las demás abren la lista de animales
const PANTALLAS = { bovino: 'LineasBovino', avicola: 'LineasAvicola', porcino: 'LineasPorcino' };
export const abrirLinea = (navigation, codigo) => {
  if (PANTALLAS[codigo]) navigation.navigate('Mas', { screen: PANTALLAS[codigo], initial: false });
  else navigation.navigate(codigo === 'cultivos' ? 'Cultivos' : 'Animales');
};

export default function LineasScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [lineas] = useDatos(useCallback(() => lineasActivas(uid), [uid]));
  return (
    <PantallaLista items={lineas}
      tarjeta={l => <Tarjeta icono={ICONO_LINEA[l.codigo]} titulo={l.nombre} detalle={l.descripcion} onPress={() => abrirLinea(navigation, l.codigo)} />}
      vacio={<EmptyState title="¿Qué produce tu finca?" subtitle="Elígelo en tu perfil y aquí verás cada producción." actionLabel="Elegir" action={() => navigation.navigate('Perfil')} />} />
  );
}
