// src/screens/animales/AnimalesScreen.js
import React, { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { iconoEspecie } from '../../components/common/Icono';
import { Buscador, Filtros, PantallaLista, Tarjeta } from '../../components/common/Lista';
import { ESTADO_ANIMAL, opciones } from '../../datos/catalogos';
import { listarAnimales, nombreAnimal } from '../../datos/animales';
import { useDatos } from '../../hooks/useDatos';
import { formatNumber, plural } from '../../utils/numeros';
import { COLOR_ESTADO } from '../../utils/theme';

export default function AnimalesScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [estado, setEstado] = useState('activo');
  const [texto, setTexto] = useState('');
  const [animales] = useDatos(useCallback(() => listarAnimales(uid, { estado, texto }), [uid, estado, texto]));
  const buscando = Boolean(texto || estado !== 'activo');

  return (
    <PantallaLista items={animales} agregar={{ label: 'Agregar animal', onPress: () => navigation.navigate('AnimalForm') }}
      arriba={<><Buscador value={texto} onChange={setTexto} placeholder="Buscar animal" /><Filtros filtros={opciones(ESTADO_ANIMAL)} value={estado} onChange={setEstado} /></>}
      tarjeta={a => (
        <Tarjeta foto={a.foto} icono={iconoEspecie(a.especie)} titulo={nombreAnimal(a)} onPress={() => navigation.navigate('AnimalDetail', { id: a.id })}
          detalle={[a.nombre_lote && a.especie, a.cantidad > 1 && plural(a.cantidad, 'animal', 'animales')].filter(Boolean).join(' · ')}
          nota={[a.peso_promedio && `${formatNumber(a.peso_promedio)} ${a.unidad_peso}`, a.ubicacion].filter(Boolean).join(' · ')}
          etiqueta={a.estado !== 'activo' && { texto: ESTADO_ANIMAL[a.estado], color: COLOR_ESTADO[a.estado] }} />
      )}
      vacio={buscando ? <EmptyState title="No encontré animales" subtitle="Prueba con otro nombre o filtro." />
        : <EmptyState title="Agrega tus animales" subtitle="Uno por uno, o un lote completo con su cantidad." actionLabel="Agregar animal" action={() => navigation.navigate('AnimalForm')} />} />
  );
}
