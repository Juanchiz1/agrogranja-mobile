// src/screens/companias/FormMovimiento.js
// Un formulario por cada cosa que le pasa al lote: compra, costo, venta, muerte, conteo y traslado.
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Button, Input } from '../../components/common';
import { Datos, Pares } from '../../components/common/Detalle';
import { CampoPlata, Chips, FechaRapida, Interruptor } from '../../components/common/Registro';
import { COSTOS_COMPANIA, opcionesDe } from '../../datos/catalogos';
import { parteMia, registrarMovimientoCompania } from '../../datos/companias';
import { CUATRO_POR_MIL, animalesEn, repartir } from '../../datos/cuadre';
import { useFormulario } from '../../hooks/useFormulario';
import { faltaDato, intentar } from '../../utils/avisos';
import { formatDate, todayISO } from '../../utils/fechas';
import { conMiles, formatCurrency, formatNumber, parseEntero, parseNumero, plural } from '../../utils/numeros';
import { Colors } from '../../utils/theme';

export const ACCIONES = [
  { tipo: 'compra', label: 'Compra', icono: 'vaca' }, { tipo: 'costo', label: 'Costo', icono: 'gasto' }, { tipo: 'venta', label: 'Venta', icono: 'bolsa' },
  { tipo: 'muerte', label: 'Muerte', icono: 'alerta' }, { tipo: 'conteo', label: 'Conteo', icono: 'conteo' }, { tipo: 'traslado_sale', label: 'Traslado', icono: 'transporte' },
];
const SACAN = ['venta', 'muerte', 'traslado_sale'];

const useMovimiento = (uid, compania, tipo, onListo) => {
  const f = useFormulario({ fecha: todayISO(), animales: '', kilos: '', precio_kilo: '', valor: '', detalle: '' });
  const [guardando, setGuardando] = useState(false);
  const datos = {
    tipo, fecha: f.form.fecha, animales: parseEntero(f.form.animales), kilos: parseNumero(f.form.kilos), precio_kilo: parseNumero(f.form.precio_kilo),
    valor: parseNumero(f.form.valor), detalle: f.form.detalle.trim() || null,
  };
  const guardar = async (cambios, opciones) => {
    const listo = { ...datos, ...cambios };
    if (tipo !== 'costo' && !(listo.animales > 0)) return faltaDato('Faltan los animales', 'Escribe cuántos son.');
    if (['compra', 'costo', 'venta'].includes(tipo) && !(listo.valor > 0)) return faltaDato('Falta el valor', 'Escribe cuánto fue en total.');
    const { movimientos, animales } = compania.cuentas;
    const hay = Math.min(animales, animalesEn(movimientos, listo.fecha));
    if (SACAN.includes(tipo) && listo.animales > hay) return faltaDato('No alcanza', `El ${formatDate(listo.fecha)} había ${plural(hay, 'animal', 'animales')} en este lote.`);
    setGuardando(true);
    return await intentar(() => registrarMovimientoCompania(uid, compania, listo, opciones)) ? onListo() : setGuardando(false);
  };
  return { ...f, datos, guardando, guardar };
};

// Kilos por precio llena el total, que también se puede escribir directo
const CamposPeso = ({ form, set, cambiar, datos, total }) => {
  const cambiarPeso = (campo) => (texto) => cambiar(f => {
    const nuevo = { ...f, [campo]: campo === 'kilos' ? texto : conMiles(texto) };
    const kilos = parseNumero(nuevo.kilos), precio = parseNumero(nuevo.precio_kilo);
    return { [campo]: nuevo[campo], ...(kilos > 0 && precio > 0 ? { valor: conMiles(String(Math.round(kilos * precio))) } : {}) };
  });
  return (
    <>
      <Input label="¿Cuántos animales?" value={form.animales} onChangeText={set('animales')} keyboardType="number-pad" placeholder="10" />
      <Pares>
        <Input label="Kilos en total" value={form.kilos} onChangeText={cambiarPeso('kilos')} keyboardType="decimal-pad" placeholder="1.500" style={{ flex: 1 }} />
        <CampoPlata label="Precio por kilo" value={form.precio_kilo} onChange={cambiarPeso('precio_kilo')} placeholder="8.000" style={{ flex: 1 }} />
      </Pares>
      {datos.kilos > 0 && datos.animales > 0 && <Text style={styles.nota}>{formatNumber(datos.kilos / datos.animales, 1)} kg por animal, en promedio.</Text>}
      <CampoPlata label={total} value={form.valor} onChange={set('valor')} />
    </>
  );
};

