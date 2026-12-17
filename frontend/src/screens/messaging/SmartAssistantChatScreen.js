import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { RoundButton } from '../../components/ScreenHeader';
import ChatBubble from '../../components/chat/ChatBubble';
import ChatInput from '../../components/chat/ChatInput';
import { useAuth } from '../../context/AuthContext';
import { useFavoritesOutfits } from '../../context/FavoritesOutfitsContext';
import { useCart } from '../../context/CartContext';
import { productService } from '../../services/productService';
import { favoritesOutfitsService } from '../../services/favoritesOutfitsService';
import { cartOrdersService } from '../../services/cartOrdersService';
import { smartAssistantService } from '../../services/smartAssistantService';
import {
  clearAssistantHistory,
  getAssistantConversationState,
  saveAssistantConversation,
  startAssistantConversation,
} from '../../utils/storage';
import { confirmAction, showMessage } from '../../utils/dialogs';
import { COLORS, FONTS } from '../../utils/theme';

const createWelcomeMessage = () => ({
  id: 'welcome',
  content: 'Assistant StyleUp\nBonjour ! ✨ Je suis votre assistant shopping StyleUp.\n\nJe peux vous aider à :\n• Trouver des articles qui correspondent à votre style.\n• Composer des tenues.\n• Consulter vos favoris et commandes.\n• Découvrir des articles selon votre budget.\n\nQue souhaitez-vous faire aujourd’hui ?',
  createdAt: new Date().toISOString(),
  assistant: true,
});

