// Écran OutfitCreator : créer ou modifier une tenue à partir de vêtements sélectionnés (Étudiant 3).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from '../../components/ScreenHeader';
import AppInput from '../../components/AppInput';
import AppButton from '../../components/AppButton';
import ErrorBanner from '../../components/ErrorBanner';
import Chip from '../../components/Chip';
import SearchBar from '../../components/products/SearchBar';
import ProductImage from '../../components/products/ProductImage';
import SelectableProductCard from '../../components/outfits/SelectableProductCard';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { useFavoritesOutfits } from '../../context/FavoritesOutfitsContext';
import { favoritesOutfitsService } from '../../services/favoritesOutfitsService';
import { productService } from '../../services/productService';
import { formatPrice } from '../../utils/catalog';
import { validateOutfit } from '../../utils/outfitValidation';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function OutfitCreatorScreen({ navigation, route }) {
  const params = route.params ?? {};
  const outfitId = params.outfitId ?? params.outfit?.id ?? null;
  const isEditing = !!outfitId;

  const insets = useSafeAreaInsets();
  const { isFavorite, createOutfit, updateOutfit } = useFavoritesOutfits();

  const [name, setName] = useState(params.outfit?.name ?? '');
  const [description, setDescription] = useState(params.outfit?.description ?? '');
  const [selectedIds, setSelectedIds] = useState(
    () => params.outfit?.productIds ?? params.preselectedIds ?? []
  );

  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all'); // 'all' | 'favorites'
  const [search, setSearch] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setStatus('loading');
    setLoadError('');
    try {
      const [allProducts, existingOutfit] = await Promise.all([
        productService.list({ sort: 'recent' }),
        outfitId && !params.outfit
          ? favoritesOutfitsService.getOutfitById(outfitId)
          : Promise.resolve(params.outfit ?? null),
      ]);
      setProducts(allProducts);
      if (existingOutfit) {
        setName(existingOutfit.name || '');
        setDescription(existingOutfit.description || '');
        const validExisting = (existingOutfit.productIds || []).filter((id) =>
          allProducts.some((p) => p.id === id)
        );
        setSelectedIds(validExisting);
      } else if (params.preselectedIds?.length) {
        const validPre = params.preselectedIds.filter((id) =>
          allProducts.some((p) => p.id === id)
        );
        setSelectedIds(validPre);
      }
      setStatus('ready');
    } catch (e) {
      setLoadError(e.message || 'Impossible de charger les vêtements.');
      setStatus('error');
    }
  }, [outfitId, params.outfit, params.preselectedIds]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedProducts = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean);
  }, [products, selectedIds]);

  const totalPrice = useMemo(
    () =>
      Math.round(
        selectedProducts.reduce((sum, p) => sum + Number(p.price || 0), 0) * 100
      ) / 100,
    [selectedProducts]
  );

  const visibleProducts = useMemo(() => {
    let list = products;
    if (sourceFilter === 'favorites') {
      list = list.filter((p) => isFavorite(p.id));
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((p) =>
        `${p.title} ${p.description || ''}`.toLowerCase().includes(q)
      );
    }
    return list;
  }, [products, sourceFilter, search, isFavorite]);

  const toggleProduct = (productId) => {
    setSubmitError('');
    setSelectedIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      if (next.length > 0) {
        setErrors((e) => ({ ...e, products: undefined }));
      }
      return next;
    });
  };

  const handleSave = async () => {
    setSubmitError('');
    const { valid, errors: validationErrors } = validateOutfit({
      name,
      description,
      productIds: selectedIds,
    });
    setErrors(validationErrors);
    if (!valid) return;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        productIds: selectedIds,
      };
      if (isEditing) {
        await updateOutfit(outfitId, payload);
        navigation.goBack();
      } else {
        const created = await createOutfit(payload);
        navigation.replace('OutfitDetails', { id: created.id });
      }
    } catch (e) {
      setSubmitError(e.message || "Impossible d'enregistrer la tenue.");
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading') {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <ScreenHeader title={isEditing ? 'Modifier la tenue' : 'Créer une tenue'} onBack={navigation.goBack} />
        <LoadingView label="Chargement des vêtements…" />
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <ScreenHeader title={isEditing ? 'Modifier la tenue' : 'Créer une tenue'} onBack={navigation.goBack} />
        <ErrorView message={loadError} onRetry={loadData} />
      </View>
    );
  }

  const headerContent = (
    <View style={styles.formSection}>
      <ErrorBanner message={submitError} />

      <AppInput
        label="Nom de la tenue *"
        placeholder="Ex. Look soirée bordeaux"
        value={name}
        onChangeText={(v) => {
          setName(v);
          setErrors((e) => ({ ...e, name: undefined }));
        }}
        error={errors.name}
        icon="sparkles-outline"
        maxLength={60}
      />

      <AppInput
        label="Description (optionnelle)"
        placeholder="Occasion, saison, conseils d'association…"
        value={description}
        onChangeText={(v) => {
          setDescription(v);
          setErrors((e) => ({ ...e, description: undefined }));
        }}
        error={errors.description}
        multiline
        maxLength={300}
      />

      <View style={styles.selectionBox}>
        <View style={styles.selectionHeader}>
          <Text style={styles.selectionTitle}>
            Vêtements sélectionnés ({selectedProducts.length})
          </Text>
          {selectedProducts.length > 0 ? (
            <Text style={styles.selectionTotal}>{formatPrice(totalPrice)}</Text>
          ) : null}
        </View>

        {selectedProducts.length === 0 ? (
          <Text style={[styles.selectionHint, errors.products && styles.selectionError]}>
            {errors.products ||
              'Touchez un ou plusieurs vêtements ci-dessous pour composer votre tenue.'}
          </Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.selectedStrip}
          >
            {selectedProducts.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => toggleProduct(item.id)}
                style={styles.selectedChip}
                accessibilityLabel={`Retirer ${item.title}`}
              >
                <View style={styles.selectedThumb}>
                  <ProductImage product={item} iconSize={16} />
                </View>
                <Text style={styles.selectedName} numberOfLines={1}>
                  {item.title}
                </Text>
                <Ionicons name="close-circle" size={16} color={COLORS.primary} />
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      <Text style={styles.catalogLabel}>Choisir les vêtements</Text>

      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Filtrer les vêtements…"
        style={{ marginBottom: 12 }}
      />

      <View style={styles.filterRow}>
        <Chip
          label={`Tous (${products.length})`}
          selected={sourceFilter === 'all'}
          onPress={() => setSourceFilter('all')}
        />
        <Chip
          label="Mes favoris"
          selected={sourceFilter === 'favorites'}
          onPress={() => setSourceFilter('favorites')}
        />
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />
      <ScreenHeader
        title={isEditing ? 'Modifier la tenue' : 'Créer une tenue'}
        onBack={navigation.goBack}
      />

      <FlatList
        data={visibleProducts}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}
        ListHeaderComponent={headerContent}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <EmptyView
            icon={sourceFilter === 'favorites' ? 'heart-outline' : 'shirt-outline'}
            title={
              sourceFilter === 'favorites'
                ? 'Aucun favori disponible'
                : 'Aucun vêtement disponible'
            }
            message={
              sourceFilter === 'favorites'
                ? "Ajoutez des favoris ou passez sur l'onglet Tous."
                : 'Aucun vêtement ne correspond à votre recherche.'
            }
            actionLabel={sourceFilter === 'favorites' ? 'Voir tous les vêtements' : undefined}
            onAction={sourceFilter === 'favorites' ? () => setSourceFilter('all') : undefined}
          />
        }
        renderItem={({ item }) => (
          <SelectableProductCard
            product={item}
            selected={selectedIds.includes(item.id)}
            isFavorite={isFavorite(item.id)}
            onToggle={() => toggleProduct(item.id)}
            style={styles.gridItem}
          />
        )}
      />

      <SafeAreaView
        edges={['bottom']}
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}
      >
        <AppButton
          title={
            isEditing
              ? `Enregistrer (${selectedProducts.length})`
              : `Créer la tenue (${selectedProducts.length})`
          }
          icon="checkmark-circle-outline"
          onPress={handleSave}
          loading={saving}
        />
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  formSection: { paddingHorizontal: 18, paddingTop: 6, paddingBottom: 10 },
  selectionBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
  },
  selectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectionTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 13.5,
    color: COLORS.text,
  },
  selectionTotal: {
    fontFamily: FONTS.semibold,
    fontSize: 13.5,
    color: COLORS.primary,
  },
  selectionHint: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 6,
    lineHeight: 17,
  },
  selectionError: {
    color: COLORS.error,
    fontFamily: FONTS.medium,
  },
  selectedStrip: {
    paddingTop: 10,
    gap: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F5ECED',
    borderRadius: RADIUS.pill,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 10,
    maxWidth: 170,
  },
  selectedThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.input,
  },
  selectedName: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.text,
    flexShrink: 1,
  },
  catalogLabel: {
    fontFamily: FONTS.title,
    fontSize: 17,
    color: COLORS.text,
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  column: { justifyContent: 'space-between', paddingHorizontal: 18 },
  gridItem: { width: '48%', marginBottom: 14 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
});
