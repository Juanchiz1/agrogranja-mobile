// src/screens/lineas/PorcicolaScreen.js
import React, { useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Registros } from '../../components/common/Detalle';
import { FormServicio, Servicio } from '../animales/registros/Crias';
import { PantallaProduccion } from './PantallaProduccion';
import { borrarServicio, resumenCamadas } from '../../datos/animales';
import { useDatos } from '../../hooks/useDatos';
import { confirmar } from '../../utils/avisos';
import { formatNumber } from '../../utils/numeros';

export default function PorcicolaScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [r, recargar] = useDatos(useCallback(() => resumenCamadas(uid), [uid]));
  if (!r) return null;
  const madre = (c) => ({ id: c.cerda_id, especie: c.especie, nombre_lote: c.nombre_lote });

  return (
    <PantallaProduccion
      cifras={[['Cerdos', formatNumber(r.total)], ['En gestación', formatNumber(r.gestantes)], ['Camadas', formatNumber(r.camadas.length)], ['Vivos por camada', r.promedio === null ? 'Sin datos' : formatNumber(r.promedio, 1)]]}
      sinAnimales={!r.cerdos.length && { title: 'Agrega tu primera cerda', subtitle: 'Después podrás seguir sus camadas y partos.', actionLabel: 'Agregar animal', action: () => navigation.navigate('Animales', { screen: 'AnimalForm', params: { inicial: { especie: 'Cerdos' } }, initial: false }) }}>
      <Registros titulo="Camadas" vacio="Anota la monta y te avisamos cuándo pariría." items={r.camadas}
        formulario={(cerrar) => <FormServicio uid={uid} animales={r.cerdos} onListo={() => { cerrar(); recargar(); }} />}>
        {c => <Servicio uid={uid} animal={madre(c)} servicio={c} conNombre onCambio={recargar}
          onBorrar={() => confirmar('Borrar camada', 'Las crías que ya agregaste se conservan.', 'Borrar', async () => { await borrarServicio(madre(c), c.id); recargar(); })} />}
      </Registros>
    </PantallaProduccion>
  );
}
