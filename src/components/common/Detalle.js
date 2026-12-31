// src/components/common/Detalle.js
// Piezas de las pantallas de detalle: encabezado, pestañas, datos, cifras e historiales.
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Icono } from './Icono';
import { formatCurrency } from '../../utils/numeros';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

export const Etiqueta = ({ texto, color = Colors.primary }) => (
  <View style={[styles.etiqueta, { backgroundColor: `${color}1A` }]}><Text style={[styles.etiquetaTxt, { color }]}>{texto}</Text></View>
);

export const Encabezado = ({ foto, icono, titulo, detalle, etiqueta, children }) => (
  <View>
    {foto ? <Image source={{ uri: foto }} style={styles.foto} resizeMode="cover" /> : null}
    <View style={styles.encabezado}>
      {!foto && <View style={styles.encIcono}><Icono name={icono} size={40} /></View>}
      <View style={{ flex: 1 }}>
        <Text style={styles.encTitulo}>{titulo}</Text>
        {detalle ? <Text style={styles.encDetalle}>{detalle}</Text> : null}
      </View>
      {etiqueta ? <Etiqueta {...etiqueta} /> : null}
    </View>
    {children}
  </View>
);

// pestanas: [['clave', 'Texto']]
export const Pestanas = ({ pestanas, value, onChange }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pestanas} contentContainerStyle={styles.pestanasFila}>
    {pestanas.map(([clave, texto]) => (
      <TouchableOpacity key={clave} style={[styles.pestana, value === clave && styles.pestanaActiva]} onPress={() => onChange(clave)}
        accessibilityRole="tab" accessibilityState={{ selected: value === clave }}>
        <Text style={[styles.pestanaTxt, value === clave && { color: Colors.secondary }]}>{texto}</Text>
      </TouchableOpacity>
    ))}
  </ScrollView>
);

// datos: [['Nombre', valor]]. Los que no tienen valor no se muestran
export const Datos = ({ datos, style }) => {
  const visibles = datos.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== '—');
  if (!visibles.length) return null;
  return (
    <View style={[styles.tarjeta, style]}>
      {visibles.map(([nombre, valor, color], i) => (
        <View key={nombre} style={[styles.dato, i > 0 && styles.borde]}>
          <Text style={styles.datoNombre}>{nombre}</Text><Text style={[styles.datoValor, color && { color }]}>{valor}</Text>
        </View>
      ))}
    </View>
  );
};

// cifras: [['Texto', valor, alTocar]]
export const Cifras = ({ cifras }) => (
  <View style={styles.cifras}>
    {cifras.map(([texto, valor, onPress]) => {
      const Caja = onPress ? TouchableOpacity : View;
      return (
        <Caja key={texto} style={styles.cifra} onPress={onPress}>
          <Text style={styles.cifraValor} numberOfLines={1} adjustsFontSizeToFit>{valor}</Text>
          <Text style={styles.cifraTxt}>{texto}</Text>
        </Caja>
      );
    })}
  </View>
);

// Tarjeta oscura con lo que quedó, lo que entró y lo que salió
export const Balance = ({ titulo, entro, salio, nota, onPress }) => {
  const queda = entro - salio;
  const Caja = onPress ? TouchableOpacity : View;
  return (
    <Caja style={styles.balance} onPress={onPress} activeOpacity={0.9}>
      <Text style={styles.balanceTxt}>{titulo}</Text>
      <Text style={[styles.balanceValor, queda < 0 && { color: Colors.negativoOscuro }]} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(Math.abs(queda))}</Text>
      {nota ? <Text style={styles.balanceTxt}>{nota}</Text> : null}
      <View style={styles.balanceFila}>
        {[['Entró', entro, Colors.positivoOscuro], ['Salió', salio, Colors.negativoOscuro]].map(([texto, valor, color]) => (
          <View key={texto} style={{ flex: 1 }}><Text style={styles.balanceTxt}>{texto}</Text><Text style={[styles.balanceMonto, { color }]}>{formatCurrency(valor)}</Text></View>
        ))}
      </View>
    </Caja>
  );
};

