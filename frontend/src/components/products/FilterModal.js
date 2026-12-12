// Fenêtre de filtres (catégorie, taille, couleur, prix, tri) qui monte du bas de l'écran.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Chip from '../Chip';
import ColorDot from './ColorDot';
import AppButton from '../AppButton';
import { CATEGORIES, COLORS_LIST, EMPTY_FILTERS, SIZES, SORTS } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export default function FilterModal({ visible, initial, onApply, onClose }) {
  const insets = useSafeAreaInsets();
  const [f, setF] = useState(initial);

  useEffect(() => {
    if (visible) setF(initial);
  }, [visible, initial]);

  const set = (patch) => setF((prev) => ({ ...prev, ...patch }));
  const priceError =
    f.minPrice !== '' && f.maxPrice !== '' && Number(f.minPrice) > Number(f.maxPrice)
      ? 'Le prix minimum doit être inférieur au maximum.'
      : '';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Filtres</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
            <Ionicons name="close" size={24} color={COLORS.text} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
          <Text style={styles.section}>Trier par</Text>
          <View style={styles.wrap}>
            {SORTS.map((s) => (
              <Chip key={s.id} label={s.label} selected={f.sort === s.id} onPress={() => set({ sort: s.id })} />
            ))}
          </View>

          <Text style={styles.section}>Catégorie</Text>
          <View style={styles.wrap}>
            {CATEGORIES.map((c) => (
              <Chip
                key={c.id}
                label={c.label}
                selected={f.category === c.id}
                onPress={() => set({ category: f.category === c.id ? null : c.id })}
              />
            ))}
          </View>

          <Text style={styles.section}>Taille</Text>
          <View style={styles.wrap}>
            {SIZES.map((s) => (
              <Chip key={s} label={s} selected={f.sizes.includes(s)} onPress={() => set({ sizes: toggle(f.sizes, s) })} />
            ))}
          </View>

          <Text style={styles.section}>Couleur</Text>
          <View style={styles.wrap}>
            {COLORS_LIST.map((c) => (
              <ColorDot key={c.id} color={c} selected={f.colors.includes(c.id)} onPress={() => set({ colors: toggle(f.colors, c.id) })} />
            ))}
          </View>

          <Text style={styles.section}>Prix (DH)</Text>
          <View style={styles.priceRow}>
            <TextInput
              style={styles.priceInput}
              placeholder="Min"
              placeholderTextColor={COLORS.placeholder}
              keyboardType="numeric"
              value={f.minPrice}
              onChangeText={(v) => set({ minPrice: v.replace(/[^0-9]/g, '') })}
            />
            <Text style={styles.dash}>—</Text>
            <TextInput
              style={styles.priceInput}
              placeholder="Max"
              placeholderTextColor={COLORS.placeholder}
              keyboardType="numeric"
              value={f.maxPrice}
              onChangeText={(v) => set({ maxPrice: v.replace(/[^0-9]/g, '') })}
            />
          </View>
          {priceError ? <Text style={styles.error}>{priceError}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          <AppButton title="Réinitialiser" variant="outline" onPress={() => setF(EMPTY_FILTERS)} style={{ flex: 1 }} />
          <AppButton title="Appliquer" onPress={() => onApply(f)} disabled={!!priceError} style={{ flex: 1.4 }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(31,20,22,0.45)' },
  sheet: {
    maxHeight: '86%',
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  handle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: COLORS.border, marginBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { fontFamily: FONTS.title, fontSize: 20, color: COLORS.text },
  section: { fontFamily: FONTS.semibold, fontSize: 13.5, color: COLORS.text, marginTop: 16, marginBottom: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  priceRow: { flexDirection: 'row', alignItems: 'center' },
  priceInput: {
    flex: 1,
    outlineStyle: 'none',
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.input,
    paddingHorizontal: 16,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.text,
  },
  dash: { marginHorizontal: 12, color: COLORS.textMuted },
  error: { fontFamily: FONTS.regular, color: COLORS.error, fontSize: 12, marginTop: 6 },
  footer: { flexDirection: 'row', gap: 12, paddingTop: 14 },
});
