import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AuthLayout from '../../components/AuthLayout';
import AppInput from '../../components/AppInput';
import AppButton from '../../components/AppButton';
import Checkbox from '../../components/Checkbox';
import ErrorBanner from '../../components/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { hasErrors, validateLogin } from '../../utils/validation';
import { USE_MOCK } from '../../services/config';
import { COLORS, FONTS } from '../../utils/theme';

export default function LoginScreen({ navigation }) {
  const { login, preferences } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [rememberEmail, setRememberEmail] = useState(true);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  // Préférence AsyncStorage : pré-remplir l'email mémorisé
  useEffect(() => {
    setRememberEmail(preferences.rememberEmail);
    if (preferences.rememberEmail && preferences.rememberedEmail) {
      setForm((f) => (f.email ? f : { ...f, email: preferences.rememberedEmail }));
    }
  }, [preferences]);

  const setField = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (serverError) setServerError('');
  };

  const onSubmit = async () => {
    const v = validateLogin(form);
    setErrors(v);
    if (hasErrors(v)) return;

    setLoading(true);
    try {
      await login({ ...form, rememberEmail });
      // La navigation bascule automatiquement vers l'espace connecté (voir AppNavigator)
    } catch (e) {
      setServerError(e.message || 'Connexion impossible.');
      setForm((f) => ({ ...f, password: '' }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Connectons-nous !"
      subtitle="Ravi de vous revoir, vous nous avez manqué."
      onBack={navigation.canGoBack() ? navigation.goBack : undefined}
    >
      <ErrorBanner message={serverError} />

      <AppInput
        label="Email"
        icon="mail-outline"
        placeholder="nom@exemple.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        value={form.email}
        onChangeText={setField('email')}
        error={errors.email}
      />
      <AppInput
        label="Mot de passe"
        icon="lock-closed-outline"
        placeholder="Votre mot de passe"
        secure
        textContentType="password"
        value={form.password}
        onChangeText={setField('password')}
        error={errors.password}
        onSubmitEditing={onSubmit}
        returnKeyType="go"
      />

      <Checkbox checked={rememberEmail} onChange={setRememberEmail} style={{ marginTop: 2 }}>
        <Text style={styles.small}>Se souvenir de mon email</Text>
      </Checkbox>

      <AppButton title="Se connecter" onPress={onSubmit} loading={loading} style={{ marginTop: 24 }} />

      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>Nouveau sur StyleUp ?</Text>
        <View style={styles.line} />
      </View>

      <AppButton title="Créer un compte" variant="outline" onPress={() => navigation.navigate('Register')} />

      {USE_MOCK ? <Text style={styles.hint}>Mode démo : demo@styleup.com / demo123</Text> : null}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  small: { fontFamily: FONTS.regular, color: COLORS.text, fontSize: 12.5 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 22 },
  line: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { marginHorizontal: 10, color: COLORS.textMuted, fontSize: 11.5, fontFamily: FONTS.regular },
  hint: { textAlign: 'center', color: COLORS.textMuted, fontSize: 11.5, marginTop: 20, fontFamily: FONTS.regular },
});
