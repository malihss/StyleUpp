// Conversation acheteur ↔ vendeur à propos d'un article (Étudiant 5).
// - L'acheteur peut faire une offre ; le vendeur l'accepte ou la refuse.
// - Une offre acceptée fixe le prix dans le panier de l'acheteur.
// - Rafraîchissement automatique toutes les 5 s tant que l'écran est ouvert.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from '../../components/ScreenHeader';
import AppButton from '../../components/AppButton';
import ProductImage from '../../components/products/ProductImage';
import FeedbackToast from '../../components/FeedbackToast';
import OfferModal from '../../components/chat/OfferModal';
import { ErrorView, LoadingView } from '../../components/StateView';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useMessages } from '../../context/MessagesContext';
import { messagingService } from '../../services/messagingService';
import { formatPrice } from '../../utils/catalog';
import { OFFER_STATUS } from '../../utils/messaging';
import { showMessage } from '../../utils/dialogs';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

const POLL_MS = 5000;
const QUICK_MESSAGES = ['Bonjour, est-il toujours disponible ?', 'Pouvez-vous m’envoyer plus de photos ?', 'Quelles sont les mesures ?'];

const timeOf = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

function OfferCard({ message, mine, isSeller, canBuy, inCart, onRespond, onAddToCart, busy }) {
  const status = OFFER_STATUS[message.offer.status] ?? OFFER_STATUS.pending;
  return (
    <View style={[styles.offer, mine ? styles.offerMine : styles.offerTheirs]}>
      <View style={styles.offerHead}>
        <Ionicons name="pricetag" size={15} color={COLORS.primary} />
        <Text style={styles.offerLabel}>{mine ? 'Votre offre' : 'Offre reçue'}</Text>
      </View>
      <Text style={styles.offerAmount}>{formatPrice(message.offer.amount)}</Text>
      <View style={[styles.status, { backgroundColor: status.bg }]}>
        <Ionicons name={status.icon} size={13} color={status.color} />
        <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
      </View>
      {isSeller && message.offer.status === 'pending' ? (
        <View style={styles.offerActions}>
          <AppButton title="Refuser" variant="outline" onPress={() => onRespond(message, 'decline')} disabled={busy} style={{ flex: 1 }} />
          <AppButton title="Accepter" onPress={() => onRespond(message, 'accept')} loading={busy} style={{ flex: 1 }} />
        </View>
      ) : null}
      {!isSeller && message.offer.status === 'accepted' && canBuy ? (
        <AppButton
          title={inCart ? 'Voir mon panier' : `Ajouter au panier · ${formatPrice(message.offer.amount)}`}
          icon={inCart ? 'cart' : 'cart-outline'}
          variant={inCart ? 'outline' : 'primary'}
          onPress={onAddToCart}
          loading={busy}
          style={{ marginTop: 10 }}
        />
      ) : null}
      <Text style={styles.offerTime}>{timeOf(message.createdAt)}</Text>
    </View>
  );
}

