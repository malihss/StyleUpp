// Mise en page commune Login / Register :
// en-tête photo + voile bordeaux, logo, titre serif, puis carte claire arrondie.
import React from 'react';
import { ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Logo from './Logo';
import { COLORS, FONTS, RADIUS } from '../utils/theme';

const HEADER_IMAGE = require('../../assets/images/onboarding1.jpg');

export default function AuthLayout({ title, subtitle, onBack, children }) {
  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <ImageBackground source={HEADER_IMAGE} style={styles.header} resizeMode="cover">
            <LinearGradient colors={['rgba(74,13,28,0.55)', 'rgba(107,20,40,0.92)']} style={StyleSheet.absoluteFill} />
            <SafeAreaView edges={['top']} style={styles.headerInner}>
              <View style={styles.topRow}>
                {onBack ? (
                  <Pressable onPress={onBack} style={styles.back} hitSlop={10} accessibilityLabel="Retour">
                    <Ionicons name="chevron-back" size={20} color={COLORS.white} />
                  </Pressable>
                ) : null}
              </View>
              <Logo />
              <Text style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </SafeAreaView>
          </ImageBackground>

          <View style={styles.card}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },
  header: { paddingBottom: 56 },
  headerInner: { alignItems: 'center', paddingHorizontal: 28 },
  topRow: { alignSelf: 'stretch', height: 38, marginTop: 6, marginBottom: -30 },
  back: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: FONTS.title, color: COLORS.white, fontSize: 26, marginTop: 26, textAlign: 'center' },
  subtitle: {
    fontFamily: FONTS.regular,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 8,
    textAlign: 'center',
  },
  card: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    marginTop: -30,
    padding: 24,
    paddingBottom: 40,
  },
});
