import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../utils/theme';

export const initialsOf = (firstName = '', lastName = '') =>
  `${firstName.trim()[0] ?? ''}${lastName.trim()[0] ?? ''}`.toUpperCase() || '?';

// Affiche la photo (avatarUrl) si elle existe, sinon les initiales.
export default function Avatar({ firstName, lastName, uri, size = 96 }) {
  const [failed, setFailed] = useState(false);
  const dims = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.circle, dims]}>
      {uri && !failed ? (
        <Image source={{ uri }} style={dims} onError={() => setFailed(true)} />
      ) : (
        <Text style={[styles.text, { fontSize: size * 0.32 }]}>{initialsOf(firstName, lastName)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: '#B98C95',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.75)',
    overflow: 'hidden',
  },
  text: { color: COLORS.white, fontFamily: FONTS.titleSemi },
});
