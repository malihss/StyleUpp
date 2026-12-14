// Détail d'une commande : suivi du statut, articles, livraison, paiement, annulation (Étudiant 4).
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import ScreenHeader from '../../components/ScreenHeader';
import AppButton from '../../components/AppButton';
import FeedbackToast from '../../components/FeedbackToast';
import PriceSummary from '../../components/cart/PriceSummary';
import ProductImage from '../../components/products/ProductImage';
import OrderTimeline from '../../components/orders/OrderTimeline';
import StatusBadge from '../../components/orders/StatusBadge';
import { ErrorView, LoadingView } from '../../components/StateView';
import { cartOrdersService } from '../../services/cartOrdersService';
import { categoryById, colorById, formatPrice } from '../../utils/catalog';
import { confirmAction } from '../../utils/dialogs';
import { canCancel, describePayment, formatOrderDate, nextStatus, statusMeta } from '../../utils/orderUtils';
import { useCart } from '../../context/CartContext';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function OrderDetailsScreen({ navigation, route }) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const { refreshCart } = useCart();
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(''); // '' | 'cancel' | 'advance'
  const [feedback, setFeedback] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrder(await cartOrdersService.getOrder(id));
      setStatus('ready');
    } catch (e) {
      setError(e.message || 'Impossible de charger la commande.');
      setStatus('error');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const run = async (kind, fn, successMessage) => {
    setBusy(kind);
    setFeedback(null);
    try {
      setOrder(await fn());
      setFeedback({ type: 'success', message: successMessage });
      refreshCart().catch(() => {}); // un article libéré peut redevenir achetable
    } catch (e) {
      setFeedback({ type: 'error', message: e.message || 'Action impossible.' });
      load(); // le statut a peut-être changé entre-temps
    } finally {
      setBusy('');
    }
  };

  const onCancel = async () => {
    const ok = await confirmAction({
      title: 'Annuler la commande ?',
      message: 'Les articles redeviendront disponibles et un paiement par carte sera remboursé.',
      confirmLabel: "Annuler la commande",
      destructive: true,
    });
    if (ok) run('cancel', () => cartOrdersService.cancelOrder(id), 'Commande annulée.');
  };

  const onAdvance = () =>
    run('advance', () => cartOrdersService.advanceOrder(id), 'Statut mis à jour (simulation).');

  if (status !== 'ready') {
    return (
      <View style={styles.root}>
        <ScreenHeader title="Commande" onBack={navigation.goBack} />
        {status === 'loading' ? <LoadingView label="Chargement de la commande…" /> : <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />}
      </View>
    );
  }

  const pay = describePayment(order.payment);
  const next = nextStatus(order.status);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Détail de la commande" onBack={navigation.goBack} />
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: Math.max(insets.bottom, 14) + 30 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={COLORS.primary} />}
      >
        <FeedbackToast feedback={feedback} onDismiss={() => setFeedback(null)} style={{ marginBottom: 12 }} />

        <View style={styles.headCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.number}>{order.orderNumber}</Text>
            <Text style={styles.date}>Passée le {formatOrderDate(order.createdAt)}</Text>
          </View>
          <StatusBadge status={order.status} />
        </View>
        <Text style={styles.statusDesc}>{statusMeta(order.status).description}</Text>

        <Text style={styles.section}>Suivi</Text>
        <View style={styles.card}>
          <OrderTimeline status={order.status} history={order.history} />
        </View>

        <Text style={styles.section}>Articles ({order.itemCount})</Text>
        <View style={[styles.card, { paddingVertical: 4 }]}>
          {order.items.map((l, i) => (
            <View key={l.productId} style={[styles.itemRow, i > 0 && styles.itemSep]}>
              <View style={styles.thumb}>
                <ProductImage product={{ images: l.image ? [l.image] : [], category: l.category, color: l.color }} iconSize={22} />
              </View>
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Text style={styles.itemTitle} numberOfLines={2}>{l.title}</Text>
                <Text style={styles.itemMeta} numberOfLines={1}>
                  {[categoryById(l.category)?.label, l.size ? `Taille ${l.size}` : null, colorById(l.color)?.label].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Text style={styles.itemPrice}>{formatPrice(l.price)}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.section}>Livraison</Text>
        <View style={styles.card}>
          <Text style={styles.addrName}>{order.shippingAddress.fullName}</Text>
          <Text style={styles.addrLine}>{order.shippingAddress.address}</Text>
          <Text style={styles.addrLine}>{order.shippingAddress.city}</Text>
          <Text style={styles.addrLine}>{order.shippingAddress.phone}</Text>
        </View>

        <Text style={styles.section}>Paiement</Text>
        <View style={styles.card}>
          <Row label="Mode" value={pay.method} />
          <Row label="État" value={pay.status} />
          {order.payment.reference ? <Row label="Référence" value={order.payment.reference} /> : null}
          {order.payment.simulated ? <Text style={styles.sim}>Paiement simulé (projet de démonstration).</Text> : null}
        </View>

        <PriceSummary subtotal={order.subtotal} shipping={order.shipping} total={order.total} itemCount={order.itemCount} style={{ marginTop: 14 }} />

        {canCancel(order.status) ? (
          <AppButton title="Annuler la commande" icon="close-circle-outline" variant="outline" onPress={onCancel} loading={busy === 'cancel'} disabled={!!busy} style={{ marginTop: 22 }} />
        ) : null}

        {next ? (
          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Mode démonstration</Text>
            <Text style={styles.demoText}>Sans vendeur ni transporteur réels, faites avancer la commande vous-même.</Text>
            <AppButton
              title={`Simuler : passer à « ${statusMeta(next).label} »`}
              icon="play-forward-outline"
              variant="outline"
              onPress={onAdvance}
              loading={busy === 'advance'}
              disabled={!!busy}
              style={{ height: 44, marginTop: 10 }}
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  headCard: { flexDirection: 'row', alignItems: 'center' },
  number: { fontFamily: FONTS.title, fontSize: 20, color: COLORS.text },
  date: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  statusDesc: { fontFamily: FONTS.regular, fontSize: 12.5, color: COLORS.textMuted, marginTop: 8 },
  section: { fontFamily: FONTS.title, fontSize: 16, color: COLORS.text, marginTop: 20, marginBottom: 10 },
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, padding: 14 },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  itemSep: { borderTopWidth: 1, borderTopColor: COLORS.border },
  thumb: { width: 52, height: 64, borderRadius: 10, overflow: 'hidden', backgroundColor: '#F2E9EA' },
  itemTitle: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.text },
  itemMeta: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  itemPrice: { fontFamily: FONTS.semibold, fontSize: 13.5, color: COLORS.primary },
  addrName: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text, marginBottom: 2 },
  addrLine: { fontFamily: FONTS.regular, fontSize: 13, color: '#5E5254', lineHeight: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textMuted },
  rowValue: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.text },
  sim: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 6, fontStyle: 'italic' },
  demoBox: { marginTop: 18, borderRadius: RADIUS.md, borderWidth: 1, borderStyle: 'dashed', borderColor: COLORS.accent, padding: 14 },
  demoTitle: { fontFamily: FONTS.semibold, fontSize: 12.5, color: COLORS.primary },
  demoText: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
});
