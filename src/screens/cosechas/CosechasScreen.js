// src/screens/cosechas/CosechasScreen.js
import React, { useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { FinanzasTabs } from '../../components/common/FinanzasTabs';
import { iconoCultivo } from '../../components/common/Icono';
import { PantallaLista, Tarjeta } from '../../components/common/Lista';
import { DESTINO_COSECHA } from '../../datos/catalogos';
import { listarCosechas } from '../../datos/cultivos';
import { useDatos } from '../../hooks/useDatos';
import { fechaCercana } from '../../utils/fechas';
import { conUnidad, formatCurrency } from '../../utils/numeros';

export default function CosechasScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [cosechas] = useDatos(useCallback(() => listarCosechas(uid), [uid]));
  return (
    <PantallaLista items={cosechas} arriba={<FinanzasTabs />} agregar={{ label: 'Registrar cosecha', onPress: () => navigation.navigate('CosechaForm') }}
      tarjeta={c => (
        <Tarjeta foto={c.foto} icono={iconoCultivo(c.producto)} titulo={c.producto} detalle={`${conUnidad(c.cantidad, c.unidad)} · ${fechaCercana(c.fecha_cosecha)}`}
          nota={[DESTINO_COSECHA[c.destino], c.comprador].filter(Boolean).join(' · ')} valor={c.valor_estimado ? formatCurrency(c.valor_estimado) : null} onPress={() => navigation.navigate('CosechaForm', { cosecha: c })} />
      )}
      vacio={<EmptyState title="Aún no hay cosechas" subtitle="Anota lo que recoges. Si lo vendes, el ingreso queda de una vez." actionLabel="Registrar cosecha" action={() => navigation.navigate('CosechaForm')} />} />
  );
}
