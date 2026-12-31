// Détails d'un vêtement : galerie photos, infos, vendeur, actions (Étudiant 2).
import React, { useCallback, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ProductImage from '../../components/products/ProductImage';
import { RoundButton } from '../../components/ScreenHeader';
import AppButton from '../../components/AppButton';
import Avatar from '../../components/Avatar';
import { ErrorView, LoadingView } from '../../components/StateView';
import FeedbackToast from '../../components/FeedbackToast';
import { useAuth } from '../../context/AuthContext';
import { useFavoritesOutfits } from '../../context/FavoritesOutfitsContext';
import { useCart } from '../../context/CartContext';
import { productService } from '../../services/productService';
import { messagingService } from '../../services/messagingService';
import { categoryById, colorById, conditionById, formatPrice } from '../../utils/catalog';
import { confirmAction, showMessage } from '../../utils/dialogs';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

function Gallery({ product, width }) {
  const [index, setIndex] = useState(0);
  const images = product.images?.length ? product.images : [null];
  return (
    <View style={{ width, height: width * 1.15, backgroundColor: '#F2E9EA' }}>
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, i) => String(i)}
        onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <View style={{ width, height: width * 1.15 }}>
            <ProductImage product={product} uri={item ?? undefined} iconSize={110} />
          </View>
        )}
      />
      {images.length > 1 ? (
        <View style={styles.dots}>
          {images.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Attribute({ label, children }) {
  return (
    <View style={styles.attr}>
      <Text style={styles.attrLabel}>{label}</Text>
      <View style={styles.attrValue}>{children}</View>
    </View>
  );
}

export default function ProductDetailsScreen({ navigation, route }) {
  const { id } = route.params;
  const { user } = useAuth();
  const { isFavorite, toggleFavorite, feedback, clearFeedback } = useFavoritesOutfits();
  const { isInCart, addToCart, feedback: cartFeedback, clearFeedback: clearCartFeedback } = useCart();
  const [adding, setAdding] = useState(false);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [contacting, setContacting] = useState(null); // 'chat' | 'offer' pendant l'ouverture de la conversation

  const load = useCallback(async () => {
    try {
      setProduct(await productService.getById(id));
      setStatus('ready');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onAddToCart = async () => {
    setAdding(true);
    try {
      await addToCart(product);
    } catch {
      // le message d'erreur est affiché dans le toast (article vendu, supprimé, réseau...)
    } finally {
      setAdding(false);
    }
  };

  // Ouvre (ou crée) la conversation avec le vendeur ; openOffer ouvre directement la fenêtre d'offre
  const openChat = async (openOffer = false) => {
    setContacting(openOffer ? 'offer' : 'chat');
    try {
      const conversation = await messagingService.start(product.id);
      navigation.navigate('Chat', { conversationId: conversation.id, openOffer });
    } catch (e) {
      showMessage('Erreur', e.message);
    } finally {
      setContacting(null);
    }
  };

  const onDelete = async () => {
    const ok = await confirmAction({
      title: 'Supprimer l’annonce ?',
      message: 'Cette action est définitive.',
      confirmLabel: 'Supprimer',
      destructive: true,
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await productService.remove(id);
      navigation.goBack();
    } catch (e) {
      setDeleting(false);
      showMessage('Erreur', e.message);
    }
  };

  if (status !== 'ready') {
    return (
      <SafeAreaView style={styles.root}>
        <View style={{ paddingHorizontal: 18 }}>
          <RoundButton icon="chevron-back" onPress={navigation.goBack} label="Retour" />
        </View>
        {status === 'loading' ? <LoadingView /> : <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />}
      </SafeAreaView>
    );
  }

  const isMine = product.sellerId === user?.id;
  const color = colorById(product.color);
  const [sellerFirst, ...sellerRest] = (product.sellerName || '').split(' ');
  const published = new Date(product.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <Gallery product={product} width={width} />

        <View style={styles.sheet}>
          {product.sold ? (
            <View style={styles.soldBanner}>
              <Ionicons name="lock-closed" size={16} color={COLORS.white} />
              <Text style={styles.soldBannerText}>{isMine ? 'Vous avez vendu cet article' : 'Cet article a déjà été vendu'}</Text>
            </View>
          ) : null}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{product.title}</Text>
            <Text style={styles.price}>{formatPrice(product.price)}</Text>
          </View>
          <View style={styles.tags}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{categoryById(product.category)?.label}</Text>
            </View>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{conditionById(product.condition)?.label}</Text>
            </View>
          </View>

          <View style={styles.attrs}>
            <Attribute label="Taille">
              <View style={styles.sizeBox}>
                <Text style={styles.sizeText}>{product.size}</Text>
              </View>
            </Attribute>
            <Attribute label="Couleur">
              <View style={[styles.colorDot, { backgroundColor: color?.hex }]} />
              <Text style={styles.attrText}>{color?.label}</Text>
            </Attribute>
          </View>

          {product.description ? (
            <>
              <Text style={styles.section}>Description</Text>
              <Text style={styles.description}>{product.description}</Text>
            </>
          ) : null}

          <Text style={styles.section}>Vendeur</Text>
          <View style={styles.seller}>
            <Avatar firstName={sellerFirst} lastName={sellerRest.join(' ')} size={46} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.sellerName}>{isMine ? 'Vous' : product.sellerName}</Text>
              <Text style={styles.sellerMeta}>Publié le {published}</Text>
            </View>
            {!isMine ? (
              <RoundButton
                icon={contacting === 'chat' ? 'hourglass-outline' : 'chatbubble-ellipses-outline'}
                color={COLORS.primary}
                label="Contacter le vendeur"
                onPress={contacting ? undefined : () => openChat(false)}
                style={{ marginTop: 0 }}
              />
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* Boutons flottants sur la photo */}
      <SafeAreaView edges={['top']} style={styles.overlay} pointerEvents="box-none">
        <RoundButton icon="chevron-back" onPress={navigation.goBack} label="Retour" />
        {!isMine ? (
          <RoundButton
            icon={isFavorite(product.id) ? 'heart' : 'heart-outline'}
            color={COLORS.primary}
            label={isFavorite(product.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            onPress={() => toggleFavorite(product).catch(() => {})}
          />
        ) : null}
      </SafeAreaView>

      <FeedbackToast
        feedback={cartFeedback || feedback}
        onDismiss={cartFeedback ? clearCartFeedback : clearFeedback}
        style={{ position: 'absolute', left: 18, right: 18, bottom: Math.max(insets.bottom, 14) + 74 }}
      />

      {/* Barre d'actions en bas */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        {isMine ? (
          <>
            <AppButton title="Supprimer" icon="trash-outline" variant="outline" onPress={onDelete} loading={deleting} style={{ flex: 1 }} />
            {!product.sold ? (
              <AppButton
                title="Modifier"
                icon="create-outline"
                onPress={() => navigation.navigate('EditProduct', { id: product.id })}
                style={{ flex: 1.3 }}
              />
            ) : null}
          </>
        ) : product.sold ? (
          <AppButton title="Article vendu" icon="lock-closed-outline" disabled onPress={() => {}} style={{ flex: 1 }} />
        ) : (
          isInCart(product.id) ? (
            <AppButton
              title="Voir mon panier"
              icon="cart"
              variant="outline"
              onPress={() => navigation.navigate('MainTabs', { screen: 'Cart' })}
              style={{ flex: 1 }}
            />
          ) : (
            <>
              <AppButton
                title="Offre"
                icon="pricetag-outline"
                variant="outline"
                onPress={() => openChat(true)}
                loading={contacting === 'offer'}
                style={{ flex: 0.75 }}
              />
              <AppButton title="Ajouter au panier" icon="cart-outline" onPress={onAddToCart} loading={adding} style={{ flex: 1.5 }} />
            </>
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  dots: { position: 'absolute', bottom: 40, alignSelf: 'center', flexDirection: 'row' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.6)', marginHorizontal: 3 },
  dotActive: { width: 20, backgroundColor: COLORS.white },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    marginTop: -28,
    padding: 22,
  },
  soldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.text,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  soldBannerText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.white },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  title: { flex: 1, fontFamily: FONTS.title, fontSize: 22, color: COLORS.text, lineHeight: 28 },
  price: { fontFamily: FONTS.semibold, fontSize: 19, color: COLORS.primary, marginTop: 2 },
  tags: { flexDirection: 'row', gap: 8, marginTop: 10 },
  tag: { backgroundColor: '#F5ECED', borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 5 },
  tagText: { fontFamily: FONTS.medium, fontSize: 11.5, color: COLORS.primary },
  attrs: { flexDirection: 'row', gap: 12, marginTop: 18 },
  attr: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: 14 },
  attrLabel: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginBottom: 8 },
  attrValue: { flexDirection: 'row', alignItems: 'center' },
  attrText: { fontFamily: FONTS.medium, fontSize: 13.5, color: COLORS.text, marginLeft: 8 },
  sizeBox: { borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 2 },
  sizeText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary },
  colorDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: COLORS.border },
  section: { fontFamily: FONTS.title, fontSize: 16, color: COLORS.text, marginTop: 22, marginBottom: 8 },
  description: { fontFamily: FONTS.regular, fontSize: 13.5, color: '#5E5254', lineHeight: 21 },
  seller: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: 12 },
  sellerName: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  sellerMeta: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
