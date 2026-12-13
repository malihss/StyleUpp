// Écran OutfitDetails : détails complets d'une tenue et ses vêtements associés (Étudiant 3).
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader, { RoundButton } from '../../components/ScreenHeader';
import AppButton from '../../components/AppButton';
import FeedbackToast from '../../components/FeedbackToast';
import ProductImage from '../../components/products/ProductImage';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { useFavoritesOutfits } from '../../context/FavoritesOutfitsContext';
import { favoritesOutfitsService } from '../../services/favoritesOutfitsService';
import { categoryById, colorById, formatPrice } from '../../utils/catalog';
import { confirmAction } from '../../utils/dialogs';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function OutfitDetailsScreen({ navigation, route }) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const { feedback, clearFeedback, deleteOutfit } = useFavoritesOutfits();

  const [outfit, setOutfit] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await favoritesOutfitsService.getOutfitById(id);
      setOutfit(data);
      setStatus('ready');
    } catch (e) {
      setError(e.message || 'Impossible de charger cette tenue.');
      setStatus('error');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleDelete = async () => {
    if (!outfit) return;
    const ok = await confirmAction({
      title: 'Supprimer la tenue ?',
      message: `La tenue « ${outfit.name} » sera définitivement supprimée.`,
      confirmLabel: 'Supprimer',
      destructive: true,
    });
    if (!ok) return;

    setDeleting(true);
    try {
      await deleteOutfit(outfit.id);
      navigation.goBack();
    } catch {
      setDeleting(false);
    }
  };

  if (status !== 'ready') {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <ScreenHeader title="Détails de la tenue" onBack={navigation.goBack} />
        {status === 'loading' ? (
          <LoadingView label="Chargement de la tenue…" />
        ) : (
          <ErrorView
            message={error}
            onRetry={() => {
              setStatus('loading');
              load();
            }}
          />
        )}
      </View>
    );
  }

  const products = outfit.products || [];
  const createdDate = new Date(outfit.updatedAt || outfit.createdAt).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const editButton = (
    <RoundButton
      icon="create-outline"
      color={COLORS.primary}
      label="Modifier la tenue"
      onPress={() => navigation.navigate('OutfitCreator', { outfitId: outfit.id, outfit })}
    />
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Détails de la tenue" onBack={navigation.goBack} right={editButton} />

      <FeedbackToast feedback={feedback} onDismiss={clearFeedback} style={styles.toast} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.summaryCard}>
          <View style={styles.pillRow}>
            <View style={styles.pill}>
              <Ionicons name="shirt-outline" size={13} color={COLORS.primary} />
              <Text style={styles.pillText}>
                {products.length} vêtement{products.length > 1 ? 's' : ''}
              </Text>
            </View>
            <Text style={styles.dateText}>Mis à jour le {createdDate}</Text>
          </View>

          <Text style={styles.name}>{outfit.name}</Text>

          {outfit.description ? (
            <Text style={styles.description}>{outfit.description}</Text>
          ) : (
            <Text style={styles.noDesc}>Aucune description ajoutée.</Text>
          )}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Valeur totale de la tenue</Text>
            <Text style={styles.totalValue}>{formatPrice(outfit.totalPrice)}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Vêtements associés ({products.length})</Text>

        {products.length === 0 ? (
          <EmptyView
            icon="shirt-outline"
            title="Vêtements indisponibles"
            message="Les annonces associées à cette tenue ne sont plus disponibles. Modifiez la tenue pour en ajouter d'autres."
            actionLabel="Modifier la tenue"
            onAction={() =>
              navigation.navigate('OutfitCreator', { outfitId: outfit.id, outfit })
            }
          />
        ) : (
          products.map((product) => {
            const color = colorById(product.color);
            return (
              <Pressable
                key={product.id}
                style={({ pressed }) => [styles.productRow, pressed && { opacity: 0.88 }]}
                onPress={() => navigation.navigate('ProductDetails', { id: product.id })}
              >
                <View style={styles.thumb}>
                  <ProductImage product={product} iconSize={28} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.productTitle} numberOfLines={1}>
                    {product.title}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.productMeta}>
                      {categoryById(product.category)?.label} · Taille {product.size}
                    </Text>
                    {color ? (
                      <View style={[styles.colorDot, { backgroundColor: color.hex }]} />
                    ) : null}
                  </View>
                  <Text style={styles.productPrice}>{formatPrice(product.price)}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <SafeAreaView
        edges={['bottom']}
        style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}
      >
        <AppButton
          title="Supprimer"
          icon="trash-outline"
          variant="outline"
          onPress={handleDelete}
          loading={deleting}
          style={{ flex: 1 }}
        />
        <AppButton
          title="Modifier"
          icon="create-outline"
          onPress={() =>
            navigation.navigate('OutfitCreator', { outfitId: outfit.id, outfit })
          }
          style={{ flex: 1.3 }}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  toast: { marginHorizontal: 18, marginBottom: 8 },
  scroll: { padding: 18, paddingTop: 6, paddingBottom: 120 },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F5ECED',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: { fontFamily: FONTS.medium, fontSize: 11.5, color: COLORS.primary },
  dateText: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted },
  name: { fontFamily: FONTS.title, fontSize: 22, color: COLORS.text, lineHeight: 28 },
  description: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    color: '#5E5254',
    marginTop: 8,
    lineHeight: 20,
  },
  noDesc: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: 6,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3EAEB',
  },
  totalLabel: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textMuted },
  totalValue: { fontFamily: FONTS.semibold, fontSize: 17, color: COLORS.primary },

  sectionTitle: {
    fontFamily: FONTS.title,
    fontSize: 17,
    color: COLORS.text,
    marginTop: 22,
    marginBottom: 12,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  thumb: {
    width: 68,
    height: 84,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.input,
  },
  productTitle: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  productMeta: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textMuted },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  productPrice: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.primary, marginTop: 6 },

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
