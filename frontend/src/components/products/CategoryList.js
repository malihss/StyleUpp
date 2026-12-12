// Rangée horizontale de catégories (icône ronde + libellé), comme sur les maquettes.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import CategoryIcon from './CategoryIcon';
import { CATEGORIES } from '../../utils/catalog';
import { COLORS, FONTS } from '../../utils/theme';

export default function CategoryList({ selected, onSelect, contentStyle }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.row, contentStyle]}>
      {CATEGORIES.map((c) => {
        const active = selected === c.id;
        return (
          <Pressable
            key={c.id}
            style={styles.item}
            onPress={() => onSelect(active ? null : c.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <View style={[styles.circle, active && styles.circleActive]}>
              <CategoryIcon category={c.id} size={26} color={active ? COLORS.white : COLORS.primary} />
            </View>
            <Text style={[styles.label, active && { color: COLORS.primary, fontFamily: FONTS.semibold }]}>{c.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 18, gap: 14 },
  item: { alignItems: 'center', width: 66 },
  circle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  label: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.text, marginTop: 6 },
});
