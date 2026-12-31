// src/screens/ajustes/PrivacidadScreen.js
// El mismo contenido de docs/privacidad.html. Si cambia uno, cambia el otro.
import React from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import { Colors, Spacing } from '../../utils/theme';

const PARTES = [
  ['Tus datos no salen del celular', 'Lo que registras (cuentas, animales, cultivos, tareas, personas y fotos) se guarda solo en este celular. AgroGranja no tiene servidores, no pide crear una cuenta y no recoge, vende ni comparte información.'],
  ['Copias', 'Una copia se crea únicamente cuando tú la pides. Es un archivo que queda donde tú elijas. Si lo compartes por otra aplicación, se aplica la política de esa aplicación. La copia no está cifrada: guárdala en un lugar de confianza.'],
  ['Permisos', 'La cámara se usa solo cuando decides tomar una foto. La huella o el PIN los revisa Android; la app nunca los ve ni los guarda. Para llamar o escribir por WhatsApp se abre la aplicación correspondiente.'],
  ['Datos de otras personas', 'Si registras trabajadores, proveedores o compradores, tú eres responsable de tener su autorización.'],
  ['Borrar tus datos', 'En Más, Copia y seguridad, puedes borrar la finca completa. Al desinstalar la app también se borra todo.'],
  ['Contacto', 'AgroGranja la desarrolla Juanchiz1. Para preguntas sobre privacidad, escribe en github.com/Juanchiz1/agrogranja-mobile/issues.'],
];

export default function PrivacidadScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      {PARTES.map(([titulo, texto]) => (
        <React.Fragment key={titulo}>
          <Text style={styles.titulo}>{titulo}</Text>
          <Text style={styles.texto}>{texto}</Text>
        </React.Fragment>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  scroll: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  titulo: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.base, marginBottom: 4 },
  texto: { fontSize: 15, lineHeight: 23, color: Colors.textSecondary },
});