export default function ChatScreen({ navigation, route }) {
  const { conversationId, openOffer = false } = route.params;
  const { user } = useAuth();
  const { refreshUnread } = useMessages();
  const { addToCart, isInCart, refreshCart, feedback, clearFeedback } = useCart();
  const insets = useSafeAreaInsets();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const listRef = useRef(null);
  const offerOpened = useRef(false);

  const load = useCallback(async () => {
    try {
      const [conv, msgs] = await Promise.all([messagingService.getConversation(conversationId), messagingService.listMessages(conversationId)]);
      setConversation(conv);
      setMessages(msgs);
      setStatus('ready');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, [conversationId]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, POLL_MS);
      return () => {
        clearInterval(timer);
        refreshUnread();
      };
    }, [load, refreshUnread])
  );

  // Ouverture directe de la fenêtre d'offre depuis la page de l'article
  useEffect(() => {
    if (openOffer && status === 'ready' && !offerOpened.current && conversation?.myRole === 'buyer' && !conversation?.product?.sold) {
      offerOpened.current = true;
      setOfferOpen(true);
    }
  }, [openOffer, status, conversation]);

  useEffect(() => {
    if (messages.length) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
  }, [messages.length]);

  const send = async (value = text) => {
    const clean = value.trim();
    if (!clean || sending) return;
    setSending(true);
    setText('');
    try {
      await messagingService.send(conversationId, clean);
      await load();
    } catch (e) {
      setText(clean);
      showMessage('Message non envoyé', e.message);
    } finally {
      setSending(false);
    }
  };

  const submitOffer = async (amount) => {
    await messagingService.makeOffer(conversationId, amount); // l'erreur est affichée dans la fenêtre
    setOfferOpen(false);
    await load();
    refreshCart(); // si l'offre est acceptée tout de suite (vendeur de démo), le panier change de prix
  };

  const respond = async (message, action) => {
    setBusyId(message.id);
    try {
      await messagingService.respondToOffer(conversationId, message.id, action);
      await load();
    } catch (e) {
      showMessage('Erreur', e.message);
    } finally {
      setBusyId(null);
    }
  };

  const addAcceptedToCart = async (message) => {
    if (isInCart(conversation.product.id)) {
      await refreshCart();
      return navigation.navigate('MainTabs', { screen: 'Cart' });
    }
    setBusyId(message.id);
    try {
      await addToCart(conversation.product);
    } catch {
      // message affiché par le toast du panier
    } finally {
      setBusyId(null);
    }
  };

  if (status !== 'ready') {
    return (
      <View style={styles.root}>
        <ScreenHeader title="Conversation" onBack={navigation.goBack} />
        {status === 'loading' ? <LoadingView /> : <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />}
      </View>
    );
  }

  const product = conversation.product;
  const isSeller = conversation.myRole === 'seller';
  const canBuy = !!product && !product.sold && !isSeller;
  const accepted = [...messages].reverse().find((m) => m.type === 'offer' && m.offer?.status === 'accepted');

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title={conversation.otherName} onBack={navigation.goBack} />

      {product ? (
        <Pressable style={styles.product} onPress={() => navigation.navigate('ProductDetails', { id: product.id })} accessibilityRole="button">
          <View style={styles.productImg}>
            <ProductImage product={product} iconSize={22} />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.productTitle} numberOfLines={1}>
              {product.title}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[styles.productPrice, accepted && !product.sold && styles.strike]}>{formatPrice(product.price)}</Text>
              {accepted && !product.sold ? <Text style={styles.productPrice}>{formatPrice(accepted.offer.amount)}</Text> : null}
            </View>
          </View>
          {product.sold ? (
            <View style={styles.soldPill}>
              <Text style={styles.soldPillText}>Vendu</Text>
            </View>
          ) : (
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          )}
        </Pressable>
      ) : null}

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            !isSeller ? (
              <View style={styles.quick}>
                <Text style={styles.quickTitle}>Démarrez la conversation</Text>
                {QUICK_MESSAGES.map((q) => (
                  <Pressable key={q} style={styles.quickChip} onPress={() => send(q)}>
                    <Text style={styles.quickText}>{q}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null
          }
          renderItem={({ item: m }) => {
            const mine = m.senderId === user?.id;
            if (m.type === 'system') {
              return (
                <View style={styles.system}>
                  <Text style={styles.systemText}>{m.content}</Text>
                </View>
              );
            }
            if (m.type === 'offer') {
              return (
                <OfferCard
                  message={m}
                  mine={mine}
                  isSeller={isSeller}
                  canBuy={canBuy && m.id === accepted?.id}
                  inCart={product ? isInCart(product.id) : false}
                  busy={busyId === m.id}
                  onRespond={respond}
                  onAddToCart={() => addAcceptedToCart(m)}
                />
              );
            }
            return (
              <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <Text style={[styles.msg, mine && { color: COLORS.white }]}>{m.content}</Text>
                <Text style={[styles.time, mine && { color: 'rgba(255,255,255,0.7)' }]}>{timeOf(m.createdAt)}</Text>
              </View>
            );
          }}
        />

        <FeedbackToast feedback={feedback} onDismiss={clearFeedback} style={{ marginHorizontal: 14, marginBottom: 8 }} />

        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {canBuy ? (
            <Pressable style={styles.offerBtn} onPress={() => setOfferOpen(true)} accessibilityLabel="Faire une offre">
              <Ionicons name="pricetag-outline" size={19} color={COLORS.primary} />
            </Pressable>
          ) : null}
          <TextInput
            style={styles.input}
            placeholder="Écrire un message…"
            placeholderTextColor={COLORS.placeholder}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={2000}
            accessibilityLabel="Message"
          />
          <Pressable
            style={[styles.send, (!text.trim() || sending) && { opacity: 0.5 }]}
            onPress={() => send()}
            disabled={!text.trim() || sending}
            accessibilityLabel="Envoyer le message"
          >
            <Ionicons name="send" size={18} color={COLORS.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {product ? <OfferModal visible={offerOpen} price={product.price} onClose={() => setOfferOpen(false)} onSubmit={submitOffer} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  product: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, marginHorizontal: 18, borderRadius: RADIUS.md, padding: 10 },
  productImg: { width: 42, height: 52, borderRadius: 8, overflow: 'hidden', backgroundColor: '#F2E9EA' },
  productTitle: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.text },
  productPrice: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary, marginTop: 2 },
  strike: { textDecorationLine: 'line-through', color: COLORS.textMuted, fontFamily: FONTS.regular },
  soldPill: { backgroundColor: COLORS.text, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  soldPillText: { fontFamily: FONTS.semibold, fontSize: 11, color: COLORS.white },
  list: { padding: 18, flexGrow: 1 },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, marginBottom: 8 },
  mine: { alignSelf: 'flex-end', backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: COLORS.surface, borderBottomLeftRadius: 4 },
  msg: { fontFamily: FONTS.regular, fontSize: 13.5, color: COLORS.text, lineHeight: 19 },
  time: { fontFamily: FONTS.regular, fontSize: 10, color: COLORS.textMuted, marginTop: 3, alignSelf: 'flex-end' },
  system: { alignSelf: 'center', backgroundColor: '#F1E6E8', borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 6, marginVertical: 6, maxWidth: '90%' },
  systemText: { fontFamily: FONTS.medium, fontSize: 11.5, color: COLORS.primary, textAlign: 'center' },
  offer: { width: '78%', backgroundColor: COLORS.surface, borderRadius: 18, padding: 14, marginBottom: 8, borderWidth: 1.5, borderColor: COLORS.accent },
  offerMine: { alignSelf: 'flex-end' },
  offerTheirs: { alignSelf: 'flex-start' },
  offerHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  offerLabel: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.textMuted },
  offerAmount: { fontFamily: FONTS.title, fontSize: 26, color: COLORS.primary, marginTop: 4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: RADIUS.pill, paddingHorizontal: 9, paddingVertical: 3, marginTop: 6 },
  statusText: { fontFamily: FONTS.semibold, fontSize: 11 },
  offerActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  offerTime: { fontFamily: FONTS.regular, fontSize: 10, color: COLORS.textMuted, marginTop: 8, alignSelf: 'flex-end' },
  quick: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-end' },
  quickTitle: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textMuted, marginBottom: 8 },
  quickChip: { borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 8, marginBottom: 8 },
  quickText: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.primary },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  offerBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    backgroundColor: COLORS.input,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.text,
    outlineStyle: 'none',
  },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
});
