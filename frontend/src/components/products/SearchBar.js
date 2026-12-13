// Barre de recherche + bouton filtres (avec pastille du nombre de filtres actifs).
// Si `onPress` est fourni, la barre agit comme un bouton (page d'accueil -> catalogue).
import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function SearchBar({ value, onChangeText, onPress, onFilterPress, filterCount = 0, autoFocus, style }) {
  const field = onPress ? (
    <Pressable style={styles.field} onPress={onPress} accessibilityRole="search">
      <Ionicons name="search" size={18} color={COLORS.textMuted} />
      <Text style={styles.placeholder}>Rechercher un vêtement…</Text>
    </Pressable>
  ) : (
    <View style={styles.field}>
      <Ionicons name="search" size={18} color={COLORS.textMuted} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder="Rechercher un vêtement…"
        placeholderTextColor={COLORS.placeholder}
        returnKeyType="search"
        autoFocus={autoFocus}
        autoCorrect={false}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8} accessibilityLabel="Effacer">
          <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.row, style]}>
      {field}
      {onFilterPress ? (
        <Pressable style={styles.filterBtn} onPress={onFilterPress} accessibilityLabel="Filtres">
          <Ionicons name="options-outline" size={20} color={COLORS.white} />
          {filterCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{filterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    gap: 10,
  },
  placeholder: { fontFamily: FONTS.regular, fontSize: 13.5, color: COLORS.placeholder },
  input: { flex: 1, minWidth: 0, outlineStyle: 'none', height: '100%', fontFamily: FONTS.regular, fontSize: 13.5, color: COLORS.text },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontFamily: FONTS.semibold, fontSize: 10, color: COLORS.primary },
});
