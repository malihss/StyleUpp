import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../../utils/theme';
import ChatProductCard from './ChatProductCard';

export default function ChatBubble({ message, isMine, isAssistant = false, navigation }) {
  const date = message.createdAt ? new Date(message.createdAt) : null;
  const time = date && !Number.isNaN(date.getTime())
    ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <View style={[styles.row, isMine ? styles.mine : styles.theirs]}>
      {isMine ? (
        <View style={[styles.bubble, styles.mineBubble]}>
          <Text style={[styles.text, isMine ? styles.mineText : styles.theirsText]}>{message.content || message.answer}</Text>
          {time ? <Text style={[styles.time, isMine ? styles.mineTime : styles.theirsTime]}>{time}</Text> : null}
        </View>
      ) : (
        <View style={styles.receivedContent}>
          <View style={[styles.bubble, isAssistant ? styles.assistantBubble : styles.theirsBubble]}>
            <Text style={[styles.text, styles.theirsText]}>{message.content || message.answer}</Text>
            {time ? <Text style={[styles.time, styles.theirsTime]}>{time}</Text> : null}
          </View>
        {isAssistant && Array.isArray(message.products) && message.products.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.products}
          >
            {message.products.map((product) => (
              <ChatProductCard
                key={product.id}
                product={product}
                onPress={navigation && product.id ? () => navigation.navigate('ProductDetails', { id: product.id }) : undefined}
              />
            ))}
          </ScrollView>
        ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%', flexDirection: 'row', marginVertical: 4 },
  mine: { justifyContent: 'flex-end' },
  theirs: { justifyContent: 'flex-start' },
  receivedContent: { width: '92%', alignItems: 'flex-start' },
  bubble: {
    width: '100%',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  mineBubble: { alignSelf: 'flex-end', width: '100%', minWidth: '65%', maxWidth: '88%', backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  theirsBubble: { alignSelf: 'flex-start', width: '100%', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4 },
  assistantBubble: { alignSelf: 'flex-start', width: '100%', backgroundColor: '#F3E7E9', borderBottomLeftRadius: 4 },
  text: { fontFamily: FONTS.regular, fontSize: 13.5, lineHeight: 20 },
  mineText: { color: COLORS.white },
  theirsText: { color: COLORS.text },
  time: { fontFamily: FONTS.regular, fontSize: 9.5, marginTop: 5 },
  mineTime: { color: 'rgba(255,255,255,0.75)', textAlign: 'right' },
  theirsTime: { color: COLORS.textMuted },
  products: { gap: 8, paddingTop: 8, paddingRight: 14 },
});
