// Carte produit de la grille du catalogue.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProductImage from './ProductImage';
import { formatPrice } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function ProductCard({ product, onPress, onFavoritePress, isFavorite = false, isMine = false, style }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }, style]}>
      <View style={styles.imageWrap}>
        <ProductImage product={product} />
        {product.sold ? (
          <View style={[styles.badge, { backgroundColor: COLORS.text }]}>
            <Text style={styles.badgeText}>Vendu</Text>
          </View>
        ) : isMine ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Mon annonce</Text>
          </View>
        ) : null}
        {onFavoritePress ? (
          <Pressable style={styles.heart} onPress={onFavoritePress} hitSlop={8} accessibilityLabel="Ajouter aux favoris">
            <Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={17} color={COLORS.primary} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {product.title}
        </Text>
        <View style={styles.row}>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>
          <Text style={styles.size}>{product.size}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, overflow: 'hidden' },
  imageWrap: { aspectRatio: 3 / 4, backgroundColor: '#F2E9EA' },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontFamily: FONTS.medium, fontSize: 10, color: COLORS.white },
  info: { paddingHorizontal: 10, paddingVertical: 9 },
  title: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.text },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  price: { fontFamily: FONTS.semibold, fontSize: 13.5, color: COLORS.primary },
  size: {
    fontFamily: FONTS.medium,
    fontSize: 10.5,
    color: COLORS.textMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
});
