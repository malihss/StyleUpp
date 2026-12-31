import React, { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/Avatar';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

const IconBubble = ({ name, danger }) => (
  <View style={[styles.bubble, danger && { backgroundColor: COLORS.errorBg }]}>
    <Ionicons name={name} size={18} color={danger ? COLORS.primary : '#7A5A60'} />
  </View>
);

const Divider = () => <View style={styles.divider} />;

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.row}>
      <IconBubble name={icon} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value || 'Non renseigné'}</Text>
      </View>
    </View>
  );
}

function ToggleRow({ icon, label, value, onValueChange }) {
  return (
    <View style={styles.row}>
      <IconBubble name={icon} />
      <Text style={[styles.rowTitle, { flex: 1 }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#D9CCCE', true: COLORS.primary }}
        thumbColor={COLORS.white}
        activeThumbColor={COLORS.white}
        ios_backgroundColor="#D9CCCE"
      />
    </View>
  );
}

const formatMemberSince = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
};

export default function ProfileScreen({ navigation }) {
  const { user, logout, refreshProfile, preferences, updatePreferences } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshProfile();
    } catch (e) {
      Alert.alert('Erreur', e.message || 'Impossible de rafraîchir le profil.');
    } finally {
      setRefreshing(false);
    }
  }, [refreshProfile]);

  const confirmLogout = () => {
    if (Platform.OS === 'web') return logout(); // Alert à plusieurs boutons non supporté sur le web
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.white} />}
      >
        <View style={styles.header}>
          <SafeAreaView edges={['top']} style={styles.headerInner}>
            <Text style={styles.headerTitle}>Mon profil</Text>
            <Avatar firstName={user?.firstName} lastName={user?.lastName} uri={user?.avatarUrl} size={92} />
            <Text style={styles.name}>
              {user?.firstName} {user?.lastName}
            </Text>
            <Text style={styles.email}>{user?.email}</Text>
            <View style={styles.chip}>
              <Ionicons name="sparkles" size={12} color={COLORS.white} />
              <Text style={styles.chipText}>Membre depuis {formatMemberSince(user?.createdAt)}</Text>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.body}>
          <Text style={styles.section}>Informations</Text>
          <View style={styles.card}>
            <InfoRow icon="call-outline" label="Téléphone" value={user?.phone} />
            <Divider />
            <InfoRow icon="location-outline" label="Adresse" value={user?.address} />
          </View>

          <Text style={styles.section}>Mon compte</Text>
          <Pressable
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <View style={styles.row}>
              <IconBubble name="create-outline" />
              <Text style={[styles.rowTitle, { flex: 1 }]}>Modifier le profil</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </View>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.card, { marginTop: 10 }, pressed && { opacity: 0.8 }]}
            onPress={() => navigation.navigate('MyProducts')}
          >
            <View style={styles.row}>
              <IconBubble name="pricetags-outline" />
              <Text style={[styles.rowTitle, { flex: 1 }]}>Mes annonces</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </View>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.card, { marginTop: 10 }, pressed && { opacity: 0.8 }]}
            onPress={() => navigation.navigate('MyOrders')}
          >
            <View style={styles.row}>
              <IconBubble name="receipt-outline" />
              <Text style={[styles.rowTitle, { flex: 1 }]}>Mes commandes</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </View>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.card, { marginTop: 10 }, pressed && { opacity: 0.8 }]}
            onPress={() => navigation.navigate('MySales')}
          >
            <View style={styles.row}>
              <IconBubble name="cash-outline" />
              <Text style={[styles.rowTitle, { flex: 1 }]}>Mes ventes</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </View>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.card, { marginTop: 10 }, pressed && { opacity: 0.8 }]}
            onPress={() => navigation.navigate('MyOutfits')}
          >
            <View style={styles.row}>
              <IconBubble name="sparkles-outline" />
              <Text style={[styles.rowTitle, { flex: 1 }]}>Mes tenues</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </View>
          </Pressable>

          <Text style={styles.section}>Préférences</Text>
          <View style={styles.card}>
            <ToggleRow
              icon="notifications-outline"
              label="Notifications"
              value={preferences.notifications}
              onValueChange={(v) => updatePreferences({ notifications: v })}
            />
            <Divider />
            <ToggleRow
              icon="mail-unread-outline"
              label="Se souvenir de mon email"
              value={preferences.rememberEmail}
              onValueChange={(v) => updatePreferences({ rememberEmail: v, rememberedEmail: v ? user?.email : '' })}
            />
          </View>

          <Pressable
            style={({ pressed }) => [styles.card, { marginTop: 20 }, pressed && { opacity: 0.8 }]}
            onPress={confirmLogout}
          >
            <View style={styles.row}>
              <IconBubble name="log-out-outline" danger />
              <Text style={[styles.rowTitle, { color: COLORS.primary }]}>Se déconnecter</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.lg,
    borderBottomRightRadius: RADIUS.lg,
    paddingBottom: 26,
  },
  headerInner: { alignItems: 'center', paddingHorizontal: 20 },
  headerTitle: { fontFamily: FONTS.titleSemi, color: 'rgba(255,255,255,0.9)', fontSize: 15, marginTop: 10, marginBottom: 14 },
  name: { fontFamily: FONTS.title, color: COLORS.white, fontSize: 22, marginTop: 12 },
  email: { fontFamily: FONTS.regular, color: 'rgba(255,255,255,0.8)', fontSize: 12.5, marginTop: 2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 12,
  },
  chipText: { fontFamily: FONTS.medium, color: COLORS.white, fontSize: 11 },
  body: { paddingHorizontal: 18, paddingTop: 10 },
  section: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.text, marginTop: 18, marginBottom: 10 },
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
  divider: { height: 1, backgroundColor: '#F1E8E9', marginLeft: 52 },
  bubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F5ECED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  rowLabel: { fontFamily: FONTS.regular, fontSize: 11, color: COLORS.textMuted },
  rowValue: { fontFamily: FONTS.regular, fontSize: 13.5, color: COLORS.text, marginTop: 1 },
  rowTitle: { fontFamily: FONTS.medium, fontSize: 13.5, color: COLORS.text },
});
