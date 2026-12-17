import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function QuickQuestionChips({ questions, onPress }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 6, alignItems: 'center' }}
      style={styles.scroll}
    >
      {questions.map((question) => (
        <Pressable key={question} onPress={() => onPress(question)} style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}>
          <Text style={styles.text}>{question}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexShrink: 0, width: '100%' },
  chip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
    marginRight: 8,
  },
  text: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.primary,
  },
});
