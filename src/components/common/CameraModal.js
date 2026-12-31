// src/components/common/CameraModal.js
import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { guardarFotoLocal } from '../../utils/archivos';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';

// Calidad media: se ve bien en el celular y la copia de seguridad no pesa tanto
const OPCIONES = { mediaTypes: ['images'], quality: 0.5 };

export const CameraButton = ({ onPhotoSelected, currentPhoto: preview, label = 'Agregar foto', style }) => {
  const recibir = async (resultado) => {
    if (resultado.canceled || !resultado.assets?.[0]) return;
    try { onPhotoSelected(await guardarFotoLocal(resultado.assets[0].uri)); } catch (e) {
      console.warn('[foto]', e.message);
      Alert.alert('No se pudo guardar la foto', 'Revisa que el celular tenga espacio.');
    }
  };

  const tomarFoto = async () => {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) { Alert.alert('Sin permiso', 'Activa la cámara para AgroGranja en los ajustes del celular.'); return; }
    recibir(await ImagePicker.launchCameraAsync(OPCIONES));
  };

  // El selector de Android no necesita permiso: la app solo recibe la foto elegida
  const elegirFoto = async () => recibir(await ImagePicker.launchImageLibraryAsync(OPCIONES));

  // Alert en Android muestra máximo tres botones; tocar afuera cancela
  const showOptions = () => Alert.alert('Foto', undefined, [
    preview ? { text: 'Quitar', style: 'destructive', onPress: () => onPhotoSelected(null) } : { text: 'Cancelar', style: 'cancel' },
    { text: 'Galería', onPress: elegirFoto },
    { text: 'Cámara', onPress: tomarFoto },
  ], { cancelable: true });

  if (preview) {
    return (
      <View style={[styles.previewContainer, style]}>
        <Image source={{ uri: preview }} style={styles.preview} resizeMode="cover" />
        <TouchableOpacity style={styles.changeBtn} onPress={showOptions}>
          <Ionicons name="camera" size={18} color={Colors.white} />
          <Text style={styles.changeBtnText}>Cambiar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <TouchableOpacity style={[styles.addPhotoBtn, style]} onPress={showOptions} activeOpacity={0.8}>
      <Ionicons name="camera-outline" size={26} color={Colors.secondary} />
      <Text style={styles.addPhotoText}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  addPhotoBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: Colors.secondary + '60',
    borderStyle: 'dashed',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.secondary + '08',
    marginBottom: Spacing.md,
  },
  addPhotoText: {
    fontSize: 14,
    color: Colors.secondary,
    fontWeight: '600',
  },
  previewContainer: {
    position: 'relative',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...Shadows.small,
  },
  preview: {
    width: '100%',
    height: 200,
  },
  changeBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  changeBtnText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
});