const Compra = (p) => {
  const m = useMovimiento(p.uid, p.compania, 'compra', p.onListo);
  const [cuatroPorMil, setCuatroPorMil] = useState(false);
  return (
    <>
      <CamposPeso {...m} total="Total de la compra" />
      <Interruptor titulo="Sumar el 4 por mil" detalle={m.datos.valor > 0 ? `${formatCurrency(m.datos.valor * CUATRO_POR_MIL)} más de costo` : 'Si pagaste desde el banco'} value={cuatroPorMil} onChange={setCuatroPorMil} />
      <FechaRapida value={m.form.fecha} onChange={m.set('fecha')} />
      <Input label="Vendedor o notas (opcional)" value={m.form.detalle} onChangeText={m.set('detalle')} />
      <Button title="Guardar compra" loading={m.guardando} onPress={() => m.guardar({}, { cuatroPorMil })} />
    </>
  );
};

const Costo = (p) => {
  const m = useMovimiento(p.uid, p.compania, 'costo', p.onListo);
  return (
    <>
      <Chips label="¿En qué?" value={m.form.detalle} onChange={m.set('detalle')} opciones={opcionesDe(COSTOS_COMPANIA)} />
      <Input label="Detalle" value={m.form.detalle} onChangeText={m.set('detalle')} />
      <CampoPlata label="¿Cuánto fue?" value={m.form.valor} onChange={m.set('valor')} />
      <FechaRapida value={m.form.fecha} onChange={m.set('fecha')} />
      <Button title="Guardar costo" loading={m.guardando} onPress={() => m.guardar({ animales: null, detalle: m.datos.detalle || 'Otro' })} />
    </>
  );
};

const Venta = (p) => {
  const m = useMovimiento(p.uid, p.compania, 'venta', p.onListo);
  const [plante, setPlante] = useState(null); // null: lo calcula la app
  const [comoIngreso, setComoIngreso] = useState(true);
  const { compania } = p;
  const fijado = plante === null ? null : parseNumero(plante) || 0;
  const cuadre = m.datos.animales > 0 && m.datos.valor > 0 ? repartir(compania.cuentas, { ...m.datos, plante: fijado }, compania.socio_pct) : null;
  const mia = cuadre && parteMia(compania, cuadre);
  return (
    <>
      <CamposPeso {...m} total="Total de la venta" />
      <FechaRapida value={m.form.fecha} onChange={m.set('fecha')} />
      <Input label="Comprador (opcional)" value={m.form.detalle} onChangeText={m.set('detalle')} />
      {cuadre && (
        <>
          <Datos style={styles.cuadre} datos={[
            ['Plante (lo que costaron)', formatCurrency(cuadre.plante)], ['Utilidad', formatCurrency(cuadre.utilidad), cuadre.utilidad >= 0 ? Colors.success : Colors.danger],
            [compania.rol === 'socio' ? 'Para ti' : `Para ${compania.socio}`, formatCurrency(cuadre.socio)], [compania.rol === 'socio' ? `Para ${compania.socio}` : 'Para ti', formatCurrency(cuadre.capital)],
          ]} />
          {plante === null
            ? <Button title="Esos animales costaron distinto" variant="ghost" size="sm" onPress={() => setPlante(conMiles(String(cuadre.plante)))} />
            : <CampoPlata label="Plante de estos animales" value={plante} onChange={setPlante} />}
          {mia > 0 && <Interruptor titulo={`Anotar ${formatCurrency(mia)} en Ingresos`} detalle="Tu parte de la utilidad" value={comoIngreso} onChange={setComoIngreso} />}
        </>
      )}
      <Button title="Guardar venta" loading={m.guardando} onPress={() => m.guardar({ plante: fijado }, { comoIngreso: comoIngreso && mia > 0 })} />
    </>
  );
};

