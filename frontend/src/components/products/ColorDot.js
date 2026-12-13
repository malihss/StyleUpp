import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../utils/theme';

export default function ColorDot({ color, selected, onPress, size = 34 }) {
  const light = color.hex === '#F4F1EC' || color.hex === '#D8C3A5';
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={color.label}
      accessibilityState={{ selected: !!selected }}
      style={[styles.ring, { width: size + 8, height: size + 8, borderRadius: (size + 8) / 2 }, selected && styles.ringActive]}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color.hex,
          borderWidth: light ? 1 : 0,
          borderColor: COLORS.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected ? <Ionicons name="checkmark" size={16} color={light ? COLORS.text : COLORS.white} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent', marginRight: 6, marginBottom: 6 },
  ringActive: { borderColor: COLORS.primary },
});
