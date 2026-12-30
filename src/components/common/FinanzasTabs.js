// src/components/common/FinanzasTabs.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors } from '../../utils/theme';

const SECCIONES = ['Gastos', 'Ingresos', 'Cosechas', 'Reportes'];

// Solo aparece dentro del tab Finanzas; desde "Más" las mismas pantallas usan
// otras rutas (IngresosMas, CosechasMas...) y tienen botón de volver.
export const FinanzasTabs = () => {
  const navigation = useNavigation();
  const { name } = useRoute();
  if (!SECCIONES.includes(name)) return null;

  return (
    <View style={styles.barra}>
      {SECCIONES.map(seccion => {
        const activa = seccion === name;
        return (
          <TouchableOpacity key={seccion} style={[styles.tab, activa && styles.tabActiva]}
            accessibilityRole="tab" accessibilityState={{ selected: activa }}
            onPress={() => !activa && navigation.replace(seccion)}>
            <Text style={[styles.txt, activa && styles.txtActivo]}>{seccion}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', backgroundColor: Colors.primary, paddingHorizontal: 8 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabActiva: { borderBottomColor: Colors.positivoOscuro },
  txt: { fontSize: 14, fontWeight: '600', color: Colors.secondaryLight },
  txtActivo: { color: Colors.white, fontWeight: '700' },
});
