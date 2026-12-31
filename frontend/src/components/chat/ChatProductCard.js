// Petite carte d'article affichée sous une réponse de l'assistant (défilement horizontal).
// Reçoit un produit « visuel » de smartAssistantService : { id, title, price, image, category, size, color }.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ProductImage from '../products/ProductImage';
import { formatPrice } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function ChatProductCard({ product, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${product.title}, ${formatPrice(product.price)}`}
    >
      <View style={styles.imageBox}>
        <ProductImage product={product} uri={product.image} iconSize={30} />
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {product.title}
        </Text>
        <Text style={styles.price}>{formatPrice(product.price)}</Text>
        {product.size ? <Text style={styles.meta}>Taille {product.size}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { width: 140, backgroundColor: COLORS.surface, borderRadius: RADIUS.md, overflow: 'hidden', marginRight: 10 },
  imageBox: { width: '100%', height: 150, backgroundColor: '#F2E9EA' },
  info: { padding: 8 },
  title: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.text, minHeight: 30 },
  price: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary, marginTop: 4 },
  meta: { fontFamily: FONTS.regular, fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
});
