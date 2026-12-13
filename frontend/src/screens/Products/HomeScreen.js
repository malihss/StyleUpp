// Accueil : recherche, bannière, catégories et dernières annonces (Étudiant 2).
import React, { useCallback, useState } from 'react';
import { ImageBackground, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/Avatar';
import SearchBar from '../../components/products/SearchBar';
import CategoryList from '../../components/products/CategoryList';
import DressingRow from '../../components/products/DressingRow';
import ProductCard from '../../components/products/ProductCard';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import FeedbackToast from '../../components/FeedbackToast';
import { useAuth } from '../../context/AuthContext';
import { useFavoritesOutfits } from '../../context/FavoritesOutfitsContext';
import { productService } from '../../services/productService';
import { COLORS, FONTS, RADIUS, SHADOW } from '../../utils/theme';

const BANNER = require('../../../assets/images/onboarding2.jpg');
const LATEST_COUNT = 8;

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { isFavorite, toggleFavorite, feedback, clearFeedback } = useFavoritesOutfits();
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showcase, setShowcase] = useState({ banner: null, categories: {} });

  // Photos du dressing (Channel3) : chargées à part, l'écran s'affiche même si elles échouent
  const loadShowcase = useCallback(async () => {
    try {
      setShowcase(await productService.getShowcase());
    } catch {
      // on garde les illustrations
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const list = await productService.list({ sort: 'recent' });
      setProducts(list.slice(0, LATEST_COUNT));
      setStatus('ready');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, []);

  // Recharge à chaque retour sur l'écran (après publication / modification d'une annonce)
  useFocusEffect(
    useCallback(() => {
      load();
      loadShowcase();
    }, [load, loadShowcase])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const openCatalog = (params) => navigation.navigate('Catalog', params);
  const openProduct = (p) => navigation.navigate('ProductDetails', { id: p.id });

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        showsVerticalScrollIndicator={false}
      >
        <SafeAreaView edges={['top']} style={styles.top}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Bonjour {user?.firstName} 👋</Text>
            <Text style={styles.headline}>Trouvez votre style</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('Profile')} accessibilityLabel="Mon profil">
            <Avatar firstName={user?.firstName} lastName={user?.lastName} uri={user?.avatarUrl} size={46} />
          </Pressable>
        </SafeAreaView>

        <SearchBar
          onPress={() => openCatalog({ focusSearch: true })}
          onFilterPress={() => openCatalog({ openFilters: true })}
          style={styles.padded}
        />

        <ImageBackground
          source={showcase.banner ? { uri: showcase.banner } : BANNER}
          style={styles.banner} imageStyle={{ borderRadius: RADIUS.md + 4 }}>
          <LinearGradient
            colors={['rgba(107,20,40,0.95)', 'rgba(107,20,40,0.35)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[StyleSheet.absoluteFill, { borderRadius: RADIUS.md + 4 }]}
          />
          <Text style={styles.bannerTag}>NOUVELLE COLLECTION</Text>
          <Text style={styles.bannerTitle}>Donnez une{'\n'}seconde vie à{'\n'}vos vêtements</Text>
          <Pressable style={styles.bannerBtn} onPress={() => navigation.navigate('AddProduct')}>
            <Text style={styles.bannerBtnText}>Publier un article</Text>
            <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
          </Pressable>
        </ImageBackground>

        <View style={[styles.sectionRow, styles.padded]}>
          <Text style={styles.section}>Catégories</Text>
          <Pressable onPress={() => openCatalog({})} hitSlop={8}>
            <Text style={styles.seeAll}>Voir tout</Text>
          </Pressable>
        </View>
        <CategoryList selected={null} onSelect={(id) => openCatalog({ category: id })} />

        <View style={[styles.sectionRow, styles.padded, { marginTop: 22 }]}>
          <Text style={styles.section}>Le dressing</Text>
        </View>
        <DressingRow photos={showcase.categories} onSelect={(id) => openCatalog({ category: id })} />

        <View style={[styles.sectionRow, styles.padded, { marginTop: 22 }]}>
          <Text style={styles.section}>Nouveautés</Text>
          <Pressable onPress={() => openCatalog({})} hitSlop={8}>
            <Text style={styles.seeAll}>Voir tout</Text>
          </Pressable>
        </View>

        {status === 'loading' ? (
          <LoadingView label="Préparation du dressing…" />
        ) : status === 'error' ? (
          <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />
        ) : products.length === 0 ? (
          <EmptyView
            title="Aucune annonce pour le moment"
            message="Soyez la première personne à publier un vêtement !"
            actionLabel="Publier un article"
            onAction={() => navigation.navigate('AddProduct')}
          />
        ) : (
          <View style={styles.grid}>
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isMine={p.sellerId === user?.id}
                isFavorite={isFavorite(p.id)}
                onPress={() => openProduct(p)}
                onFavoritePress={() => toggleFavorite(p).catch(() => {})}
                style={styles.gridItem}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <FeedbackToast feedback={feedback} onDismiss={clearFeedback} style={styles.toast} />

      <Pressable style={styles.fab} onPress={() => navigation.navigate('AddProduct')} accessibilityLabel="Publier un article">
        <Ionicons name="add" size={28} color={COLORS.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  padded: { marginHorizontal: 18 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 16 },
  hello: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textMuted },
  headline: { fontFamily: FONTS.title, fontSize: 24, color: COLORS.text, marginTop: 2 },
  banner: { marginHorizontal: 18, marginTop: 18, height: 168, padding: 20, justifyContent: 'center' },
  bannerTag: { fontFamily: FONTS.medium, fontSize: 10, letterSpacing: 2, color: COLORS.accent },
  bannerTitle: { fontFamily: FONTS.title, fontSize: 19, lineHeight: 24, color: COLORS.white, marginTop: 6 },
  bannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 12,
  },
  bannerBtnText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 12 },
  section: { fontFamily: FONTS.title, fontSize: 17, color: COLORS.text },
  seeAll: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.primary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 18 },
  gridItem: { width: '48%', marginBottom: 14 },
  toast: { position: 'absolute', top: 58, left: 18, right: 18, zIndex: 20 },
  fab: {
    position: 'absolute',
    right: 22,
    bottom: 96,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.white,
    ...SHADOW,
  },
});
