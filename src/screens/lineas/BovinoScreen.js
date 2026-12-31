// src/screens/lineas/BovinoScreen.js
import React, { useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Registros } from '../../components/common/Detalle';
import { FilaOrdeno, FormOrdeno } from '../animales/registros/Produccion';
import { PantallaProduccion } from './PantallaProduccion';
import { borrarOrdeno, nombreAnimal, resumenLeche } from '../../datos/animales';
import { useDatos } from '../../hooks/useDatos';
import { confirmar } from '../../utils/avisos';
import { formatNumber } from '../../utils/numeros';

export default function BovinoScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const [r, recargar] = useDatos(useCallback(() => resumenLeche(uid), [uid]));
  if (!r) return null;

  return (
    <PantallaProduccion
      cifras={[['Litros hoy', `${formatNumber(r.hoy, 1)} L`], ['Litros este mes', `${formatNumber(r.mes, 1)} L`], ['Bovinos', formatNumber(r.total)], ['Preñadas', formatNumber(r.gestantes)]]}
      grafica={{ titulo: 'Litros por día, últimas dos semanas', dias: r.porDia, unidad: 'litros por día' }}
      sinAnimales={!r.vacas.length && { title: 'Agrega tu primera vaca', subtitle: 'Después podrás anotar cada ordeño y ver cuánto da.', actionLabel: 'Agregar animal', action: () => navigation.navigate('Animales', { screen: 'AnimalForm', params: { inicial: { especie: 'Ganado bovino' } }, initial: false }) }}>
      <Registros titulo="Ordeños" vacio="Aún no hay ordeños." items={r.ultimos} abierto={Boolean(route.params?.registrar)}
        formulario={(cerrar) => <FormOrdeno uid={uid} animales={r.vacas} onListo={() => { cerrar(); recargar(); }} />}>
        {o => <FilaOrdeno ordeno={o} conNombre onBorrar={() => confirmar('Borrar ordeño', `${formatNumber(o.litros, 1)} litros de ${nombreAnimal(o)}.`, 'Borrar', async () => { await borrarOrdeno(o.id); recargar(); })} />}
      </Registros>
    </PantallaProduccion>
  );
}
