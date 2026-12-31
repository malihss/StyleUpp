// Onglet Messages (Étudiant 5) : accès à l'assistant StyleUp + conversations avec les acheteurs et vendeurs.
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from '../../components/ScreenHeader';
import ProductImage from '../../components/products/ProductImage';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { useAuth } from '../../context/AuthContext';
import { useMessages } from '../../context/MessagesContext';
import { messagingService } from '../../services/messagingService';
import { messagePreview, shortDate } from '../../utils/messaging';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

function AssistantCard({ onPress }) {
  return (
    <Pressable style={({ pressed }) => [styles.assistant, pressed && { opacity: 0.9 }]} onPress={onPress} accessibilityRole="button">
      <View style={styles.assistantIcon}>
        <Ionicons name="sparkles" size={22} color={COLORS.primary} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.assistantTitle}>Assistant StyleUp</Text>
        <Text style={styles.assistantText}>Conseils, tailles, tenues, suivi de commande…</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.white} />
    </Pressable>
  );
}

function ConversationRow({ conversation: c, meId, onPress }) {
  const unread = c.unreadCount > 0;
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]} onPress={onPress} accessibilityRole="button">
      <View style={styles.thumb}>
        <ProductImage product={c.product} iconSize={24} />
        {c.product?.sold ? (
          <View style={styles.soldTag}>
            <Text style={styles.soldTagText}>Vendu</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <View style={styles.line}>
          <Text style={styles.name} numberOfLines={1}>
            {c.otherName}
          </Text>
          <Text style={[styles.time, unread && { color: COLORS.primary }]}>{shortDate(c.lastMessage?.createdAt || c.updatedAt)}</Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.product} numberOfLines={1}>
            {c.product?.title ?? 'Annonce supprimée'}
          </Text>
          <View style={[styles.role, c.myRole === 'seller' && styles.roleSeller]}>
            <Text style={[styles.roleText, c.myRole === 'seller' && { color: COLORS.white }]}>{c.myRole === 'seller' ? 'Vente' : 'Achat'}</Text>
          </View>
        </View>
        <View style={styles.line}>
          <Text style={[styles.preview, unread && styles.previewUnread]} numberOfLines={1}>
            {messagePreview(c.lastMessage, meId)}
          </Text>
          {unread ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{c.unreadCount > 9 ? '9+' : c.unreadCount}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export default function MessagesScreen({ navigation }) {
  const { user } = useAuth();
  const { refreshUnread } = useMessages();
  const [conversations, setConversations] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setConversations(await messagingService.listConversations());
      setStatus('ready');
      refreshUnread();
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, [refreshUnread]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 10000); // nouvelles réponses pendant que l'écran est ouvert
      return () => clearInterval(timer);
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  let empty = null;
  if (status === 'loading') empty = <LoadingView />;
  else if (status === 'error') empty = <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />;
  else
    empty = (
      <EmptyView
        icon="chatbubbles-outline"
        title="Aucune conversation"
        message="Sur un article, touchez « Contacter le vendeur » ou « Faire une offre » pour démarrer."
        actionLabel="Voir le catalogue"
        onAction={() => navigation.navigate('Catalog', {})}
      />
    );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Messages" />
      <FlatList
        data={status === 'ready' ? conversations : []}
        keyExtractor={(c) => c.id}
        contentContainerStyle={[styles.list, !conversations.length && { flexGrow: 1 }]}
        ListHeaderComponent={
          <>
            <AssistantCard onPress={() => navigation.navigate('Assistant')} />
            {status === 'ready' && conversations.length ? <Text style={styles.section}>Conversations</Text> : null}
          </>
        }
        ListEmptyComponent={empty}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        renderItem={({ item }) => (
          <ConversationRow conversation={item} meId={user?.id} onPress={() => navigation.navigate('Chat', { conversationId: item.id })} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  list: { paddingHorizontal: 18, paddingBottom: 120 },
  assistant: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: 14, marginBottom: 6 },
  assistantIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center' },
  assistantTitle: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.white },
  assistantText: { fontFamily: FONTS.regular, fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  section: { fontFamily: FONTS.title, fontSize: 16, color: COLORS.text, marginTop: 18, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: 10, marginBottom: 10 },
  thumb: { width: 58, height: 70, borderRadius: 12, overflow: 'hidden', backgroundColor: '#F2E9EA' },
  soldTag: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(31,20,22,0.75)', paddingVertical: 2 },
  soldTagText: { fontFamily: FONTS.semibold, fontSize: 9.5, color: COLORS.white, textAlign: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  time: { fontFamily: FONTS.regular, fontSize: 11, color: COLORS.textMuted },
  product: { flex: 1, fontFamily: FONTS.medium, fontSize: 12, color: COLORS.primary, marginTop: 1 },
  role: { borderRadius: RADIUS.pill, backgroundColor: '#F5ECED', paddingHorizontal: 8, paddingVertical: 1 },
  roleSeller: { backgroundColor: COLORS.primaryLight },
  roleText: { fontFamily: FONTS.semibold, fontSize: 9.5, color: COLORS.primary },
  preview: { flex: 1, fontFamily: FONTS.regular, fontSize: 12.5, color: COLORS.textMuted, marginTop: 3 },
  previewUnread: { fontFamily: FONTS.semibold, color: COLORS.text },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: FONTS.semibold, fontSize: 10, color: COLORS.white },
});
