import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';

// variant : 'primary' (bordeaux plein) | 'outline' (contour) | 'glass' (translucide, sur photo)
export default function AppButton({ title, onPress, loading = false, disabled = false, variant = 'primary', icon, style }) {
  const v = VARIANTS[variant] ?? VARIANTS.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        v.container,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.text.color} />
      ) : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={18} color={v.text.color} style={{ marginRight: 8 }} /> : null}
          <Text style={[styles.text, v.text]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const VARIANTS = {
  primary: { container: { backgroundColor: COLORS.primary, ...SHADOW }, text: { color: COLORS.white } },
  outline: {
    container: { borderWidth: 1.5, borderColor: COLORS.primary, backgroundColor: 'transparent' },
    text: { color: COLORS.primary },
  },
  glass: {
    container: { backgroundColor: 'rgba(255,255,255,0.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
    text: { color: COLORS.white },
  },
};

const styles = StyleSheet.create({
  base: { height: 54, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  row: { flexDirection: 'row', alignItems: 'center' },
  disabled: { opacity: 0.6 },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  text: { fontFamily: FONTS.semibold, fontSize: 15 },
});
