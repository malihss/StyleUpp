// Récapitulatif des montants : sous-total, livraison, total (Étudiant 4).
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatPrice } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function PriceSummary({ subtotal, shipping, total, itemCount, missingForFreeShipping = 0, style }) {
  return (
    <View style={[styles.card, style]}>
      <Row label={`Sous-total (${itemCount} article${itemCount > 1 ? 's' : ''})`} value={formatPrice(subtotal)} />
      <Row label="Livraison" value={shipping === 0 ? 'Offerte' : formatPrice(shipping)} valueStyle={shipping === 0 && { color: '#1F6B3A' }} />
      {missingForFreeShipping > 0 ? (
        <Text style={styles.hint}>Plus que {formatPrice(missingForFreeShipping)} pour profiter de la livraison offerte.</Text>
      ) : null}
      <View style={styles.sep} />
      <Row label="Total" value={formatPrice(total)} big />
    </View>
  );
}

function Row({ label, value, big, valueStyle }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, big && styles.bigLabel]}>{label}</Text>
      <Text style={[styles.value, big && styles.bigValue, valueStyle]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  label: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textMuted },
  value: { fontFamily: FONTS.medium, fontSize: 13.5, color: COLORS.text },
  bigLabel: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.text },
  bigValue: { fontFamily: FONTS.semibold, fontSize: 18, color: COLORS.primary },
  sep: { height: 1, backgroundColor: COLORS.border, marginVertical: 8 },
  hint: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.primary, marginTop: 4, marginBottom: 2 },
});
