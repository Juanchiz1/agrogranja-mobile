// src/components/common/Graficos.js
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Path, Rect, Circle, Line, G, Text as SvgText } from 'react-native-svg';
import { Colors, Spacing } from '../../utils/theme';
import { formatCurrency, formatNumber } from '../../utils/helpers';

// Se distinguen también para quien confunde rojo y verde: cambian en claridad, no solo en tono
export const COLOR_INGRESO = '#1A8449';
export const COLOR_GASTO = '#E08A5B';
export const PALETA = ['#1A8449', '#E08A5B', '#3B7EA1', '#E3B23C', '#7A5C99', '#8FA69A'];

const useAncho = () => {
  const [ancho, setAncho] = useState(0);
  return [ancho, (e) => setAncho(Math.floor(e.nativeEvent.layout.width))];
};

// 1.250.000 -> 1,3 M; 85.000 -> 85 mil
export const abreviar = (n) => {
  const a = Math.abs(n);
  if (a >= 1e6) return `${formatNumber(n / 1e6, 1)} M`;
  if (a >= 1e3) return `${formatNumber(n / 1e3, 0)} mil`;
  return formatNumber(n, 1);
};

// Tope del eje en un número redondo por encima del máximo
export const topeRedondo = (maximo) => {
  if (!(maximo > 0)) return 1;
  const base = 10 ** Math.floor(Math.log10(maximo));
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find(m => m * base >= maximo) * base;
};

const Clave = ({ items }) => (
  <View style={styles.claves}>
    {items.map(([texto, color]) => (
      <View key={texto} style={styles.clave}>
        <View style={[styles.punto, { backgroundColor: color }]} />
        <Text style={styles.claveTxt}>{texto}</Text>
      </View>
    ))}
  </View>
);

const Ejes = ({ ancho, alto, izq, arriba, tope, formato }) => [0, 0.5, 1].map(f => {
  const y = arriba + alto * (1 - f);
  return (
    <G key={f}>
      <Line x1={izq} x2={ancho} y1={y} y2={y} stroke={Colors.borderLight} strokeWidth={1} />
      <SvgText fontFamily="sans-serif" x={izq - 6} y={y + 4} fontSize={11} fill={Colors.textMuted} textAnchor="end">{formato(tope * f)}</SvgText>
    </G>
  );
});

// datos: [{ etiqueta, ingresos, gastos }]
export const BarrasMeses = ({ datos, alto = 150 }) => {
  const [ancho, medir] = useAncho();
  const [elegida, setElegida] = useState(null);
  const izq = 48, arriba = 8;
  const tope = topeRedondo(Math.max(...datos.flatMap(d => [d.ingresos, d.gastos]), 0));
  const paso = (ancho - izq) / datos.length;
  const barra = Math.min(18, paso * 0.32);
  const h = (v) => (v / tope) * alto;
  const actual = datos[elegida ?? datos.length - 1];

  return (
    <View onLayout={medir}>
      <View style={styles.detalle}>
        <Text style={styles.detalleTit}>{actual?.etiquetaLarga || actual?.etiqueta}</Text>
        <Text style={styles.detalleTxt}>{formatCurrency((actual?.ingresos || 0) - (actual?.gastos || 0))}</Text>
      </View>
      {ancho > 0 && (
        <Svg width={ancho} height={alto + arriba + 24}>
          <Ejes ancho={ancho} alto={alto} izq={izq} arriba={arriba} tope={tope} formato={abreviar} />
          {datos.map((d, i) => {
            const centro = izq + paso * (i + 0.5);
            const tenue = elegida !== null && elegida !== i ? 0.35 : 1;
            return (
              <G key={d.etiqueta + i}>
                <Rect x={centro - barra - 1} y={arriba + alto - h(d.ingresos)} width={barra} height={h(d.ingresos)} rx={3} fill={COLOR_INGRESO} opacity={tenue} />
                <Rect x={centro + 1} y={arriba + alto - h(d.gastos)} width={barra} height={h(d.gastos)} rx={3} fill={COLOR_GASTO} opacity={tenue} />
                <SvgText fontFamily="sans-serif" x={centro} y={arriba + alto + 17} fontSize={12} fill={Colors.textMuted} textAnchor="middle">{d.etiqueta}</SvgText>
                <Rect x={izq + paso * i} y={0} width={paso} height={alto + arriba + 24} fill="transparent"
                  onPress={() => setElegida(elegida === i ? null : i)} />
              </G>
            );
          })}
        </Svg>
      )}
      <Clave items={[['Ingresos', COLOR_INGRESO], ['Gastos', COLOR_GASTO]]} />
    </View>
  );
};

