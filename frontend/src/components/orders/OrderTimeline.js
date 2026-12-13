// Suivi de commande : étapes En attente > Confirmée > Expédiée > Livrée (ou Annulée) avec dates (Étudiant 4).
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ORDER_STATUSES, CANCELLED_STATUS, formatOrderDateTime } from '../../utils/orderUtils';
import { COLORS, FONTS } from '../../utils/theme';

export default function OrderTimeline({ status, history = [] }) {
  const reachedAt = (id) => history.find((h) => h.status === id)?.at;
  const cancelled = status === 'cancelled';
  // Commande annulée : on montre les étapes atteintes puis « Annulée ».
  const steps = cancelled
    ? [...ORDER_STATUSES.filter((s) => reachedAt(s.id)), CANCELLED_STATUS]
    : ORDER_STATUSES;

  return (
    <View>
      {steps.map((step, i) => {
        const at = reachedAt(step.id);
        const done = !!at;
        const isCancelStep = step.id === 'cancelled';
        const color = isCancelStep ? COLORS.error : done ? COLORS.primary : COLORS.border;
        const last = i === steps.length - 1;
        return (
          <View key={step.id} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: done ? color : COLORS.surface, borderColor: color }]}>
                {done ? <Ionicons name={isCancelStep ? 'close' : 'checkmark'} size={12} color={COLORS.white} /> : null}
              </View>
              {!last ? <View style={[styles.line, { backgroundColor: steps[i + 1] && reachedAt(steps[i + 1].id) ? COLORS.primary : COLORS.border }]} /> : null}
            </View>
            <View style={styles.body}>
              <Text style={[styles.label, !done && styles.muted, isCancelStep && { color: COLORS.error }]}>{step.label}</Text>
              <Text style={styles.sub}>{done ? formatOrderDateTime(at) : step.description}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 54 },
  rail: { width: 26, alignItems: 'center' },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, marginVertical: 2 },
  body: { flex: 1, marginLeft: 10, paddingBottom: 14 },
  label: { fontFamily: FONTS.semibold, fontSize: 13.5, color: COLORS.text },
  muted: { color: COLORS.textMuted, fontFamily: FONTS.medium },
  sub: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
});
