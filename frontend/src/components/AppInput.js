import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS } from '../utils/theme';

export default function AppInput({ label, error, secure = false, icon, locked = false, multiline = false, style, ...inputProps }) {
  const [hidden, setHidden] = useState(secure);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          focused && styles.fieldFocused,
          error && styles.fieldError,
          locked && styles.fieldLocked,
        ]}
      >
        {icon ? <Ionicons name={icon} size={18} color={COLORS.textMuted} style={styles.icon} /> : null}
        <TextInput
          style={[styles.input, multiline && styles.inputMultiline, locked && { color: COLORS.textMuted }]}
          multiline={multiline}
          placeholderTextColor={COLORS.placeholder}
          secureTextEntry={hidden}
          editable={!locked}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...inputProps}
        />
        {secure ? (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityLabel="Afficher le mot de passe">
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.textMuted} />
          </Pressable>
        ) : null}
        {locked ? <Ionicons name="lock-closed" size={15} color={COLORS.textMuted} /> : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.text, marginBottom: 7 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.input,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.input,
    paddingHorizontal: 16,
    height: 52,
  },
  fieldFocused: { borderColor: COLORS.primary, backgroundColor: COLORS.white },
  fieldError: { borderColor: COLORS.error },
  fieldLocked: { opacity: 0.85 },
  fieldMultiline: { height: undefined, minHeight: 104, alignItems: 'flex-start', paddingVertical: 12 },
  icon: { marginRight: 10 },
  input: { flex: 1, minWidth: 0, outlineStyle: 'none', fontFamily: FONTS.regular, fontSize: 14, color: COLORS.text, height: '100%' },
  inputMultiline: { height: undefined, minHeight: 78 },
  error: { fontFamily: FONTS.regular, color: COLORS.error, fontSize: 12, marginTop: 5, marginLeft: 4 },
});
