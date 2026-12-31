// src/screens/cultivos/CultivosScreen.js
import React, { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { iconoCultivo } from '../../components/common/Icono';
import { Buscador, Filtros, PantallaLista, Tarjeta } from '../../components/common/Lista';
import { ESTADO_CULTIVO, UNIDAD_AREA_CORTA, opciones } from '../../datos/catalogos';
import { listarCultivos } from '../../datos/cultivos';
import { useDatos } from '../../hooks/useDatos';
import { diasEntre, todayISO } from '../../utils/fechas';
import { formatNumber, plural } from '../../utils/numeros';
import { COLOR_ESTADO } from '../../utils/theme';

const edad = (c) => { const dias = diasEntre(c.fecha_siembra, todayISO()); return dias >= 0 ? `${plural(dias, 'día', 'días')} de sembrado` : 'Por sembrar'; };

export default function CultivosScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [estado, setEstado] = useState(null);
  const [texto, setTexto] = useState('');
  const [cultivos] = useDatos(useCallback(() => listarCultivos(uid, { estado, texto }), [uid, estado, texto]));

  return (
    <PantallaLista items={cultivos} agregar={{ label: 'Agregar cultivo', onPress: () => navigation.navigate('CultivoForm') }}
      arriba={<><Buscador value={texto} onChange={setTexto} placeholder="Buscar cultivo" /><Filtros filtros={opciones(ESTADO_CULTIVO)} value={estado} onChange={setEstado} /></>}
      tarjeta={c => (
        <Tarjeta foto={c.imagen} icono={iconoCultivo(c.tipo)} titulo={c.nombre} onPress={() => navigation.navigate('CultivoDetail', { id: c.id })}
          detalle={[c.nombre.toLowerCase().includes(c.tipo.toLowerCase()) ? null : c.tipo, c.area && `${formatNumber(c.area, 1)} ${UNIDAD_AREA_CORTA[c.unidad] || c.unidad}`].filter(Boolean).join(' · ')}
          nota={c.estado === 'activo' ? edad(c) : null} etiqueta={{ texto: ESTADO_CULTIVO[c.estado], color: COLOR_ESTADO[c.estado] }} />
      )}
      vacio={estado || texto ? <EmptyState title="No encontré cultivos" subtitle="Prueba con otro nombre o filtro." />
        : <EmptyState title="Agrega tu primer cultivo" subtitle="Así sabrás cuánto le inviertes y cuánto te deja." actionLabel="Agregar cultivo" action={() => navigation.navigate('CultivoForm')} />} />
  );
}
