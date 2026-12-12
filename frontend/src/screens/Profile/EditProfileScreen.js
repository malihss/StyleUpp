import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AppInput from '../../components/AppInput';
import AppButton from '../../components/AppButton';
import Avatar from '../../components/Avatar';
import { useAuth } from '../../context/AuthContext';
import { hasErrors, validatePasswordChange, validateProfile } from '../../utils/validation';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

const EMPTY_PWD = { currentPassword: '', newPassword: '', confirmNewPassword: '' };

export default function EditProfileScreen({ navigation }) {
  const { user, updateProfile, changePassword } = useAuth();
  const [form, setForm] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    phone: user?.phone ?? '',
    address: user?.address ?? '',
    avatarUrl: user?.avatarUrl ?? '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [pwd, setPwd] = useState(EMPTY_PWD);
  const [pwdErrors, setPwdErrors] = useState({});
  const [changingPwd, setChangingPwd] = useState(false);

  const setField = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const setPwdField = (key) => (value) => {
    setPwd((p) => ({ ...p, [key]: value }));
    if (pwdErrors[key]) setPwdErrors((e) => ({ ...e, [key]: undefined }));
  };

  const onSave = async () => {
    const v = validateProfile(form);
    setErrors(v);
    if (hasErrors(v)) return;

    setSaving(true);
    try {
      await updateProfile(form);
      if (Platform.OS === 'web') {
        navigation.goBack();
      } else {
        Alert.alert('Profil mis à jour', 'Vos informations ont bien été enregistrées.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch (e) {
      Alert.alert('Erreur', e.message || 'Mise à jour impossible.');
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async () => {
    const v = validatePasswordChange(pwd);
    setPwdErrors(v);
    if (hasErrors(v)) return;

    setChangingPwd(true);
    try {
      await changePassword({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword });
      setPwd(EMPTY_PWD);
      Alert.alert('Mot de passe modifié', 'Votre nouveau mot de passe est actif.');
    } catch (e) {
      if (e.status === 400) setPwdErrors({ currentPassword: e.message });
      else Alert.alert('Erreur', e.message || 'Modification impossible.');
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={navigation.goBack} style={styles.back} hitSlop={10} accessibilityLabel="Retour">
          <Ionicons name="chevron-back" size={20} color={COLORS.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Modifier le profil</Text>
        <View style={{ width: 40 }} />
      </SafeAreaView>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.avatar}>
              <Avatar firstName={form.firstName} lastName={form.lastName} uri={form.avatarUrl.trim()} size={84} />
            </View>

            <AppInput label="Prénom" value={form.firstName} onChangeText={setField('firstName')} error={errors.firstName} />
            <AppInput label="Nom" value={form.lastName} onChangeText={setField('lastName')} error={errors.lastName} />
            <AppInput label="Email" icon="mail-outline" value={user?.email} locked />
            <AppInput
              label="Téléphone"
              icon="call-outline"
              keyboardType="phone-pad"
              placeholder="06 00 00 00 00"
              value={form.phone}
              onChangeText={setField('phone')}
              error={errors.phone}
            />
            <AppInput
              label="Adresse"
              icon="location-outline"
              placeholder="Ville, quartier..."
              value={form.address}
              onChangeText={setField('address')}
            />
            <AppInput
              label="Photo de profil (URL, optionnel)"
              icon="image-outline"
              placeholder="https://..."
              autoCapitalize="none"
              keyboardType="url"
              value={form.avatarUrl}
              onChangeText={setField('avatarUrl')}
              error={errors.avatarUrl}
            />

            <AppButton title="Enregistrer" icon="checkmark" onPress={onSave} loading={saving} style={{ marginTop: 8 }} />
          </View>

          <View style={[styles.card, { marginTop: 18 }]}>
            <Text style={styles.section}>Changer le mot de passe</Text>
            <AppInput
              label="Mot de passe actuel"
              secure
              value={pwd.currentPassword}
              onChangeText={setPwdField('currentPassword')}
              error={pwdErrors.currentPassword}
            />
            <AppInput
              label="Nouveau mot de passe"
              secure
              placeholder="6 caractères minimum"
              value={pwd.newPassword}
              onChangeText={setPwdField('newPassword')}
              error={pwdErrors.newPassword}
            />
            <AppInput
              label="Confirmer le nouveau mot de passe"
              secure
              value={pwd.confirmNewPassword}
              onChangeText={setPwdField('confirmNewPassword')}
              error={pwdErrors.confirmNewPassword}
            />
            <AppButton
              title="Mettre à jour le mot de passe"
              variant="outline"
              icon="key-outline"
              onPress={onChangePassword}
              loading={changingPwd}
              style={{ marginTop: 4 }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  headerTitle: { fontFamily: FONTS.title, fontSize: 18, color: COLORS.primary, marginTop: 6 },
  content: { padding: 16, paddingBottom: 50 },
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md + 4, padding: 20 },
  avatar: { alignItems: 'center', marginBottom: 18 },
  section: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.text, marginBottom: 14 },
});
