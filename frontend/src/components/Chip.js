import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS } from '../utils/theme';

export default function Chip({ label, selected, onPress, onRemove, style }) {
  return (
    <Pressable
      onPress={onPress ?? onRemove}
      style={[styles.chip, selected && styles.selected, style]}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
    >
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
      {onRemove ? <Ionicons name="close" size={14} color={selected ? COLORS.white : COLORS.primary} style={{ marginLeft: 4 }} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 34,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    marginRight: 8,
    marginBottom: 8,
  },
  selected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  text: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.text },
  textSelected: { color: COLORS.white },
});
