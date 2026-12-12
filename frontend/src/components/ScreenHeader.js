// En-tête simple : bouton retour rond + titre serif bordeaux + action optionnelle à droite.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../utils/theme';

export function RoundButton({ icon, onPress, label, color = COLORS.text, style }) {
  return (
    <Pressable onPress={onPress} style={[styles.round, style]} hitSlop={8} accessibilityLabel={label}>
      <Ionicons name={icon} size={20} color={color} />
    </Pressable>
  );
}

export default function ScreenHeader({ title, onBack, right }) {
  return (
    <SafeAreaView edges={['top']} style={styles.header}>
      {onBack ? <RoundButton icon="chevron-back" onPress={onBack} label="Retour" /> : <View style={styles.spacer} />}
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {right ?? <View style={styles.spacer} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
    backgroundColor: COLORS.background,
  },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  spacer: { width: 40 },
  title: { flex: 1, textAlign: 'center', fontFamily: FONTS.title, fontSize: 18, color: COLORS.primary, marginTop: 6, marginHorizontal: 8 },
});
