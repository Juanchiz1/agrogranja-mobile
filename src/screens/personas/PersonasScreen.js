// src/screens/personas/PersonasScreen.js
import React, { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { ICONO_PERSONA } from '../../components/common/Icono';
import { Buscador, Filtros, PantallaLista, Tarjeta } from '../../components/common/Lista';
import { TIPO_PERSONA, opciones } from '../../datos/catalogos';
import { jornalesPendientes, listarPersonas } from '../../datos/personas';
import { useDatos } from '../../hooks/useDatos';
import { formatCurrency } from '../../utils/numeros';

const cargar = async (uid, filtro) => {
  const [personas, pendientes] = await Promise.all([listarPersonas(uid, filtro), jornalesPendientes(uid)]);
  return personas.map(p => ({ ...p, saldo: pendientes.find(x => x.id === p.id)?.saldo }));
};

export default function PersonasScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [tipo, setTipo] = useState(null);
  const [texto, setTexto] = useState('');
  const [personas] = useDatos(useCallback(() => cargar(uid, { tipo, texto }), [uid, tipo, texto]));

  return (
    <PantallaLista items={personas} agregar={{ label: 'Agregar persona', onPress: () => navigation.navigate('PersonaForm') }}
      arriba={<><Buscador value={texto} onChange={setTexto} placeholder="Buscar persona" /><Filtros filtros={opciones(TIPO_PERSONA)} value={tipo} onChange={setTipo} /></>}
      tarjeta={p => (
        <Tarjeta foto={p.foto} icono={ICONO_PERSONA[p.tipo]} titulo={p.nombre} detalle={[TIPO_PERSONA[p.tipo], p.cargo].filter(Boolean).join(' · ')} nota={p.telefono}
          valor={p.saldo ? formatCurrency(p.saldo) : null} valorNota="por pagar" onPress={() => navigation.navigate('PersonaDetail', { id: p.id })} />
      )}
      vacio={tipo || texto ? <EmptyState title="No encontré a nadie" subtitle="Prueba con otro nombre o filtro." />
        : <EmptyState title="Tu gente de la finca" subtitle="Trabajadores, proveedores y compradores, con sus jornales y pagos." actionLabel="Agregar persona" action={() => navigation.navigate('PersonaForm')} />} />
  );
}
