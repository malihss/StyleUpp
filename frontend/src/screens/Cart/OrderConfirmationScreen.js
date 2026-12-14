// Confirmation de commande (après enregistrement via l'API) - Étudiant 4.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../../components/AppButton';
import PriceSummary from '../../components/cart/PriceSummary';
import StatusBadge from '../../components/orders/StatusBadge';
import { ErrorView, LoadingView } from '../../components/StateView';
import { cartOrdersService } from '../../services/cartOrdersService';
import { describePayment, formatOrderDate } from '../../utils/orderUtils';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function OrderConfirmationScreen({ navigation, route }) {
  const { orderId, order: passed } = route.params || {};
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState(passed || null);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      setOrder(await cartOrdersService.getOrder(orderId));
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    if (!order && orderId) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!order) {
    return (
      <View style={[styles.root, { justifyContent: 'center' }]}>
        {error ? <ErrorView message={error} onRetry={load} /> : <LoadingView label="Chargement de votre commande…" />}
        {error ? <AppButton title="Aller à mes commandes" variant="outline" onPress={() => navigation.replace('MyOrders')} style={{ marginHorizontal: 40 }} /> : null}
      </View>
    );
  }

  const pay = describePayment(order.payment);
  const goHome = () => navigation.navigate('MainTabs', { screen: 'Home' });

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ padding: 22, paddingTop: Math.max(insets.top, 20) + 24, paddingBottom: Math.max(insets.bottom, 14) + 24 }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.check}>
            <Ionicons name="checkmark" size={42} color={COLORS.white} />
          </View>
          <Text style={styles.title}>Merci pour votre commande !</Text>
          <Text style={styles.subtitle}>
            {order.payment.method === 'card'
              ? 'Votre paiement (simulé) a été accepté et votre commande est enregistrée.'
              : 'Votre commande est enregistrée. Vous réglerez à la livraison.'}
          </Text>
        </View>

        <View style={styles.card}>
          <Line label="N° de commande" value={order.orderNumber} bold />
          <Line label="Date" value={formatOrderDate(order.createdAt)} />
          <View style={styles.line}>
            <Text style={styles.lineLabel}>Statut</Text>
            <StatusBadge status={order.status} />
          </View>
          <Line label="Paiement" value={`${pay.method} · ${pay.status}`} />
          <Line label="Livraison à" value={`${order.shippingAddress.fullName}\n${order.shippingAddress.address}, ${order.shippingAddress.city}`} multiline />
        </View>

        <PriceSummary subtotal={order.subtotal} shipping={order.shipping} total={order.total} itemCount={order.itemCount} style={{ marginTop: 14 }} />

        <AppButton title="Voir ma commande" icon="receipt-outline" onPress={() => navigation.replace('OrderDetails', { id: order.id })} style={{ marginTop: 22 }} />
        <AppButton title="Continuer mes achats" variant="outline" onPress={goHome} style={{ marginTop: 12 }} />
      </ScrollView>
    </View>
  );
}

function Line({ label, value, bold, multiline }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={[styles.lineValue, bold && { fontFamily: FONTS.semibold, color: COLORS.primary }, multiline && { textAlign: 'right' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  hero: { alignItems: 'center', marginBottom: 22 },
  check: { width: 84, height: 84, borderRadius: 42, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontFamily: FONTS.title, fontSize: 24, color: COLORS.text, textAlign: 'center' },
  subtitle: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginTop: 8, lineHeight: 19, paddingHorizontal: 10 },
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, padding: 16 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 6, gap: 14 },
  lineLabel: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textMuted },
  lineValue: { flex: 1, textAlign: 'right', fontFamily: FONTS.medium, fontSize: 13, color: COLORS.text },
});