export default function SmartAssistantChatScreen({ navigation }) {
  const { user } = useAuth();
  const { favorites, outfits } = useFavoritesOutfits();
  const { cart } = useCart();
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const listRef = useRef(null);

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    setHistoryLoaded(false);
    (async () => {
      try {
      const savedState = await getAssistantConversationState(user?.id);
        if (cancelled) return;
      const active = savedState.sessions.find((session) => session.id === savedState.activeSessionId);
      setSessionId(savedState.activeSessionId);
      const loadedMessages = active?.messages?.length ? active.messages : [createWelcomeMessage()];
      if (loadedMessages[0]?.id === 'welcome') {
        loadedMessages[0] = createWelcomeMessage();
      }
      setMessages(loadedMessages);
      } catch (_error) {
        if (!cancelled) setMessages([createWelcomeMessage()]);
      } finally {
        if (!cancelled) setHistoryLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]));

  const updateMessages = useCallback((updater) => {
    setMessages((current) => {
      const next = typeof updater === 'function' ? updater(current) : updater;
      if (historyLoaded && sessionId) {
        saveAssistantConversation(user?.id, sessionId, next).catch(() => {});
      }
      return next;
    });
  }, [historyLoaded, sessionId, user?.id]);

  useEffect(() => {
    if (historyLoaded && sessionId) {
      saveAssistantConversation(user?.id, sessionId, messages).catch(() => {});
    }
  }, [historyLoaded, messages, sessionId, user?.id]);

  const startNewConversation = async () => {
    if (sending) return;
    const confirmed = await confirmAction({
      title: 'Nouvelle conversation',
      message: 'La discussion actuelle sera conservée séparément. Voulez-vous ouvrir une nouvelle conversation ?',
      confirmLabel: 'Nouvelle',
    });
    if (!confirmed) return;
    const newSessionId = await startAssistantConversation(user?.id);
    setSessionId(newSessionId);
    setMessages([createWelcomeMessage()]);
    setDraft('');
    requestAnimationFrame(() => listRef.current?.scrollToEnd?.({ animated: false }));
  };

  const clearHistory = async () => {
    const confirmed = await confirmAction({
      title: 'Effacer la discussion ?',
      message: 'Tout l’historique de l’assistant pour ce compte sera supprimé.',
      confirmLabel: 'Effacer',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await clearAssistantHistory(user?.id);
    } catch (_error) {
      // The on-screen reset remains usable even if AsyncStorage is temporarily unavailable.
    }
    const newSessionId = await startAssistantConversation(user?.id);
    setSessionId(newSessionId);
    setMessages([createWelcomeMessage()]);
    setDraft('');
  };

  const ask = async (question) => {
    const text = String(question || '').trim();
    if (!text || sending) return;
    setSending(true);
    setDraft('');
    updateMessages((current) => [...current, { id: `q_${Date.now()}`, content: text, createdAt: new Date().toISOString(), senderId: user?.id }]);

    try {
      const [products, liveFavorites, liveOutfits, liveCart, orders] = await Promise.all([
        productService.list({}).catch(() => []),
        favoritesOutfitsService.getFavorites().then((value) => value.items || []).catch(() => favorites),
        favoritesOutfitsService.listOutfits().catch(() => outfits),
        cartOrdersService.getCart().catch(() => cart),
        cartOrdersService.listOrders().catch(() => []),
      ]);
      const mine = await productService.listMine().catch(() => products.filter((p) => p.sellerId === user?.id));
      const combinedProducts = [...new Map([...products, ...mine].map((p) => [p.id, p])).values()];
      const result = await smartAssistantService.ask(text, {
        user,
        products: combinedProducts,
        favorites: liveFavorites,
        outfits: liveOutfits,
        cart: liveCart,
        orders,
      }, messages.slice(-12).map((message) => ({
        role: message.assistant ? 'assistant' : 'user',
        content: message.content,
      })));
      updateMessages((current) => [
        ...current,
        { id: `a_${Date.now()}`, content: result.answer, createdAt: new Date().toISOString(), assistant: true, products: result.products || [] },
      ]);
    } catch (error) {
      showMessage(
        'Erreur de l’assistant',
        error?.message || 'La réponse de Gemini n’a pas pu être obtenue. Veuillez réessayer.'
      );
    } finally {
      setSending(false);
      requestAnimationFrame(() => listRef.current?.scrollToEnd?.({ animated: true }));
    }
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { width: '100%' }]}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <RoundButton icon="chevron-back" onPress={navigation.goBack} label="Retour" />
        <View style={styles.titleWrap}>
          <Ionicons name="sparkles" size={17} color={COLORS.primary} />
          <Text style={styles.title}>Assistant StyleUp</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nouvelle conversation"
          onPress={startNewConversation}
          disabled={sending}
          style={({ pressed }) => [styles.newConversation, pressed && { opacity: 0.75 }]}
        >
          <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
          <Text style={styles.newConversationText}>Nouvelle conversation</Text>
        </Pressable>
        <RoundButton icon="trash-outline" onPress={clearHistory} label="Effacer l’historique" />
      </View>

      <KeyboardAvoidingView
        style={[styles.keyboardView, { width: '100%' }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <FlatList
          ref={listRef}
          style={styles.messageList}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => listRef.current?.scrollToEnd?.({ animated: false })}
          renderItem={({ item }) => <ChatBubble message={item} isMine={!!item.senderId} isAssistant={item.assistant} navigation={navigation} />}
        />
        {sending ? (
          <View style={styles.thinking}><ActivityIndicator size="small" color={COLORS.primary} /><Text style={styles.thinkingText}>Analyse des données réelles…</Text></View>
        ) : null}
        <View style={styles.bottomZone}>
          <ChatInput value={draft} onChangeText={setDraft} onSend={() => ask(draft)} sending={sending} placeholder="Posez votre question…" />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', backgroundColor: COLORS.background },
  header: { height: 58, width: '100%', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  title: { fontFamily: FONTS.title, fontSize: 17, color: COLORS.primary },
  newConversation: {
    height: 40,
    maxWidth: 150,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    marginRight: 6,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  newConversationText: { flexShrink: 1, fontFamily: FONTS.semibold, fontSize: 10.5, lineHeight: 14, color: COLORS.primary, textAlign: 'center' },
  keyboardView: { flex: 1, width: '100%' },
  messageList: { flex: 1, width: '100%' },
  messages: { paddingTop: 8, paddingBottom: 8, paddingHorizontal: 14 },
  bottomZone: { flexShrink: 0, width: '100%' },
  thinking: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexShrink: 0, gap: 8, paddingBottom: 4 },
  thinkingText: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted },
});
