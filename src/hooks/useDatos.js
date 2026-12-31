// src/hooks/useDatos.js
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

// Carga datos al abrir la pantalla y cada vez que se vuelve a ella.
// cargar debe venir de useCallback: cuando cambia, se carga otra vez.
//   const [animales, recargar] = useDatos(useCallback(() => listarAnimales(uid, filtro), [uid, filtro]), []);
export const useDatos = (cargar, inicial = null) => {
  const [datos, setDatos] = useState(inicial);
  const turno = useRef(0);

  const recargar = useCallback(async () => {
    const mio = ++turno.current;
    try {
      const nuevos = await cargar();
      if (mio === turno.current) setDatos(nuevos); // si ya se pidió otra cosa, esta respuesta llegó tarde
    } catch (e) {
      console.warn('[datos]', e.message);
    }
  }, [cargar]);

  useFocusEffect(useCallback(() => {
    recargar();
    return () => { turno.current++; };
  }, [recargar]));

  return [datos, recargar];
};
