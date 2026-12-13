// Écran d'accueil (avant connexion) : 3 diapositives plein écran à faire glisser.
// Photos : assets/images/onboarding1.jpg (bienvenue), 2 (vendez & achetez), 3 (faites-vous plaisir).
// Pour mettre vos propres photos, remplacez assets/images/onboarding1.jpg, 2.jpg et 3.jpg (mêmes noms).
import React, { useRef, useState } from 'react';
import { FlatList, ImageBackground, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Logo from '../../components/Logo';
import AppButton from '../../components/AppButton';
import { COLORS, FONTS } from '../../utils/theme';

const SLIDES = [
  {
    key: '1',
    image: require('../../../assets/images/onboarding1.jpg'),
    title: 'BIENVENUE SUR\nSTYLEUP',
    text: '« Découvrez l’art de l’élégance avec StyleUp, votre destination mode pour des vêtements et accessoires tendance. »',
  },
  {
    key: '2',
    image: require('../../../assets/images/onboarding2.jpg'),
    title: 'VENDEZ &\nACHETEZ',
    text: 'Publiez vos vêtements en quelques secondes et trouvez des pièces uniques près de chez vous.',
  },
  {
    key: '3',
    image: require('../../../assets/images/onboarding3.jpg'),
    title: 'FAITES-VOUS\nPLAISIR',
    text: 'Ajoutez vos coups de cœur au panier, créez vos tenues et recevez vos pièces chez vous.',
  },
];

export default function OnboardingScreen({ navigation }) {
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const listRef = useRef(null);

  const onScroll = (e) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyExtractor={(s) => s.key}
        renderItem={({ item }) => (
          <ImageBackground source={item.image} style={{ width, height }} resizeMode="cover">
            <LinearGradient
              colors={['rgba(80,30,90,0.15)', 'rgba(90,15,40,0.35)', 'rgba(60,8,22,0.95)']}
              locations={[0, 0.5, 1]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.slideText}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.text}>{item.text}</Text>
            </View>
          </ImageBackground>
        )}
      />

      {/* Éléments fixes par-dessus les diapositives */}
      <SafeAreaView edges={['top']} style={styles.logo} pointerEvents="none">
        <Logo />
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <Pressable
              key={s.key}
              hitSlop={8}
              onPress={() => listRef.current?.scrollToIndex({ index: i, animated: true })}
              style={[styles.dot, i === index && styles.dotActive]}
            />
          ))}
        </View>
        <AppButton title="Commencer" variant="glass" onPress={() => navigation.navigate('Register')} style={styles.cta} />
        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Déjà un compte ? </Text>
          <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8}>
            <Text style={styles.loginLink}>Se connecter</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.primaryDark },
  logo: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', paddingTop: 10 },
  slideText: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 32, paddingBottom: 230 },
  title: { fontFamily: FONTS.title, color: COLORS.white, fontSize: 30, lineHeight: 38, textAlign: 'center', letterSpacing: 1 },
  text: {
    fontFamily: FONTS.regular,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 14,
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: 18 },
  dots: { flexDirection: 'row', alignItems: 'center', marginBottom: 26 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)', marginHorizontal: 4 },
  dotActive: { width: 22, backgroundColor: COLORS.white },
  cta: { width: '72%' },
  loginRow: { flexDirection: 'row', marginTop: 16 },
  loginText: { fontFamily: FONTS.regular, color: 'rgba(255,255,255,0.85)', fontSize: 12.5 },
  loginLink: { fontFamily: FONTS.semibold, color: COLORS.white, fontSize: 12.5, textDecorationLine: 'underline' },
});
