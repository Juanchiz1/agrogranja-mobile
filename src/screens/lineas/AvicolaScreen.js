// src/screens/lineas/AvicolaScreen.js
import React, { useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Registros } from '../../components/common/Detalle';
import { FilaPostura, FormPostura } from '../animales/registros/Produccion';
import { PantallaProduccion } from './PantallaProduccion';
import { borrarPostura, nombreAnimal, resumenPostura } from '../../datos/animales';
import { useDatos } from '../../hooks/useDatos';
import { confirmar } from '../../utils/avisos';
import { formatNumber, plural } from '../../utils/numeros';

export default function AvicolaScreen({ navigation, route }) {
  const { usuario: { id: uid } } = useAuth();
  const [r, recargar] = useDatos(useCallback(() => resumenPostura(uid), [uid]));
  if (!r) return null;

  return (
    <PantallaProduccion
      cifras={[['Huevos hoy', formatNumber(r.hoy)], ['Huevos este mes', formatNumber(r.mes)], ['Aves', formatNumber(r.aves)], ['Postura hoy', r.hoy && r.aves ? `${Math.round((r.hoy / r.aves) * 100)}%` : 'Sin anotar']]}
      grafica={{ titulo: 'Huevos por día, últimas dos semanas', dias: r.porDia, unidad: 'huevos por día' }}
      sinAnimales={!r.lotes.length && { title: 'Agrega tus gallinas', subtitle: 'Regístralas como un lote con la cantidad de aves.', actionLabel: 'Agregar lote', action: () => navigation.navigate('Animales', { screen: 'AnimalForm', params: { inicial: { especie: 'Gallinas' } }, initial: false }) }}>
      <Registros titulo="Recogidas" vacio="Aún no hay huevos anotados." items={r.ultimos} abierto={Boolean(route.params?.registrar)}
        formulario={(cerrar) => <FormPostura uid={uid} animales={r.lotes} onListo={() => { cerrar(); recargar(); }} />}>
        {p => <FilaPostura postura={p} conNombre onBorrar={() => confirmar('Borrar registro', `${plural(p.huevos_total, 'huevo', 'huevos')} de ${nombreAnimal(p)}.`, 'Borrar', async () => { await borrarPostura(p.id); recargar(); })} />}
      </Registros>
    </PantallaProduccion>
  );
}
