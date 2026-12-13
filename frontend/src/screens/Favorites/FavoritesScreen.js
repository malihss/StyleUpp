// Écran Favoris : vêtements ajoutés aux favoris + accès aux tenues (Étudiant 3).
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ProductCard from '../../components/products/ProductCard';
import ProductImage from '../../components/products/ProductImage';
import SearchBar from '../../components/products/SearchBar';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import AppButton from '../../components/AppButton';
import FeedbackToast from '../../components/FeedbackToast';
import { RoundButton } from '../../components/ScreenHeader';
import { useAuth } from '../../context/AuthContext';
import { useFavoritesOutfits } from '../../context/FavoritesOutfitsContext';
import { productService } from '../../services/productService';
import { categoryById, formatPrice } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS, SHADOW } from '../../utils/theme';

export default function FavoritesScreen({ navigation }) {
  const { user } = useAuth();
  const {
    favorites,
    favoriteIds,
    favoritesStatus,
    favoritesError,
    outfits,
    feedback,
    clearFeedback,
    refreshFavorites,
    refreshOutfits,
    addFavorite,
    removeFavorite,
    isFavorite,
  } = useFavoritesOutfits();

  const [refreshing, setRefreshing] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [pickerStatus, setPickerStatus] = useState('idle');
  const [pickerError, setPickerError] = useState('');
  const [pickerSearch, setPickerSearch] = useState('');

  useFocusEffect(
    useCallback(() => {
      refreshFavorites().catch(() => {});
      refreshOutfits().catch(() => {});
    }, [refreshFavorites, refreshOutfits])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshFavorites(), refreshOutfits()]);
    } catch {
      // géré par le contexte
    } finally {
      setRefreshing(false);
    }
  };

  const openPicker = async () => {
    setPickerOpen(true);
    setPickerSearch('');
    setPickerStatus('loading');
    setPickerError('');
    try {
      const list = await productService.list({ sort: 'recent' });
      setCatalogProducts(list);
      setPickerStatus('ready');
    } catch (e) {
      setPickerError(e.message || 'Impossible de charger les vêtements.');
      setPickerStatus('error');
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return catalogProducts;
    return catalogProducts.filter((p) =>
      `${p.title} ${p.description || ''}`.toLowerCase().includes(q)
    );
  }, [catalogProducts, pickerSearch]);

  const handleToggleInModal = async (product) => {
    try {
      if (isFavorite(product.id)) {
        await removeFavorite(product.id);
      } else {
        await addFavorite(product);
      }
    } catch {
      // feedback d'erreur géré par le contexte
    }
  };

  const handleRemoveFavorite = async (product) => {
    try {
      await removeFavorite(product.id);
    } catch {
      // feedback d'erreur géré par le contexte
    }
  };

  const listHeader = (
    <View style={styles.headerBlock}>
      <SafeAreaView edges={['top']} style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>MA SÉLECTION</Text>
          <Text style={styles.title}>Mes favoris</Text>
          <Text style={styles.subtitle}>
            {favorites.length > 0
              ? `${favorites.length} vêtement${favorites.length > 1 ? 's' : ''} enregistré${favorites.length > 1 ? 's' : ''}`
              : 'Retrouvez vos pièces préférées'}
          </Text>
        </View>
        <RoundButton
          icon="add"
          color={COLORS.primary}
          label="Ajouter un vêtement aux favoris"
          onPress={openPicker}
        />
      </SafeAreaView>

      <FeedbackToast feedback={feedback} onDismiss={clearFeedback} style={styles.toast} />

      <View style={styles.outfitsBanner}>
        <View style={styles.outfitsBannerTop}>
          <View style={styles.outfitsIcon}>
            <Ionicons name="sparkles" size={20} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.outfitsTitle}>Mes tenues ({outfits.length})</Text>
            <Text style={styles.outfitsSub}>
              Assemblez vos vêtements favoris ou du catalogue en looks complets.
            </Text>
          </View>
        </View>
        <View style={styles.outfitsActions}>
          <Pressable
            style={({ pressed }) => [styles.bannerBtnOutline, pressed && { opacity: 0.85 }]}
            onPress={() => navigation.navigate('MyOutfits')}
          >
            <Ionicons name="albums-outline" size={16} color={COLORS.primary} />
            <Text style={styles.bannerBtnOutlineText}>Voir mes tenues</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.bannerBtnPrimary, pressed && { opacity: 0.88 }]}
            onPress={() =>
              navigation.navigate('OutfitCreator', {
                preselectedIds: favoriteIds.slice(0, 5),
              })
            }
          >
            <Ionicons name="add-circle-outline" size={16} color={COLORS.white} />
            <Text style={styles.bannerBtnPrimaryText}>Créer une tenue</Text>
          </Pressable>
        </View>
      </View>

      {favoritesStatus === 'ready' && favorites.length > 0 ? (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Vêtements favoris</Text>
          <Pressable onPress={() => navigation.navigate('Catalog')} hitSlop={8}>
            <Text style={styles.sectionLink}>Catalogue</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  let emptyView = null;
  if (favoritesStatus === 'loading' && favorites.length === 0) {
    emptyView = <LoadingView label="Chargement de vos favoris…" />;
  } else if (favoritesStatus === 'error' && favorites.length === 0) {
    emptyView = (
      <ErrorView
        message={favoritesError}
        onRetry={() => refreshFavorites().catch(() => {})}
      />
    );
  } else if (favorites.length === 0) {
    emptyView = (
      <EmptyView
        icon="heart-outline"
        title="Aucun favori pour le moment"
        message="Ajoutez des vêtements à vos favoris depuis le catalogue ou directement avec le bouton +."
        actionLabel="Ajouter des vêtements"
        onAction={openPicker}
      />
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <FlatList
        data={favorites}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={emptyView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            isFavorite
            isMine={item.sellerId === user?.id}
            onPress={() => navigation.navigate('ProductDetails', { id: item.id })}
            onFavoritePress={() => handleRemoveFavorite(item)}
            style={styles.cardItem}
          />
        )}
      />

      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <SafeAreaView style={styles.modalRoot}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Ajouter aux favoris</Text>
            <RoundButton icon="close" onPress={() => setPickerOpen(false)} label="Fermer" />
          </View>

          <SearchBar
            value={pickerSearch}
            onChangeText={setPickerSearch}
            placeholder="Rechercher un vêtement…"
            style={{ marginHorizontal: 18, marginBottom: 12 }}
          />

          <FeedbackToast
            feedback={feedback}
            onDismiss={clearFeedback}
            style={{ marginHorizontal: 18, marginBottom: 10 }}
          />

          {pickerStatus === 'loading' ? (
            <LoadingView label="Chargement du catalogue…" />
          ) : pickerStatus === 'error' ? (
            <ErrorView message={pickerError} onRetry={openPicker} />
          ) : (
            <FlatList
              data={filteredCatalog}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24, flexGrow: 1 }}
              ListEmptyComponent={
                <EmptyView
                  icon="search-outline"
                  title="Aucun vêtement trouvé"
                  message="Essayez un autre mot-clé."
                />
              }
              renderItem={({ item }) => {
                const fav = isFavorite(item.id);
                return (
                  <View style={styles.pickerRow}>
                    <Pressable
                      style={styles.pickerInfoWrap}
                      onPress={() => {
                        setPickerOpen(false);
                        navigation.navigate('ProductDetails', { id: item.id });
                      }}
                    >
                      <View style={styles.pickerThumb}>
                        <ProductImage product={item} iconSize={24} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.pickerItemTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.pickerItemMeta}>
                          {categoryById(item.category)?.label} · Taille {item.size}
                        </Text>
                        <Text style={styles.pickerItemPrice}>{formatPrice(item.price)}</Text>
                      </View>
                    </Pressable>
                    <Pressable
                      onPress={() => handleToggleInModal(item)}
                      style={[styles.favActionBtn, fav && styles.favActionBtnActive]}
                      hitSlop={8}
                      accessibilityLabel={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    >
                      <Ionicons
                        name={fav ? 'heart' : 'heart-outline'}
                        size={18}
                        color={fav ? COLORS.white : COLORS.primary}
                      />
                    </Pressable>
                  </View>
                );
              }}
            />
          )}

          <View style={styles.modalFooter}>
            <AppButton title="Terminé" onPress={() => setPickerOpen(false)} />
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  listContent: { paddingBottom: 120, flexGrow: 1 },
  headerBlock: { paddingHorizontal: 18, paddingBottom: 6 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 14,
  },
  eyebrow: {
    fontFamily: FONTS.medium,
    fontSize: 10.5,
    letterSpacing: 1.8,
    color: COLORS.primary,
  },
  title: {
    fontFamily: FONTS.title,
    fontSize: 25,
    color: COLORS.text,
    marginTop: 2,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  toast: { marginBottom: 12 },
  outfitsBanner: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    ...SHADOW,
  },
  outfitsBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  outfitsIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5ECED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outfitsTitle: {
    fontFamily: FONTS.title,
    fontSize: 16,
    color: COLORS.text,
  },
  outfitsSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 17,
  },
  outfitsActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  bannerBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  bannerBtnOutlineText: {
    fontFamily: FONTS.semibold,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  bannerBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
  },
  bannerBtnPrimaryText: {
    fontFamily: FONTS.semibold,
    fontSize: 12.5,
    color: COLORS.white,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: FONTS.title,
    fontSize: 17,
    color: COLORS.text,
  },
  sectionLink: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  column: { justifyContent: 'space-between', paddingHorizontal: 18 },
  cardItem: { width: '48%', marginBottom: 14 },

  modalRoot: { flex: 1, backgroundColor: COLORS.background },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  modalTitle: { fontFamily: FONTS.title, fontSize: 20, color: COLORS.primary },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pickerInfoWrap: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  pickerThumb: {
    width: 56,
    height: 70,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.input,
  },
  pickerItemTitle: { fontFamily: FONTS.semibold, fontSize: 13.5, color: COLORS.text },
  pickerItemMeta: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  pickerItemPrice: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary, marginTop: 4 },
  favActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F5ECED',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  favActionBtnActive: {
    backgroundColor: COLORS.primary,
  },
  modalFooter: {
    padding: 18,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
});
