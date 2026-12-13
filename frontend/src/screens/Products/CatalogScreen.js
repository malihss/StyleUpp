// Catalogue : recherche, catégories, filtres (taille, couleur, prix), tri et grille de résultats (Étudiant 2).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import ScreenHeader from '../../components/ScreenHeader';
import SearchBar from '../../components/products/SearchBar';
import CategoryList from '../../components/products/CategoryList';
import ProductCard from '../../components/products/ProductCard';
import FilterModal from '../../components/products/FilterModal';
import Chip from '../../components/Chip';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import FeedbackToast from '../../components/FeedbackToast';
import { useAuth } from '../../context/AuthContext';
import { useFavoritesOutfits } from '../../context/FavoritesOutfitsContext';
import { productService } from '../../services/productService';
import { EMPTY_FILTERS, SORTS, categoryById, colorById, countActiveFilters } from '../../utils/catalog';
import { COLORS, FONTS } from '../../utils/theme';

const SEARCH_DELAY_MS = 400;

export default function CatalogScreen({ navigation, route }) {
  const { user } = useAuth();
  const { isFavorite, toggleFavorite, feedback, clearFeedback } = useFavoritesOutfits();
  const params = route.params ?? {};
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, category: params.category ?? null });
  const [showFilters, setShowFilters] = useState(!!params.openFilters);
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const requestId = useRef(0);

  // Recherche « à la volée » avec un petit délai pour ne pas appeler l'API à chaque lettre
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    const id = ++requestId.current; // ignore les réponses d'anciennes requêtes
    try {
      const list = await productService.list({ ...filters, search: debounced });
      if (id !== requestId.current) return;
      setProducts(list);
      setStatus('ready');
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e.message);
      setStatus('error');
    }
  }, [filters, debounced]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const updateFilters = (patch) => {
    setStatus('loading');
    setFilters((f) => ({ ...f, ...patch }));
  };

  // Pastilles des filtres actifs (cliquer dessus retire le filtre)
  const activeChips = [
    ...(filters.category ? [{ key: 'cat', label: categoryById(filters.category)?.label, remove: { category: null } }] : []),
    ...filters.sizes.map((s) => ({ key: `s-${s}`, label: `Taille ${s}`, remove: { sizes: filters.sizes.filter((x) => x !== s) } })),
    ...filters.colors.map((c) => ({ key: `c-${c}`, label: colorById(c)?.label, remove: { colors: filters.colors.filter((x) => x !== c) } })),
    ...(filters.minPrice ? [{ key: 'min', label: `≥ ${filters.minPrice} DH`, remove: { minPrice: '' } }] : []),
    ...(filters.maxPrice ? [{ key: 'max', label: `≤ ${filters.maxPrice} DH`, remove: { maxPrice: '' } }] : []),
  ];
  const sortLabel = SORTS.find((s) => s.id === filters.sort)?.label;
  const hasCriteria = activeChips.length > 0 || debounced.trim();

  const header = (
    <View>
      <SearchBar
        value={search}
        onChangeText={(v) => {
          setSearch(v);
          setStatus('loading');
        }}
        autoFocus={!!params.focusSearch}
        onFilterPress={() => setShowFilters(true)}
        filterCount={countActiveFilters(filters)}
        style={{ marginHorizontal: 18 }}
      />
      <View style={{ marginTop: 16 }}>
        <CategoryList selected={filters.category} onSelect={(id) => updateFilters({ category: id })} />
      </View>
      {activeChips.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {activeChips.map((c) => (
            <Chip key={c.key} label={c.label} selected onRemove={() => updateFilters(c.remove)} />
          ))}
          <Chip label="Tout effacer" onPress={() => updateFilters({ ...EMPTY_FILTERS, sort: filters.sort })} />
        </ScrollView>
      ) : null}
      {status === 'ready' && products.length > 0 ? (
        <View style={styles.resultRow}>
          <Text style={styles.count}>
            {products.length} article{products.length > 1 ? 's' : ''}
          </Text>
          <Text style={styles.sort}>{sortLabel}</Text>
        </View>
      ) : null}
    </View>
  );

  let body = null;
  if (status === 'loading') body = <LoadingView label="Recherche en cours…" />;
  else if (status === 'error') body = <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />;
  else if (products.length === 0)
    body = hasCriteria ? (
      <EmptyView
        icon="search-outline"
        title="Aucun résultat"
        message="Essayez d'autres mots-clés ou retirez quelques filtres."
        actionLabel="Effacer les filtres"
        onAction={() => {
          setSearch('');
          updateFilters(EMPTY_FILTERS);
        }}
      />
    ) : (
      <EmptyView title="Le catalogue est vide" message="Aucune annonce n'a encore été publiée." />
    );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Catalogue" onBack={navigation.canGoBack() ? navigation.goBack : undefined} />
      <FeedbackToast feedback={feedback} onDismiss={clearFeedback} style={{ marginHorizontal: 18, marginBottom: 8 }} />

      <FlatList
        data={status === 'ready' ? products : []}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListHeaderComponent={header}
        ListEmptyComponent={body}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            isMine={item.sellerId === user?.id}
            isFavorite={isFavorite(item.id)}
            onPress={() => navigation.navigate('ProductDetails', { id: item.id })}
            onFavoritePress={() => toggleFavorite(item).catch(() => {})}
            style={styles.item}
          />
        )}
      />

      <FilterModal
        visible={showFilters}
        initial={filters}
        onClose={() => setShowFilters(false)}
        onApply={(f) => {
          setShowFilters(false);
          updateFilters(f);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  chips: { paddingHorizontal: 18, paddingTop: 14 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 18, marginTop: 14, marginBottom: 10 },
  count: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.text },
  sort: { fontFamily: FONTS.regular, fontSize: 12.5, color: COLORS.textMuted },
  column: { justifyContent: 'space-between', paddingHorizontal: 18 },
  item: { width: '48%', marginBottom: 14 },
});
