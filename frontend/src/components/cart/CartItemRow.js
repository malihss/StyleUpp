// Ligne du panier : photo, titre, détails, prix, bouton retirer. Signale les articles indisponibles (Étudiant 4).
// Pas de sélecteur de quantité : chaque annonce est une pièce d'occasion UNIQUE (quantité toujours 1).
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProductImage from '../products/ProductImage';
import { categoryById, colorById, formatPrice } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function CartItemRow({ item, onPress, onRemove, removing = false }) {
  const unavailable = item.available === false;
  const product = { images: item.image ? [item.image] : [], category: item.category, color: item.color };

  return (
    <View style={[styles.card, unavailable && styles.cardUnavailable]}>
      <Pressable style={styles.main} onPress={unavailable ? undefined : onPress} accessibilityRole="button" accessibilityLabel={item.title}>
        <View style={[styles.thumb, unavailable && { opacity: 0.45 }]}>
          <ProductImage product={product} iconSize={28} />
        </View>
        <View style={styles.info}>
          <Text style={[styles.title, unavailable && styles.strike]} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {[categoryById(item.category)?.label, item.size ? `Taille ${item.size}` : null, colorById(item.color)?.label].filter(Boolean).join(' · ')}
          </Text>
          {item.sellerName ? <Text style={styles.meta} numberOfLines={1}>Vendeur : {item.sellerName}</Text> : null}
          {unavailable ? (
            <View style={styles.warn}>
              <Ionicons name="alert-circle" size={14} color={COLORS.error} />
              <Text style={styles.warnText}>{item.message || "Cet article n'est plus disponible."}</Text>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={styles.price}>{formatPrice(item.price)}</Text>
              {item.originalPrice ? (
                <Text style={styles.original} accessibilityLabel={`Prix négocié, au lieu de ${formatPrice(item.originalPrice)}`}>
                  {formatPrice(item.originalPrice)}
                </Text>
              ) : null}
            </View>
          )}
        </View>
      </Pressable>
      <Pressable
        onPress={onRemove}
        disabled={removing}
        hitSlop={8}
        style={[styles.remove, removing && { opacity: 0.4 }]}
        accessibilityRole="button"
        accessibilityLabel={`Retirer ${item.title} du panier`}
      >
        <Ionicons name="trash-outline" size={18} color={COLORS.error} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    marginBottom: 12,
    alignItems: 'center',
  },
  cardUnavailable: { backgroundColor: '#FDF3F3', borderColor: '#F2B8B5' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 78, height: 96, borderRadius: 12, overflow: 'hidden', backgroundColor: '#F2E9EA' },
  info: { flex: 1, marginLeft: 12, paddingRight: 6 },
  title: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  strike: { textDecorationLine: 'line-through', color: COLORS.textMuted },
  meta: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  price: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.primary, marginTop: 6 },
  original: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textMuted, textDecorationLine: 'line-through' },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  warnText: { flex: 1, fontFamily: FONTS.medium, fontSize: 11.5, color: COLORS.error },
  remove: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.errorBg, alignItems: 'center', justifyContent: 'center' },
});
