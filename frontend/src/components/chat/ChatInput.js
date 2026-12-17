import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function ChatInput({ value, onChangeText, onSend, disabled = false, sending = false, placeholder = 'Votre message…' }) {
  const canSend = !disabled && !sending && value.trim().length > 0;
  return (
    <View style={styles.wrap}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.placeholder}
        style={styles.input}
        multiline
        maxLength={2000}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Envoyer"
        disabled={!canSend}
        onPress={onSend}
        style={({ pressed }) => [styles.send, !canSend && styles.sendDisabled, pressed && canSend && { opacity: 0.8 }]}
      >
        {sending ? <ActivityIndicator size="small" color={COLORS.white} /> : <Ionicons name="send" size={20} color={COLORS.white} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    flexShrink: 0,
    width: '100%',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.input,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    color: COLORS.text,
  },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: 0.45 },
});
