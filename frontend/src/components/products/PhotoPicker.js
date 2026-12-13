// Sélection des photos d'une annonce (galerie ou appareil photo), jusqu'à MAX_PHOTOS.
// Chaque photo est soit une URL déjà en ligne (string), soit { uri, base64, mimeType } (nouvelle photo).
import React from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import ProductImage from './ProductImage';
import { MAX_PHOTOS } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

const PICK_OPTIONS = { mediaTypes: ['images'], quality: 0.5, base64: true, allowsEditing: true, aspect: [3, 4] };

const toPhoto = (asset) => ({ uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType || 'image/jpeg' });

export default function PhotoPicker({ photos, onChange, error }) {
  const remaining = MAX_PHOTOS - photos.length;

  const fromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('Permission refusée', "Autorisez l'accès à vos photos dans les réglages.");
    const result = await ImagePicker.launchImageLibraryAsync(PICK_OPTIONS);
    if (!result.canceled) onChange([...photos, ...result.assets.map(toPhoto)].slice(0, MAX_PHOTOS));
  };

  const fromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return Alert.alert('Permission refusée', "Autorisez l'accès à l'appareil photo dans les réglages.");
    const result = await ImagePicker.launchCameraAsync(PICK_OPTIONS);
    if (!result.canceled) onChange([...photos, toPhoto(result.assets[0])].slice(0, MAX_PHOTOS));
  };

  const addPhoto = () => {
    if (Platform.OS === 'web') return fromLibrary();
    if (Platform.OS === 'ios') {
      return ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Annuler', 'Prendre une photo', 'Choisir dans la galerie'], cancelButtonIndex: 0 },
        (i) => (i === 1 ? fromCamera() : i === 2 ? fromLibrary() : null)
      );
    }
    Alert.alert('Ajouter une photo', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Appareil photo', onPress: fromCamera },
      { text: 'Galerie', onPress: fromLibrary },
    ]);
  };

  const remove = (index) => onChange(photos.filter((_, i) => i !== index));

  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>
        Photos <Text style={styles.hint}>({photos.length}/{MAX_PHOTOS}) · la 1re est la photo principale</Text>
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {photos.map((p, i) => (
          <View key={`${typeof p === 'string' ? p : p.uri}-${i}`} style={styles.tile}>
            <ProductImage uri={typeof p === 'string' ? p : p.uri} />
            {i === 0 ? (
              <View style={styles.mainBadge}>
                <Text style={styles.mainText}>Principale</Text>
              </View>
            ) : null}
            <Pressable style={styles.remove} onPress={() => remove(i)} hitSlop={6} accessibilityLabel="Retirer la photo">
              <Ionicons name="close" size={14} color={COLORS.white} />
            </Pressable>
          </View>
        ))}
        {remaining > 0 ? (
          <Pressable style={[styles.tile, styles.add, error && { borderColor: COLORS.error }]} onPress={addPhoto}>
            <Ionicons name="camera-outline" size={26} color={COLORS.primary} />
            <Text style={styles.addText}>Ajouter</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.text, marginBottom: 8 },
  hint: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted },
  tile: { width: 92, height: 122, borderRadius: RADIUS.md, overflow: 'hidden', backgroundColor: COLORS.input },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.primaryLight,
    backgroundColor: COLORS.surface,
  },
  addText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.primary, marginTop: 4 },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(31,20,22,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(107,20,40,0.85)',
    paddingVertical: 3,
    alignItems: 'center',
  },
  mainText: { fontFamily: FONTS.medium, fontSize: 10, color: COLORS.white },
  error: { fontFamily: FONTS.regular, color: COLORS.error, fontSize: 12, marginTop: 6, marginLeft: 4 },
});
