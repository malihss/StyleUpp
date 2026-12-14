// Pastille colorée du statut d'une commande (Étudiant 4).
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { statusMeta } from '../../utils/orderUtils';
import { FONTS, RADIUS } from '../../utils/theme';

export const STATUS_COLORS = {
  pending: { bg: '#FFF3DC', fg: '#8A5A00' },
  confirmed: { bg: '#E3EEFB', fg: '#1F4E8C' },
  shipped: { bg: '#EBE4F7', fg: '#5B3D9E' },
  delivered: { bg: '#E1F3E6', fg: '#1F6B3A' },
  cancelled: { bg: '#FBE7E8', fg: '#B3261E' },
};

export default function StatusBadge({ status, style }) {
  const meta = statusMeta(status);
  const c = STATUS_COLORS[status] || STATUS_COLORS.pending;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }, style]} accessibilityLabel={`Statut : ${meta.label}`}>
      <Ionicons name={meta.icon} size={13} color={c.fg} />
      <Text style={[styles.text, { color: c.fg }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4, gap: 5 },
  text: { fontFamily: FONTS.semibold, fontSize: 11.5 },
});
