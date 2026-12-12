// Affichage des états d'un écran : chargement, liste vide, erreur API.
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from './AppButton';
import { COLORS, FONTS } from '../utils/theme';

export function LoadingView({ label = 'Chargement…' }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={[styles.text, { marginTop: 12 }]}>{label}</Text>
    </View>
  );
}

export function EmptyView({ icon = 'shirt-outline', title, message, actionLabel, onAction }) {
  return (
    <View style={styles.center}>
      <View style={styles.bubble}>
        <Ionicons name={icon} size={34} color={COLORS.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.text}>{message}</Text> : null}
      {actionLabel ? <AppButton title={actionLabel} onPress={onAction} style={styles.btn} /> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }) {
  return (
    <View style={styles.center}>
      <View style={[styles.bubble, { backgroundColor: COLORS.errorBg }]}>
        <Ionicons name="cloud-offline-outline" size={34} color={COLORS.error} />
      </View>
      <Text style={styles.title}>Oups, une erreur est survenue</Text>
      <Text style={styles.text}>{message || 'Impossible de charger les données.'}</Text>
      {onRetry ? <AppButton title="Réessayer" icon="refresh" variant="outline" onPress={onRetry} style={styles.btn} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, minHeight: 280 },
  bubble: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#F5ECED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: { fontFamily: FONTS.title, fontSize: 18, color: COLORS.text, textAlign: 'center' },
  text: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  btn: { marginTop: 20, alignSelf: 'stretch', marginHorizontal: 30 },
});
