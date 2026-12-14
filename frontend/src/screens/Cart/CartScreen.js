// Écran Panier (onglet) : articles sélectionnés, retrait, total, passage à la commande (Étudiant 4).
import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import ScreenHeader, { RoundButton } from '../../components/ScreenHeader';
import CartItemRow from '../../components/cart/CartItemRow';
import PriceSummary from '../../components/cart/PriceSummary';
import AppButton from '../../components/AppButton';
import FeedbackToast from '../../components/FeedbackToast';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { useCart } from '../../context/CartContext';
import { confirmAction, showMessage } from '../../utils/dialogs';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function CartScreen({ navigation }) {
  const { cart, status, error, feedback, clearFeedback, refreshCart, removeFromCart, clearCart } = useCart();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [checking, setChecking] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  // À chaque affichage de l'écran, on revérifie la disponibilité des articles.
  useFocusEffect(
    useCallback(() => {
      refreshCart().catch(() => {});
    }, [refreshCart])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshCart();
    } catch {
      // l'erreur est affichée par le contexte
    } finally {
      setRefreshing(false);
    }
  };

  const onRemove = async (item) => {
    setRemovingId(item.productId);
    try {
      await removeFromCart(item.productId);
    } catch {
      // message affiché dans le toast
    } finally {
      setRemovingId(null);
    }
  };

  const removeUnavailable = async () => {
    for (const l of cart.items.filter((i) => !i.available)) {
      try {
        await removeFromCart(l.productId);
      } catch {
        break;
      }
    }
  };

  const onClear = async () => {
    const ok = await confirmAction({
      title: 'Vider le panier ?',
      message: 'Tous les articles seront retirés de votre panier.',
      confirmLabel: 'Vider',
      destructive: true,
    });
    if (ok) clearCart().catch(() => {});
  };

  // Revalide le panier côté serveur avant d'ouvrir le paiement.
  const onCheckout = async () => {
    setChecking(true);
    try {
      const fresh = await refreshCart();
      if (fresh.unavailableCount > 0) {
        showMessage('Articles indisponibles', 'Certains articles ne sont plus disponibles. Retirez-les de votre panier pour continuer.');
        return;
      }
      if (fresh.itemCount === 0) return;
      navigation.navigate('Checkout');
    } catch (e) {
      showMessage('Connexion impossible', e.message || 'Impossible de vérifier votre panier. Réessayez.');
    } finally {
      setChecking(false);
    }
  };

  const items = cart.items;
  const tabBarSpace = Math.max(insets.bottom, 12) + 62 + 12;
  const hasItems = items.length > 0;
  const canOrder = cart.itemCount > 0 && cart.unavailableCount === 0;

  let empty = null;
  if (status === 'loading' && !hasItems) empty = <LoadingView label="Chargement de votre panier…" />;
  else if (status === 'error' && !hasItems) empty = <ErrorView message={error} onRetry={() => refreshCart().catch(() => {})} />;
  else {
    empty = (
      <EmptyView
        icon="cart-outline"
        title="Votre panier est vide"
        message="Parcourez le catalogue et ajoutez les pièces qui vous plaisent."
        actionLabel="Découvrir le catalogue"
        onAction={() => navigation.navigate('Catalog')}
      />
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader
        title="Mon panier"
        right={<RoundButton icon="receipt-outline" color={COLORS.primary} label="Mes commandes" onPress={() => navigation.navigate('MyOrders')} />}
      />
      <FeedbackToast feedback={feedback} onDismiss={clearFeedback} style={styles.toast} />

      {/* Erreur réseau alors qu'un panier est déjà affiché : bandeau + réessayer */}
      {status === 'error' && hasItems ? (
        <View style={styles.offline}>
          <Text style={styles.offlineText} numberOfLines={2}>{error}</Text>
          <Text style={styles.offlineLink} onPress={() => refreshCart().catch(() => {})}>Réessayer</Text>
        </View>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => item.productId}
        contentContainerStyle={[styles.list, { paddingBottom: tabBarSpace + (hasItems ? 150 : 20) }]}
        ListEmptyComponent={empty}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        ListHeaderComponent={
          hasItems ? (
            <View style={styles.headRow}>
              <Text style={styles.count}>
                {items.length} article{items.length > 1 ? 's' : ''}
              </Text>
              <Text style={styles.clear} onPress={onClear} accessibilityRole="button">
                Vider le panier
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <CartItemRow
            item={item}
            removing={removingId === item.productId}
            onPress={() => navigation.navigate('ProductDetails', { id: item.productId })}
            onRemove={() => onRemove(item)}
          />
        )}
        ListFooterComponent={
          hasItems ? (
            <View>
              {cart.unavailableCount > 0 ? (
                <View style={styles.unavailableBox}>
                  <Text style={styles.unavailableText}>
                    {cart.unavailableCount} article{cart.unavailableCount > 1 ? 's ne sont' : ' n’est'} plus disponible{cart.unavailableCount > 1 ? 's' : ''}. Il{cart.unavailableCount > 1 ? 's ne sont' : ' n’est'} pas compté{cart.unavailableCount > 1 ? 's' : ''} dans le total.
                  </Text>
                  <AppButton title="Retirer les articles indisponibles" variant="outline" onPress={removeUnavailable} style={{ height: 44, marginTop: 10 }} />
                </View>
              ) : null}
              <PriceSummary
                subtotal={cart.subtotal}
                shipping={cart.shipping}
                total={cart.total}
                itemCount={cart.itemCount}
                missingForFreeShipping={cart.missingForFreeShipping}
              />
            </View>
          ) : null
        }
      />

      {hasItems ? (
        <View style={[styles.bar, { bottom: tabBarSpace - 6 }]}>
          <View>
            <Text style={styles.barLabel}>Total</Text>
            <Text style={styles.barTotal}>{cart.itemCount > 0 ? `${cart.total.toLocaleString('fr-FR')} DH` : '—'}</Text>
          </View>
          <AppButton
            title="Passer la commande"
            icon="lock-closed-outline"
            onPress={onCheckout}
            loading={checking}
            disabled={!canOrder}
            style={{ flex: 1, marginLeft: 16, height: 48 }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  toast: { marginHorizontal: 18, marginBottom: 8 },
  list: { paddingHorizontal: 18, paddingTop: 6, flexGrow: 1 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  count: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textMuted },
  clear: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.error },
  unavailableBox: { backgroundColor: COLORS.errorBg, borderRadius: RADIUS.md, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#F2B8B5' },
  unavailableText: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.error, lineHeight: 18 },
  offline: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.errorBg, marginHorizontal: 18, marginBottom: 8, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  offlineText: { flex: 1, fontFamily: FONTS.regular, fontSize: 12, color: COLORS.error },
  offlineLink: { fontFamily: FONTS.semibold, fontSize: 12.5, color: COLORS.primary, marginLeft: 10 },
  bar: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    paddingLeft: 16,
    shadowColor: '#6B1428',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  barLabel: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted },
  barTotal: { fontFamily: FONTS.semibold, fontSize: 18, color: COLORS.primary },
});