const Muerte = (p) => {
  const m = useMovimiento(p.uid, p.compania, 'muerte', p.onListo);
  return (
    <>
      <Input label="¿Cuántos murieron o faltan?" value={m.form.animales} onChangeText={m.set('animales')} keyboardType="number-pad" placeholder="1" />
      <FechaRapida value={m.form.fecha} onChange={m.set('fecha')} />
      <Input label="¿Qué pasó? (opcional)" value={m.form.detalle} onChangeText={m.set('detalle')} />
      <Text style={styles.nota}>Lo que costaron se reparte entre los que quedan vivos.</Text>
      <Button title="Guardar" loading={m.guardando} onPress={() => m.guardar({ valor: null })} />
    </>
  );
};

const Conteo = (p) => {
  const m = useMovimiento(p.uid, p.compania, 'conteo', p.onListo);
  const [anotarFaltantes, setAnotarFaltantes] = useState(false);
  const esperados = animalesEn(p.compania.cuentas.movimientos, m.form.fecha);
  const faltan = m.datos.animales > 0 ? esperados - m.datos.animales : 0;
  return (
    <>
      <Input label="¿Cuántos contaste?" value={m.form.animales} onChangeText={m.set('animales')} keyboardType="number-pad" placeholder={String(esperados)} />
      <FechaRapida value={m.form.fecha} onChange={m.set('fecha')} />
      {m.datos.animales > 0 && (
        <Text style={[styles.nota, faltan !== 0 && { color: Colors.danger, fontWeight: '700' }]}>
          {faltan === 0 ? 'Están completos.' : faltan > 0 ? `Faltan ${plural(faltan, 'animal', 'animales')} de ${esperados}.` : `Hay ${plural(-faltan, 'animal', 'animales')} de más. Revisa si falta anotar una compra.`}
        </Text>
      )}
      {faltan > 0 && <Interruptor titulo="Descontar los que faltan" detalle="Quedan anotados como faltantes" value={anotarFaltantes} onChange={setAnotarFaltantes} />}
      <Input label="Notas (opcional)" value={m.form.detalle} onChangeText={m.set('detalle')} />
      <Button title="Guardar conteo" loading={m.guardando} onPress={() => m.guardar({ valor: null }, { faltantes: anotarFaltantes && faltan > 0 ? faltan : 0 })} />
    </>
  );
};

const Traslado = (p) => {
  const m = useMovimiento(p.uid, p.compania, 'traslado_sale', p.onListo);
  const [destino, setDestino] = useState(p.otras.length === 1 ? p.otras[0].id : null);
  if (!p.otras.length) return <Text style={styles.nota}>Para trasladar animales primero crea la otra compañía.</Text>;
  const { costoPorAnimal } = p.compania.cuentas;
  const guardar = () => {
    const otraCompania = p.otras.find(o => o.id === destino);
    return otraCompania ? m.guardar({ valor: null }, { otraCompania }) : faltaDato('Falta el destino', 'Elige a cuál compañía pasan.');
  };
  return (
    <>
      <Chips label="¿Para dónde van?" value={destino} onChange={setDestino} opciones={p.otras.map(o => ({ value: o.id, label: o.nombre }))} />
      <Input label="¿Cuántos animales?" value={m.form.animales} onChangeText={m.set('animales')} keyboardType="number-pad" />
      <Input label="Kilos en total (opcional)" value={m.form.kilos} onChangeText={m.set('kilos')} keyboardType="decimal-pad" />
      <FechaRapida value={m.form.fecha} onChange={m.set('fecha')} />
      {m.datos.animales > 0 && costoPorAnimal > 0 && <Text style={styles.nota}>Pasan con su costo: {formatCurrency(costoPorAnimal * m.datos.animales)}.</Text>}
      <Button title="Guardar traslado" loading={m.guardando} onPress={guardar} />
    </>
  );
};

const FORMULARIOS = { compra: Compra, costo: Costo, venta: Venta, muerte: Muerte, conteo: Conteo, traslado_sale: Traslado };

// otras: las demás compañías abiertas, para los traslados
export const FormMovimiento = ({ tipo, ...props }) => { const Formulario = FORMULARIOS[tipo]; return <Formulario {...props} />; };

const styles = StyleSheet.create({
  nota: { fontSize: 14, lineHeight: 20, color: Colors.textSecondary, marginBottom: 14 },
  cuadre: { backgroundColor: Colors.surfaceAlt, elevation: 0, marginBottom: 14 },
});
