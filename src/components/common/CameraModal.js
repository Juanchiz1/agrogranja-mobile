// src/components/common/CameraModal.js
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, Image, StyleSheet,
  Alert, ActionSheetIOS, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';

const PHOTO_DIR = FileSystem.documentDirectory + 'fotos/';

const ensurePhotoDir = async () => {
  const info = await FileSystem.getInfoAsync(PHOTO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
  }
};

export const savePhotoLocally = async (uri) => {
  await ensurePhotoDir();
  const filename = `foto_${Date.now()}.jpg`;
  const dest = PHOTO_DIR + filename;
  await FileSystem.copyAsync({ from: uri, to: dest });
  return dest;
};

export const CameraButton = ({ onPhotoSelected, currentPhoto, label = 'Agregar foto', style }) => {
  const [preview, setPreview] = useState(currentPhoto || null);

  const requestPermission = async (type) => {
    if (type === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      return status === 'granted';
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      return status === 'granted';
    }
  };

  const pickFromGallery = async () => {
    const ok = await requestPermission('gallery');
    if (!ok) {
      Alert.alert('Permiso denegado', 'Se necesita acceso a la galería para seleccionar fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]) {
      const localPath = await savePhotoLocally(result.assets[0].uri);
      setPreview(localPath);
      onPhotoSelected?.(localPath);
    }
  };

  const takePhoto = async () => {
    const ok = await requestPermission('camera');
    if (!ok) {
      Alert.alert('Permiso denegado', 'Se necesita acceso a la cámara para tomar fotos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]) {
      const localPath = await savePhotoLocally(result.assets[0].uri);
      setPreview(localPath);
      onPhotoSelected?.(localPath);
    }
  };

  const showOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancelar', 'Tomar foto', 'Elegir de la galería', preview ? 'Quitar foto' : null].filter(Boolean),
          cancelButtonIndex: 0,
          destructiveButtonIndex: preview ? 3 : undefined,
        },
        (idx) => {
          if (idx === 1) takePhoto();
          else if (idx === 2) pickFromGallery();
          else if (idx === 3 && preview) removePhoto();
        }
      );
    } else {
      // Android: show simple alert
      const options = ['Tomar foto', 'Elegir de galería'];
      if (preview) options.push('Quitar foto');
      Alert.alert('Foto', 'Selecciona una opción', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Tomar foto', onPress: takePhoto },
        { text: 'Galería', onPress: pickFromGallery },
        ...(preview ? [{ text: 'Quitar foto', style: 'destructive', onPress: removePhoto }] : []),
      ]);
    }
  };

  const removePhoto = () => {
    setPreview(null);
    onPhotoSelected?.(null);
  };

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
    paddingVertical: Spacing.xl,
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
