import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AuthLayout from '../../components/AuthLayout';
import AppInput from '../../components/AppInput';
import AppButton from '../../components/AppButton';
import Checkbox from '../../components/Checkbox';
import ErrorBanner from '../../components/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { hasErrors, validateRegister } from '../../utils/validation';
import { COLORS, FONTS } from '../../utils/theme';

const INITIAL = { firstName: '', lastName: '', email: '', password: '', confirmPassword: '', acceptTerms: false };

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const setField = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (serverError) setServerError('');
  };

  const onSubmit = async () => {
    const v = validateRegister(form);
    setErrors(v);
    if (hasErrors(v)) return;

    setLoading(true);
    try {
      await register(form);
    } catch (e) {
      setServerError(e.message || 'Inscription impossible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle={'Renseignez vos informations ci-dessous pour\nrejoindre la communauté StyleUp.'}
      onBack={navigation.canGoBack() ? navigation.goBack : undefined}
    >
      <ErrorBanner message={serverError} />

      <View style={styles.row}>
        <AppInput
          label="Prénom"
          placeholder="Prénom"
          autoCapitalize="words"
          textContentType="givenName"
          value={form.firstName}
          onChangeText={setField('firstName')}
          error={errors.firstName}
          style={styles.half}
        />
        <AppInput
          label="Nom"
          placeholder="Nom"
          autoCapitalize="words"
          textContentType="familyName"
          value={form.lastName}
          onChangeText={setField('lastName')}
          error={errors.lastName}
          style={styles.half}
        />
      </View>
      <AppInput
        label="Email"
        icon="mail-outline"
        placeholder="nom@exemple.com"
        keyboardType="email-address"
        autoCapitalize="none"
        textContentType="emailAddress"
        value={form.email}
        onChangeText={setField('email')}
        error={errors.email}
      />
      <AppInput
        label="Mot de passe"
        icon="lock-closed-outline"
        placeholder="6 caractères minimum"
        secure
        textContentType="newPassword"
        value={form.password}
        onChangeText={setField('password')}
        error={errors.password}
      />
      <AppInput
        label="Confirmer le mot de passe"
        icon="lock-closed-outline"
        placeholder="Répétez le mot de passe"
        secure
        textContentType="newPassword"
        value={form.confirmPassword}
        onChangeText={setField('confirmPassword')}
        error={errors.confirmPassword}
      />

      <Checkbox checked={form.acceptTerms} onChange={setField('acceptTerms')} error={errors.acceptTerms}>
        <Text style={styles.small}>J'accepte les conditions d'utilisation</Text>
      </Checkbox>
      {errors.acceptTerms ? <Text style={styles.error}>{errors.acceptTerms}</Text> : null}

      <AppButton title="S'inscrire" onPress={onSubmit} loading={loading} style={{ marginTop: 22 }} />

      <View style={styles.footer}>
        <Text style={styles.muted}>Déjà un compte ? </Text>
        <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8}>
          <Text style={styles.link}>Se connecter</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  small: { fontFamily: FONTS.regular, color: COLORS.text, fontSize: 12.5 },
  muted: { fontFamily: FONTS.regular, color: COLORS.textMuted, fontSize: 12.5 },
  link: { fontFamily: FONTS.semibold, color: COLORS.primary, fontSize: 12.5, textDecorationLine: 'underline' },
  error: { fontFamily: FONTS.regular, color: COLORS.error, fontSize: 12, marginTop: 5, marginLeft: 31 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
});
