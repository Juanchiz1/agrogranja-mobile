// src/screens/companias/CompaniasScreen.js
import React, { useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { PantallaLista, Tarjeta } from '../../components/common/Lista';
import { listarCompanias } from '../../datos/companias';
import { useDatos } from '../../hooks/useDatos';
import { formatCurrency, plural } from '../../utils/numeros';
import { Colors } from '../../utils/theme';

export default function CompaniasScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [companias] = useDatos(useCallback(() => listarCompanias(uid), [uid]));
  return (
    <PantallaLista items={companias} agregar={{ label: 'Nueva compañía', onPress: () => navigation.navigate('CompaniaForm') }}
      tarjeta={c => (
        <Tarjeta icono="trato" titulo={c.nombre} detalle={`Con ${c.socio}`} nota={plural(c.cuentas.animales, 'animal', 'animales')}
          etiqueta={c.cerrada ? { texto: 'Cerrada', color: Colors.textSecondary } : null}
          valor={c.cuentas.costo ? formatCurrency(c.cuentas.costo) : null} valorNota="en el lote" onPress={() => navigation.navigate('CompaniaDetail', { id: c.id })} />
      )}
      vacio={<EmptyState title="Ganado con un socio" subtitle="Uno pone la plata y otro cuida los animales. Anota compras, costos y ventas, y la app saca lo que le toca a cada uno." actionLabel="Crear compañía" action={() => navigation.navigate('CompaniaForm')} />} />
  );
}
