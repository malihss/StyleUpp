// Fenêtre « Faire une offre » : montant libre ou suggestions (-10 %, -20 %, -30 %).
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../AppButton';
import { formatPrice } from '../../utils/catalog';
import { MIN_OFFER_RATIO, offerSuggestions, validateOffer } from '../../utils/messaging';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function OfferModal({ visible, price, onClose, onSubmit }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (visible) {
      setValue('');
      setError('');
    }
  }, [visible]);

  const submit = async () => {
    const { amount, error: err } = validateOffer(value, price, MIN_OFFER_RATIO);
    if (err) return setError(err);
    setSending(true);
    try {
      await onSubmit(amount);
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fermer" />
        <View style={styles.sheet}>
          <View style={styles.head}>
            <Text style={styles.title}>Faire une offre</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
              <Ionicons name="close" size={24} color={COLORS.text} />
            </Pressable>
          </View>
          <Text style={styles.sub}>Prix affiché : {formatPrice(price)}. Le vendeur peut accepter ou refuser.</Text>

          <View style={styles.chips}>
            {offerSuggestions(price).map((s) => (
              <Pressable
                key={s}
                style={[styles.chip, Number(value) === s && styles.chipActive]}
                onPress={() => {
                  setValue(String(s));
                  setError('');
                }}
              >
                <Text style={[styles.chipText, Number(value) === s && { color: COLORS.white }]}>{formatPrice(s)}</Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.inputBox, error && { borderColor: COLORS.error }]}>
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={(t) => {
                setValue(t.replace(/[^0-9]/g, ''));
                setError('');
              }}
              placeholder="Votre prix"
              placeholderTextColor={COLORS.placeholder}
              keyboardType="number-pad"
              maxLength={6}
              accessibilityLabel="Montant de l’offre"
            />
            <Text style={styles.currency}>DH</Text>
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <AppButton title="Envoyer l’offre" icon="pricetag-outline" loading={sending} onPress={submit} style={{ marginTop: 16 }} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,20,22,0.45)' },
  sheet: { backgroundColor: COLORS.background, borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg, padding: 22, paddingBottom: 34 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: FONTS.title, fontSize: 20, color: COLORS.text },
  sub: { fontFamily: FONTS.regular, fontSize: 12.5, color: COLORS.textMuted, marginTop: 6 },
  chips: { flexDirection: 'row', gap: 10, marginTop: 16 },
  chip: { flex: 1, borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: RADIUS.pill, paddingVertical: 9, alignItems: 'center' },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.input,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: 16,
    marginTop: 14,
  },
  input: { flex: 1, height: 54, fontFamily: FONTS.semibold, fontSize: 20, color: COLORS.text, outlineStyle: 'none' },
  currency: { fontFamily: FONTS.semibold, fontSize: 16, color: COLORS.textMuted },
  error: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.error, marginTop: 6, marginLeft: 4 },
});