const punto = (r, angulo) => [60 + r * Math.sin(angulo), 60 - r * Math.cos(angulo)];

// datos: [{ etiqueta, valor }] de mayor a menor. Del sexto en adelante se suman en "Otros".
export const Dona = ({ datos, onPress }) => {
  const total = datos.reduce((s, d) => s + d.valor, 0);
  if (!(total > 0)) return null;
  const partes = datos.length > 6
    ? [...datos.slice(0, 5), { etiqueta: 'Las demás', valor: datos.slice(5).reduce((s, d) => s + d.valor, 0), suma: true }]
    : datos;
  let inicio = 0;

  return (
    <View style={styles.dona}>
      <Svg width={108} height={108} viewBox="0 0 120 120">
        {partes.length === 1
          ? <Circle cx={60} cy={60} r={44} stroke={PALETA[0]} strokeWidth={24} fill="none" />
          : partes.map((d, i) => {
            const fin = inicio + (d.valor / total) * Math.PI * 2;
            const [x1, y1] = punto(56, inicio), [x2, y2] = punto(56, fin);
            const [x3, y3] = punto(32, fin), [x4, y4] = punto(32, inicio);
            const largo = fin - inicio > Math.PI ? 1 : 0;
            inicio = fin;
            return (
              <Path key={d.etiqueta} fill={PALETA[i]} stroke={Colors.surface} strokeWidth={2}
                d={`M${x1} ${y1}A56 56 0 ${largo} 1 ${x2} ${y2}L${x3} ${y3}A32 32 0 ${largo} 0 ${x4} ${y4}Z`} />
            );
          })}
      </Svg>
      <View style={{ flex: 1 }}>
        {partes.map((d, i) => (
          <TouchableOpacity key={d.etiqueta} style={styles.donaFila} disabled={!onPress || d.suma} onPress={() => onPress(d)}>
            <View style={[styles.punto, { backgroundColor: PALETA[i] }]} />
            <Text style={styles.donaTxt} numberOfLines={2}>{d.etiqueta}</Text>
            <Text style={styles.donaPct}>{Math.round((d.valor / total) * 100)}%</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

// datos: [{ etiqueta, valor }] en orden de fecha
export const Linea = ({ datos, unidad = '', alto = 110, color = COLOR_INGRESO }) => {
  const [ancho, medir] = useAncho();
  const izq = 36, arriba = 10, margen = 8;
  const tope = topeRedondo(Math.max(...datos.map(d => d.valor), 0));
  const x = (i) => izq + margen + (datos.length > 1 ? (i * (ancho - izq - margen * 2)) / (datos.length - 1) : (ancho - izq) / 2);
  const y = (v) => arriba + alto * (1 - v / tope);
  const camino = datos.map((d, i) => `${i ? 'L' : 'M'}${x(i)} ${y(d.valor)}`).join('');
  const ultimo = datos.length - 1;

  return (
    <View onLayout={medir}>
      {ancho > 0 && datos.length > 0 && (
        <Svg width={ancho} height={alto + arriba + 22}>
          <Ejes ancho={ancho} alto={alto} izq={izq} arriba={arriba} tope={tope} formato={(v) => formatNumber(v, 1)} />
          {datos.length > 1 && <Path d={`${camino}L${x(ultimo)} ${arriba + alto}L${x(0)} ${arriba + alto}Z`} fill={color} opacity={0.12} />}
          <Path d={camino} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <Circle cx={x(ultimo)} cy={y(datos[ultimo].valor)} r={4.5} fill={color} stroke={Colors.surface} strokeWidth={2} />
          <SvgText fontFamily="sans-serif" x={x(0)} y={arriba + alto + 16} fontSize={11} fill={Colors.textMuted}>{datos[0].etiqueta}</SvgText>
          {ultimo > 0 && <SvgText fontFamily="sans-serif" x={x(ultimo)} y={arriba + alto + 16} fontSize={11} fill={Colors.textMuted} textAnchor="end">{datos[ultimo].etiqueta}</SvgText>}
        </Svg>
      )}
      {datos.length > 0 && (
        <Text style={styles.lineaPie}>
          Promedio: {formatNumber(datos.reduce((s, d) => s + d.valor, 0) / datos.length, 1)} {unidad}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  detalle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: Spacing.sm },
  detalleTit: { fontSize: 14, color: Colors.textMuted },
  detalleTxt: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  claves: { flexDirection: 'row', gap: 16, marginTop: 6 },
  clave: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  claveTxt: { fontSize: 13, color: Colors.textSecondary },
  punto: { width: 10, height: 10, borderRadius: 5 },
  dona: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  donaFila: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  donaTxt: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  donaPct: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  lineaPie: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
});
