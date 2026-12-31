// src/screens/inventario/InventarioScreen.js
import React, { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common';
import { ICONO_CATEGORIA } from '../../components/common/Icono';
import { Buscador, Filtros, PantallaLista, Tarjeta } from '../../components/common/Lista';
import { listarInventario, porAgotarse } from '../../datos/inventario';
import { useDatos } from '../../hooks/useDatos';
import { conUnidad, formatCurrency, unidadSingular } from '../../utils/numeros';
import { Colors } from '../../utils/theme';

export default function InventarioScreen({ navigation }) {
  const { usuario: { id: uid } } = useAuth();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState(null);
  const [items] = useDatos(useCallback(() => listarInventario(uid, { texto, soloBajos: filtro === 'bajos' }), [uid, texto, filtro]));

  return (
    <PantallaLista items={items} agregar={{ label: 'Agregar producto', onPress: () => navigation.navigate('InventarioForm') }}
      arriba={<><Buscador value={texto} onChange={setTexto} placeholder="Buscar producto" /><Filtros filtros={[{ value: 'bajos', label: 'Por agotarse' }]} value={filtro} onChange={setFiltro} /></>}
      tarjeta={i => (
        <Tarjeta icono={ICONO_CATEGORIA[i.categoria]} titulo={i.nombre} detalle={i.categoria} nota={i.precio_unitario > 0 ? `${formatCurrency(i.precio_unitario)} por ${unidadSingular(i.unidad)}` : null}
          valor={conUnidad(i.cantidad_actual, i.unidad)} etiqueta={porAgotarse(i) && { texto: 'Por agotarse', color: Colors.danger }} onPress={() => navigation.navigate('InventarioDetail', { id: i.id })} />
      )}
      vacio={filtro || texto ? <EmptyState title={filtro ? 'Nada por agotarse' : 'No encontré ese producto'} />
        : <EmptyState title="Tu bodega está vacía" subtitle="Agrega un producto, o suma la compra al inventario cuando anotes el gasto." actionLabel="Agregar producto" action={() => navigation.navigate('InventarioForm')} />} />
  );
}
