// Carte d'aperçu d'une tenue créée par l'utilisateur (Étudiant 3).
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProductImage from '../products/ProductImage';
import { formatPrice } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function OutfitCard({ outfit, onPress, onEdit, onDelete }) {
  const products = outfit.products || [];
  const preview = products.slice(0, 3);
  const extraCount = Math.max(0, products.length - 3);
  const pieceLabel = `${products.length} vêtement${products.length > 1 ? 's' : ''}`;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}>
      <View style={styles.collage}>
        {preview.length > 0 ? (
          preview.map((product, index) => (
            <View key={product.id} style={[styles.thumb, index > 0 && styles.thumbSpacer]}>
              <ProductImage product={product} iconSize={28} />
              {index === 2 && extraCount > 0 ? (
                <View style={styles.moreOverlay}>
                  <Text style={styles.moreText}>+{extraCount}</Text>
                </View>
              ) : null}
            </View>
          ))
        ) : (
          <View style={styles.emptyPreview}>
            <Ionicons name="sparkles-outline" size={26} color={COLORS.textMuted} />
          </View>
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {outfit.name}
            </Text>
            {outfit.description ? (
              <Text style={styles.desc} numberOfLines={2}>
                {outfit.description}
              </Text>
            ) : null}
          </View>
          <View style={styles.actions}>
            {onEdit ? (
              <Pressable
                style={styles.iconBtn}
                onPress={onEdit}
                hitSlop={6}
                accessibilityLabel={`Modifier la tenue ${outfit.name}`}
              >
                <Ionicons name="create-outline" size={17} color={COLORS.primary} />
              </Pressable>
            ) : null}
            {onDelete ? (
              <Pressable
                style={[styles.iconBtn, { backgroundColor: COLORS.errorBg }]}
                onPress={onDelete}
                hitSlop={6}
                accessibilityLabel={`Supprimer la tenue ${outfit.name}`}
              >
                <Ionicons name="trash-outline" size={17} color={COLORS.error} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.badge}>
            <Ionicons name="shirt-outline" size={12} color={COLORS.primary} />
            <Text style={styles.badgeText}>{pieceLabel}</Text>
          </View>
          <Text style={styles.price}>{formatPrice(outfit.totalPrice)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  collage: {
    flexDirection: 'row',
    height: 112,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F5ECED',
  },
  thumb: {
    flex: 1,
    backgroundColor: '#F2E9EA',
  },
  thumbSpacer: {
    borderLeftWidth: 2,
    borderLeftColor: COLORS.surface,
  },
  moreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(31, 20, 22, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    fontFamily: FONTS.semibold,
    fontSize: 16,
    color: COLORS.white,
  },
  emptyPreview: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    marginTop: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  name: {
    fontFamily: FONTS.title,
    fontSize: 17,
    color: COLORS.text,
  },
  desc: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 3,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F5ECED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3EAEB',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F5ECED',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  price: {
    fontFamily: FONTS.semibold,
    fontSize: 14.5,
    color: COLORS.primary,
  },
});
