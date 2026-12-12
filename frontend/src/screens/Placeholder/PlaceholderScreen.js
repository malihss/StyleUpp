// Écrans temporaires des autres modules (remplacés par le travail des étudiants 2 à 5).
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { COLORS, FONTS } from '../../utils/theme';

function Placeholder({ icon, title, owner, greet = false }) {
  const { user } = useAuth();
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <Ionicons name={icon} size={56} color="#9B7B80" />
      <Text style={styles.title}>{title}</Text>
      {greet ? <Text style={styles.text}>Bonjour {user?.firstName} 👋</Text> : null}
      <Text style={styles.text}>Module en cours de développement ({owner}).</Text>
    </View>
  );
}

export const HomeScreen = () => <Placeholder icon="home-outline" title="Accueil" owner="Étudiant 2" greet />;
export const CartScreen = () => <Placeholder icon="cart-outline" title="Panier" owner="Étudiant 4" />;
export const FavoritesScreen = () => <Placeholder icon="heart-outline" title="Favoris" owner="Étudiant 3" />;
export const MessagesScreen = () => <Placeholder icon="chatbubbles-outline" title="Messages" owner="Étudiant 5" />;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: 30 },
  title: { fontFamily: FONTS.title, fontSize: 22, color: COLORS.text, marginTop: 10, marginBottom: 6 },
  text: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginTop: 4 },
});