// Título, botón para agregar, formulario que se abre y la lista.
// formulario: (cerrar) => elemento. abierto: para llegar con el formulario ya desplegado
export const Registros = ({ titulo, vacio, formulario, abierto = false, items, children }) => {
  const [ver, setVer] = useState(abierto);
  return (
    <View>
      <View style={styles.registrosTop}>
        <Text style={styles.titulo}>{titulo}</Text>
        {formulario && (
          <TouchableOpacity style={styles.agregar} onPress={() => setVer(v => !v)} accessibilityLabel={ver ? 'Cerrar formulario' : `Agregar en ${titulo.toLowerCase()}`}>
            <Ionicons name={ver ? 'close' : 'add'} size={22} color={Colors.white} />
          </TouchableOpacity>
        )}
      </View>
      {ver && formulario ? <View style={styles.formulario}>{formulario(() => setVer(false))}</View> : null}
      {items.length ? <View style={styles.tarjeta}>{items.map((x, i) => <View key={x.id} style={i > 0 && styles.borde}>{children(x)}</View>)}</View>
        : !ver && vacio ? <Text style={styles.vacio}>{vacio}</Text> : null}
    </View>
  );
};

export const Fila = ({ icono, titulo, detalle, nota, valor, color, onPress, onBorrar, children }) => {
  const Caja = onPress ? TouchableOpacity : View;
  return (
    <Caja style={styles.fila} onPress={onPress} activeOpacity={0.7}>
      {icono ? <Icono name={icono} size={28} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.filaTitulo}>{titulo}</Text>
        {detalle ? <Text style={styles.filaDetalle}>{detalle}</Text> : null}
        {nota ? <Text style={styles.filaNota}>{nota}</Text> : null}
        {children}
      </View>
      {valor ? <Text style={[styles.filaValor, color && { color }]}>{valor}</Text> : null}
      {onBorrar && (
        <TouchableOpacity style={styles.borrar} onPress={onBorrar} accessibilityLabel={`Borrar ${titulo}`}><Ionicons name="trash-outline" size={19} color={Colors.textMuted} /></TouchableOpacity>
      )}
    </Caja>
  );
};

export const Pares = ({ children }) => <View style={styles.pares}>{children}</View>;

const styles = StyleSheet.create({
  etiqueta: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: BorderRadius.sm, alignSelf: 'flex-start' },
  etiquetaTxt: { fontSize: 13, fontWeight: '700' },
  foto: { width: '100%', height: 200 },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.base, backgroundColor: Colors.surface },
  encIcono: { width: 60, height: 60, borderRadius: BorderRadius.lg, backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  encTitulo: { fontSize: 20, lineHeight: 25, fontWeight: '800', color: Colors.textPrimary },
  encDetalle: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  pestanas: { flexGrow: 0, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pestanasFila: { paddingHorizontal: Spacing.sm },
  pestana: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  pestanaActiva: { borderBottomColor: Colors.secondary },
  pestanaTxt: { fontSize: 14, fontWeight: '700', color: Colors.textMuted },
  tarjeta: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing.base, ...Shadows.small },
  borde: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  dato: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 48, paddingVertical: 8 },
  datoNombre: { fontSize: 14, color: Colors.textSecondary },
  datoValor: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: Colors.textPrimary, textAlign: 'right' },
  cifras: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  cifra: { flexGrow: 1, flexBasis: '42%', margin: 5, padding: Spacing.md, borderRadius: BorderRadius.lg, backgroundColor: Colors.surface, ...Shadows.small },
  cifraValor: { fontSize: 19, fontWeight: '800', color: Colors.textPrimary },
  cifraTxt: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  balance: { backgroundColor: Colors.primary, borderRadius: BorderRadius.lg, padding: Spacing.lg },
  balanceTxt: { fontSize: 14, color: Colors.secondaryLight },
  balanceValor: { fontSize: 34, fontWeight: '800', color: Colors.white, marginTop: 2 },
  balanceFila: { flexDirection: 'row', marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.16)' },
  balanceMonto: { fontSize: 17, fontWeight: '700', marginTop: 2 },
  registrosTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: Spacing.sm },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  agregar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
  formulario: { padding: Spacing.base, marginBottom: Spacing.md, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  vacio: { fontSize: 14, lineHeight: 20, color: Colors.textMuted, textAlign: 'center', padding: Spacing.lg },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 10 },
  filaTitulo: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  filaDetalle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  filaNota: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  filaValor: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  borrar: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 },
  pares: { flexDirection: 'row', gap: 10 },
});
