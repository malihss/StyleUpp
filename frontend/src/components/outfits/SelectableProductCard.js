// Carte vêtement sélectionnable pour le créateur de tenues (Étudiant 3).
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProductImage from '../products/ProductImage';
import { categoryById, formatPrice } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function SelectableProductCard({ product, selected = false, isFavorite = false, onToggle, style }) {
  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && { opacity: 0.9 },
        style,
      ]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${product.title}, ${selected ? 'sélectionné' : 'non sélectionné'}`}
    >
      <View style={styles.imageWrap}>
        <ProductImage product={product} />
        {isFavorite ? (
          <View style={styles.favBadge}>
            <Ionicons name="heart" size={12} color={COLORS.primary} />
          </View>
        ) : null}
        <View style={[styles.checkCircle, selected && styles.checkCircleActive]}>
          {selected ? <Ionicons name="checkmark" size={15} color={COLORS.white} /> : null}
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {product.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {categoryById(product.category)?.label} · {product.size}
        </Text>
        <Text style={styles.price}>{formatPrice(product.price)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF9FA',
  },
  imageWrap: {
    aspectRatio: 3 / 4,
    backgroundColor: '#F2E9EA',
  },
  favBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: COLORS.white,
    backgroundColor: 'rgba(31, 20, 22, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.white,
  },
  info: {
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  title: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.text,
  },
  meta: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  price: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    color: COLORS.primary,
    marginTop: 4,
  },
});
