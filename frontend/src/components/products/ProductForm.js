// Formulaire partagé par AddProduct et EditProduct.
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppInput from '../AppInput';
import AppButton from '../AppButton';
import Chip from '../Chip';
import ErrorBanner from '../ErrorBanner';
import ColorDot from './ColorDot';
import PhotoPicker from './PhotoPicker';
import { CATEGORIES, COLORS_LIST, CONDITIONS, SIZES } from '../../utils/catalog';
import { validateProduct } from '../../utils/productValidation';
import { hasErrors } from '../../utils/validation';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

const EMPTY = { title: '', description: '', price: '', category: null, size: null, color: null, condition: null, photos: [] };

function Section({ label, error, children }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.wrap}>{children}</View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export default function ProductForm({ initial, submitLabel, submitIcon = 'checkmark', onSubmit, footer }) {
  const [form, setForm] = useState(() => (initial ? { ...EMPTY, ...initial } : EMPTY));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key === 'photos' ? 'images' : key]) setErrors((e) => ({ ...e, [key === 'photos' ? 'images' : key]: undefined }));
    if (serverError) setServerError('');
  };

  const submit = async () => {
    const v = validateProduct({ ...form, images: form.photos });
    setErrors(v);
    if (hasErrors(v)) {
      setServerError('Veuillez corriger les champs en rouge.');
      return;
    }
    setLoading(true);
    try {
      await onSubmit(form);
    } catch (e) {
      setServerError(e.message || "Impossible d'enregistrer l'annonce.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ErrorBanner message={serverError} />
        <View style={styles.card}>
          <PhotoPicker photos={form.photos} onChange={set('photos')} error={errors.images} />

          <AppInput
            label="Titre"
            placeholder="Ex : Trench coat beige"
            value={form.title}
            onChangeText={set('title')}
            error={errors.title}
            maxLength={60}
          />
          <AppInput
            label="Description (optionnel)"
            placeholder="Matière, coupe, défauts éventuels…"
            value={form.description}
            onChangeText={set('description')}
            error={errors.description}
            multiline
            maxLength={500}
            style={{ marginBottom: 14 }}
            textAlignVertical="top"
          />
          <AppInput
            label="Prix (DH)"
            icon="pricetag-outline"
            placeholder="0"
            keyboardType="decimal-pad"
            value={String(form.price)}
            onChangeText={(v) => set('price')(v.replace(/[^0-9.,]/g, ''))}
            error={errors.price}
          />
        </View>

        <View style={[styles.card, { marginTop: 14 }]}>
          <Section label="Catégorie" error={errors.category}>
            {CATEGORIES.map((c) => (
              <Chip key={c.id} label={c.label} selected={form.category === c.id} onPress={() => set('category')(c.id)} />
            ))}
          </Section>
          <Section label="Taille" error={errors.size}>
            {SIZES.map((s) => (
              <Chip key={s} label={s} selected={form.size === s} onPress={() => set('size')(s)} />
            ))}
          </Section>
          <Section label="Couleur" error={errors.color}>
            {COLORS_LIST.map((c) => (
              <ColorDot key={c.id} color={c} selected={form.color === c.id} onPress={() => set('color')(c.id)} size={30} />
            ))}
          </Section>
          <Section label="État" error={errors.condition}>
            {CONDITIONS.map((c) => (
              <Chip key={c.id} label={c.label} selected={form.condition === c.id} onPress={() => set('condition')(c.id)} />
            ))}
          </Section>
        </View>

        <AppButton title={submitLabel} icon={submitIcon} onPress={submit} loading={loading} style={{ marginTop: 20 }} />
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 50 },
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md + 4, padding: 18 },
  label: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.text, marginBottom: 9 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  error: { fontFamily: FONTS.regular, color: COLORS.error, fontSize: 12, marginTop: 2, marginLeft: 4 },
});
