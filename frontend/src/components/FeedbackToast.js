// Bannière légère de confirmation ou d'erreur (Étudiant 3).
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';

export default function FeedbackToast({ feedback, onDismiss, style }) {
  if (!feedback?.message) return null;
  const isError = feedback.type === 'error';

  return (
    <View
      style={[
        styles.toast,
        isError ? styles.toastError : styles.toastSuccess,
        style,
      ]}
      accessibilityRole="alert"
    >
      <Ionicons
        name={isError ? 'alert-circle' : 'checkmark-circle'}
        size={18}
        color={isError ? COLORS.error : COLORS.primary}
      />
      <Text style={[styles.text, isError && styles.textError]} numberOfLines={2}>
        {feedback.message}
      </Text>
      {onDismiss ? (
        <Pressable onPress={onDismiss} hitSlop={8} accessibilityLabel="Fermer le message">
          <Ionicons name="close" size={16} color={isError ? COLORS.error : COLORS.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    gap: 10,
    ...SHADOW,
  },
  toastSuccess: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.accent,
  },
  toastError: {
    backgroundColor: COLORS.errorBg,
    borderColor: '#F2B8B5',
  },
  text: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.text,
  },
  textError: {
    color: COLORS.error,
  },
});
