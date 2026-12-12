// Section « Le dressing » de l'accueil : grandes cartes photo par catégorie (photos Channel3).
// Sans photo disponible, la carte affiche l'icône de la catégorie sur fond rosé.
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import CategoryIcon from './CategoryIcon';
import { CATEGORIES } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

function DressingCard({ category, photo, onPress }) {
  const [failed, setFailed] = useState(false);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      {photo && !failed ? (
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
          <CategoryIcon category={category.id} size={48} color={COLORS.primaryLight} />
        </View>
      )}
      <LinearGradient colors={['transparent', 'rgba(74,13,28,0.85)']} style={styles.shade} />
      <Text style={styles.label}>{category.label}</Text>
    </Pressable>
  );
}

export default function DressingRow({ photos = {}, onSelect }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {CATEGORIES.map((c) => (
        <DressingCard key={c.id} category={c} photo={photos[c.id]} onPress={() => onSelect(c.id)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 18, gap: 12 },
  card: { width: 128, height: 170, borderRadius: RADIUS.md, overflow: 'hidden', backgroundColor: '#F2E9EA', justifyContent: 'flex-end' },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2E4E6' },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 80 },
  label: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.white, margin: 12 },
});
