// Carte de l'historique des commandes (Étudiant 4).
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProductImage from '../products/ProductImage';
import StatusBadge from './StatusBadge';
import { formatPrice } from '../../utils/catalog';
import { formatOrderDate } from '../../utils/orderUtils';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function OrderCard({ order, onPress }) {
  const preview = order.items.slice(0, 3);
  const extra = Math.max(0, order.items.length - 3);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]} accessibilityRole="button" accessibilityLabel={`Commande ${order.orderNumber}`}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.number}>{order.orderNumber}</Text>
          <Text style={styles.date}>{formatOrderDate(order.createdAt)}</Text>
        </View>
        <StatusBadge status={order.status} />
      </View>
      <View style={styles.mid}>
        <View style={styles.thumbs}>
          {preview.map((l, i) => (
            <View key={l.productId} style={[styles.thumb, i > 0 && { marginLeft: -14 }]}>
              <ProductImage product={{ images: l.image ? [l.image] : [], category: l.category, color: l.color }} iconSize={20} />
            </View>
          ))}
          {extra > 0 ? (
            <View style={[styles.thumb, styles.more, { marginLeft: -14 }]}>
              <Text style={styles.moreText}>+{extra}</Text>
            </View>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.count}>{order.itemCount} article{order.itemCount > 1 ? 's' : ''}</Text>
          <Text style={styles.total}>{formatPrice(order.total)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} style={{ marginLeft: 8 }} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, padding: 14, marginBottom: 12 },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  number: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  date: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  mid: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  thumbs: { flex: 1, flexDirection: 'row' },
  thumb: { width: 46, height: 56, borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: COLORS.surface, backgroundColor: '#F2E9EA' },
  more: { backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.white },
  count: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted },
  total: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.primary },
});
