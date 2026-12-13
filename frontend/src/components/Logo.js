import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../utils/theme';

export default function Logo({ color = COLORS.white }) {
  return (
    <View style={styles.wrap}>
      <MaterialCommunityIcons name="hanger" size={30} color={color} />
      <Text style={[styles.name, { color }]}>StyleUp</Text>
      <Text style={[styles.tag, { color }]}>FASHION STORE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  name: { fontFamily: FONTS.title, fontSize: 21, marginTop: -2 },
  tag: { fontFamily: FONTS.medium, fontSize: 7.5, letterSpacing: 3, opacity: 0.9 },
});
