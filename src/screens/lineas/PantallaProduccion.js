// src/screens/lineas/PantallaProduccion.js
// Lo común de leche, huevos y cerdos: cifras, gráfica de dos semanas y registros.
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Cifras } from '../../components/common/Detalle';
import { EmptyState } from '../../components/common';
import { Linea } from '../../components/common/Graficos';
import { formatDate } from '../../utils/fechas';
import { BorderRadius, Colors, Shadows, Spacing } from '../../utils/theme';

// sinAnimales: { title, subtitle, actionLabel, action } cuando todavía no hay a quién registrarle
export const PantallaProduccion = ({ cifras, grafica, sinAnimales, children }) => (
  <ScrollView style={styles.pantalla} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
    {sinAnimales ? <EmptyState {...sinAnimales} /> : (
      <>
        <Cifras cifras={cifras} />
        {grafica?.dias.length > 1 && (
          <View style={styles.grafica}>
            <Text style={styles.titulo}>{grafica.titulo}</Text>
            <Linea datos={grafica.dias.map(d => ({ etiqueta: formatDate(d.fecha).slice(0, 5), valor: d.valor }))} unidad={grafica.unidad} />
          </View>
        )}
        <View style={{ marginTop: Spacing.lg }}>{children}</View>
      </>
    )}
  </ScrollView>
);

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, padding: Spacing.base, paddingBottom: Spacing.xxxl },
  grafica: { marginTop: Spacing.lg, padding: Spacing.base, backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, ...Shadows.small },
  titulo: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.sm },
});
