// Barre d'onglets flottante bordeaux : l'onglet actif devient une pastille blanche (icône + libellé).
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import { useMessages } from '../context/MessagesContext';
import { COLORS, FONTS, SHADOW } from '../utils/theme';

export const TAB_META = {
  Home: { label: 'Accueil', icon: 'home' },
  Cart: { label: 'Panier', icon: 'cart' },
  Favorites: { label: 'Favoris', icon: 'heart' },
  Messages: { label: 'Messages', icon: 'chatbubbles' },
  Profile: { label: 'Profil', icon: 'person' },
};

export default function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const { lineCount } = useCart(); // pastille du panier
  const { unreadCount } = useMessages(); // pastille des messages non lus
  const badges = { Cart: lineCount, Messages: unreadCount };
  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const meta = TAB_META[route.name] ?? { label: route.name, icon: 'ellipse' };
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            style={[styles.item, focused && styles.itemActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={
              route.name === 'Cart' && lineCount > 0
                ? `${meta.label}, ${lineCount} article${lineCount > 1 ? 's' : ''}`
                : route.name === 'Messages' && unreadCount > 0
                  ? `${meta.label}, ${unreadCount} non lu${unreadCount > 1 ? 's' : ''}`
                  : meta.label
            }
          >
            <Ionicons
              name={focused ? meta.icon : `${meta.icon}-outline`}
              size={20}
              color={focused ? COLORS.primary : COLORS.white}
            />
            {focused ? <Text style={styles.label}>{meta.label}</Text> : null}
            {badges[route.name] > 0 ? (
              <View style={[styles.badge, focused && styles.badgeFocused]}>
                <Text style={[styles.badgeText, focused && { color: COLORS.white }]}>{badges[route.name] > 9 ? '9+' : badges[route.name]}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 62,
    borderRadius: 31,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 7,
    ...SHADOW,
  },
  item: { height: 48, minWidth: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  itemActive: { backgroundColor: COLORS.white, paddingHorizontal: 16 },
  label: { fontFamily: FONTS.semibold, fontSize: 12.5, color: COLORS.primary, marginLeft: 6 },
  badge: { position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeFocused: { backgroundColor: COLORS.primary, top: 0, right: 2 },
  badgeText: { fontFamily: FONTS.semibold, fontSize: 10, color: COLORS.primary },
});
