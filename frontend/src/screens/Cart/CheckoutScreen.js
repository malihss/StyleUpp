// Écran de validation de commande : livraison, paiement (simulé), récapitulatif, enregistrement via l'API (Étudiant 4).
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from '../../components/ScreenHeader';
import AppInput from '../../components/AppInput';
import AppButton from '../../components/AppButton';
import ErrorBanner from '../../components/ErrorBanner';
import PriceSummary from '../../components/cart/PriceSummary';
import ProductImage from '../../components/products/ProductImage';
import { EmptyView } from '../../components/StateView';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { cartOrdersService, simulatePayment } from '../../services/cartOrdersService';
import { formatPrice } from '../../utils/catalog';
import { showMessage } from '../../utils/dialogs';
import { PAYMENT_METHODS, formatCardNumber, formatExpiry, validateCard, validateShipping } from '../../utils/orderUtils';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function CheckoutScreen({ navigation }) {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const insets = useSafeAreaInsets();
  const submittingRef = useRef(false); // empêche le double envoi (double appui)

  const [shipping, setShipping] = useState({
    fullName: `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim(),
    phone: user?.phone ?? '',
    address: user?.address ?? '',
    city: '',
  });
  const [method, setMethod] = useState('card');
  const [card, setCard] = useState({ holder: '', number: '', expiry: '', cvc: '' });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(''); // libellé de l'étape en cours

  const setS = (k) => (v) => setShipping((s) => ({ ...s, [k]: v }));
  const setC = (k, fmt = (v) => v) => (v) => setCard((c) => ({ ...c, [k]: fmt(v) }));

  const available = cart.items.filter((l) => l.available);

  // Panier vide (ex. : commande déjà passée, retour arrière) : rien à valider.
  if (available.length === 0) {
    return (
      <View style={styles.root}>
        <ScreenHeader title="Commande" onBack={navigation.goBack} />
        <EmptyView
          icon="cart-outline"
          title="Aucun article à commander"
          message="Votre panier est vide ou ses articles ne sont plus disponibles."
          actionLabel="Retour au panier"
          onAction={() => navigation.navigate('MainTabs', { screen: 'Cart' })}
        />
      </View>
    );
  }

  const onSubmit = async () => {
    if (submittingRef.current) return;
    setBanner('');

    const shipRes = validateShipping(shipping);
    const cardRes = method === 'card' ? validateCard(card) : { valid: true, errors: {} };
    const allErrors = { ...shipRes.errors, ...(method === 'card' ? Object.fromEntries(Object.entries(cardRes.errors).map(([k, v]) => [`card_${k}`, v])) : {}) };
    setErrors(allErrors);
    if (!shipRes.valid || !cardRes.valid) {
      setBanner('Veuillez corriger les champs en rouge.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      // 1) Paiement simulé (aucun service de paiement réel)
      setStep(method === 'card' ? 'Paiement en cours…' : 'Enregistrement…');
      const payment = await simulatePayment({ method, card });

      // 2) Enregistrement de la commande via l'API REST
      setStep('Enregistrement de la commande…');
      const order = await cartOrdersService.createOrder({ shipping, payment });

      refreshCart().catch(() => {}); // le serveur a vidé le panier
      navigation.replace('OrderConfirmation', { orderId: order.id, order });
    } catch (e) {
      if (e.name === 'PaymentDeclined') {
        setBanner(e.message);
      } else if (e.status === 409) {
        // Un article n'est plus disponible : on met le panier à jour et on y retourne.
        await refreshCart().catch(() => {});
        showMessage('Article indisponible', e.message);
        navigation.goBack();
      } else if (e.status === 0) {
        setBanner(`${e.message} Votre commande n'a pas été enregistrée et aucun montant n'a été débité.`);
      } else if (e.status === 400 && e.details?.errors) {
        setErrors(e.details.errors);
        setBanner(e.message);
      } else {
        setBanner(e.message || "Impossible d'enregistrer la commande. Réessayez.");
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      setStep('');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <ScreenHeader title="Valider la commande" onBack={navigation.goBack} />
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: Math.max(insets.bottom, 14) + 30 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ErrorBanner message={banner} />

        <Text style={styles.section}>Votre commande</Text>
        <View style={styles.itemsCard}>
          {available.map((l, i) => (
            <View key={l.productId} style={[styles.itemRow, i > 0 && styles.itemSep]}>
              <View style={styles.thumb}>
                <ProductImage product={{ images: l.image ? [l.image] : [], category: l.category, color: l.color }} iconSize={20} />
              </View>
              <Text style={styles.itemTitle} numberOfLines={1}>{l.title}</Text>
              <Text style={styles.itemPrice}>{formatPrice(l.price)}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.section}>Livraison</Text>
        <AppInput label="Nom complet" icon="person-outline" value={shipping.fullName} onChangeText={setS('fullName')} error={errors.fullName} autoCapitalize="words" />
        <AppInput label="Téléphone" icon="call-outline" value={shipping.phone} onChangeText={setS('phone')} error={errors.phone} keyboardType="phone-pad" placeholder="+212 6 00 00 00 00" />
        <AppInput label="Adresse" icon="location-outline" value={shipping.address} onChangeText={setS('address')} error={errors.address} placeholder="N°, rue, quartier" />
        <AppInput label="Ville" icon="business-outline" value={shipping.city} onChangeText={setS('city')} error={errors.city} autoCapitalize="words" placeholder="Casablanca" />

        <Text style={styles.section}>Paiement</Text>
        {PAYMENT_METHODS.map((m) => {
          const selected = method === m.id;
          return (
            <Pressable key={m.id} onPress={() => setMethod(m.id)} style={[styles.method, selected && styles.methodSelected]} accessibilityRole="radio" accessibilityState={{ selected }}>
              <Ionicons name={m.icon} size={22} color={selected ? COLORS.primary : COLORS.textMuted} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.methodLabel}>{m.label}</Text>
                <Text style={styles.methodHint}>{m.hint}</Text>
              </View>
              <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={20} color={selected ? COLORS.primary : COLORS.placeholder} />
            </Pressable>
          );
        })}

        {method === 'card' ? (
          <View style={{ marginTop: 6 }}>
            <View style={styles.simBox}>
              <Ionicons name="information-circle-outline" size={16} color={COLORS.primary} />
              <Text style={styles.simText}>
                Paiement simulé : aucune somme n'est débitée. Testez avec 4242 4242 4242 4242 (accepté) ou 4000 0000 0000 0002 (refusé).
              </Text>
            </View>
            <AppInput label="Titulaire de la carte" icon="person-outline" value={card.holder} onChangeText={setC('holder')} error={errors.card_holder} autoCapitalize="characters" />
            <AppInput label="Numéro de carte" icon="card-outline" value={card.number} onChangeText={setC('number', formatCardNumber)} error={errors.card_number} keyboardType="number-pad" placeholder="0000 0000 0000 0000" maxLength={23} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <AppInput style={{ flex: 1 }} label="Expiration" value={card.expiry} onChangeText={setC('expiry', formatExpiry)} error={errors.card_expiry} keyboardType="number-pad" placeholder="MM/AA" maxLength={5} />
              <AppInput style={{ flex: 1 }} label="CVC" value={card.cvc} onChangeText={setC('cvc', (v) => v.replace(/\D/g, '').slice(0, 4))} error={errors.card_cvc} keyboardType="number-pad" placeholder="123" secure maxLength={4} />
            </View>
          </View>
        ) : null}

        <Text style={styles.section}>Récapitulatif</Text>
        <PriceSummary subtotal={cart.subtotal} shipping={cart.shipping} total={cart.total} itemCount={cart.itemCount} />

        <AppButton
          title={submitting ? step || 'Traitement…' : method === 'card' ? `Payer ${formatPrice(cart.total)}` : 'Confirmer la commande'}
          icon={submitting ? undefined : 'lock-closed-outline'}
          onPress={onSubmit}
          loading={submitting}
          style={{ marginTop: 20 }}
        />
        {submitting ? <Text style={styles.wait}>{step}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  section: { fontFamily: FONTS.title, fontSize: 16, color: COLORS.text, marginTop: 14, marginBottom: 10 },
  itemsCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12 },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  itemSep: { borderTopWidth: 1, borderTopColor: COLORS.border },
  thumb: { width: 40, height: 48, borderRadius: 8, overflow: 'hidden', backgroundColor: '#F2E9EA' },
  itemTitle: { flex: 1, marginHorizontal: 12, fontFamily: FONTS.medium, fontSize: 13, color: COLORS.text },
  itemPrice: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary },
  method: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: COLORS.border, padding: 14, marginBottom: 10 },
  methodSelected: { borderColor: COLORS.primary, backgroundColor: '#FBF1F3' },
  methodLabel: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  methodHint: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
  simBox: { flexDirection: 'row', gap: 8, backgroundColor: '#F5ECED', borderRadius: 12, padding: 12, marginBottom: 14 },
  simText: { flex: 1, fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.primary, lineHeight: 17 },
  wait: { textAlign: 'center', fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textMuted, marginTop: 10 },
});
