// « Mes annonces » : liste des articles publiés par l'utilisateur, avec modifier / supprimer (Étudiant 2).
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader, { RoundButton } from '../../components/ScreenHeader';
import ProductImage from '../../components/products/ProductImage';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { productService } from '../../services/productService';
import { categoryById, formatPrice } from '../../utils/catalog';
import { confirmAction, showMessage } from '../../utils/dialogs';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function MyProductsScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setProducts(await productService.listMine());
      setStatus('ready');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onDelete = async (p) => {
    const ok = await confirmAction({
      title: 'Supprimer l’annonce ?',
      message: `« ${p.title} » sera définitivement supprimée.`,
      confirmLabel: 'Supprimer',
      destructive: true,
    });
    if (!ok) return;
    const previous = products;
    setProducts((list) => list.filter((x) => x.id !== p.id)); // mise à jour immédiate de la liste
    try {
      await productService.remove(p.id);
    } catch (e) {
      setProducts(previous);
      showMessage('Erreur', e.message);
    }
  };

  const addButton = <RoundButton icon="add" color={COLORS.primary} label="Publier" onPress={() => navigation.navigate('AddProduct')} />;

  let empty = null;
  if (status === 'loading') empty = <LoadingView />;
  else if (status === 'error') empty = <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />;
  else
    empty = (
      <EmptyView
        icon="pricetags-outline"
        title="Aucune annonce"
        message="Vous n'avez encore publié aucun vêtement."
        actionLabel="Publier un article"
        onAction={() => navigation.navigate('AddProduct')}
      />
    );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Mes annonces" onBack={navigation.goBack} right={addButton} />
      <FlatList
        data={status === 'ready' ? products : []}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 18, paddingTop: 6, flexGrow: 1 }}
        ListEmptyComponent={empty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => navigation.navigate('ProductDetails', { id: item.id })}>
            <View style={styles.thumb}>
              <ProductImage product={item} iconSize={30} />
              {item.sold ? (
                <View style={styles.soldTag}>
                  <Text style={styles.soldTagText}>Vendu</Text>
                </View>
              ) : null}
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.meta}>
                {categoryById(item.category)?.label} · Taille {item.size}
              </Text>
              <Text style={styles.price}>{formatPrice(item.price)}</Text>
            </View>
            <View style={styles.actions}>
              {!item.sold ? (
                <Pressable
                  style={styles.iconBtn}
                  onPress={() => navigation.navigate('EditProduct', { id: item.id })}
                  hitSlop={6}
                  accessibilityLabel="Modifier"
                >
                  <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                </Pressable>
              ) : null}
              <Pressable style={[styles.iconBtn, { backgroundColor: COLORS.errorBg }]} onPress={() => onDelete(item)} hitSlop={6} accessibilityLabel="Supprimer">
                <Ionicons name="trash-outline" size={18} color={COLORS.error} />
              </Pressable>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: 10, marginBottom: 12 },
  thumb: { width: 70, height: 88, borderRadius: 12, overflow: 'hidden', backgroundColor: COLORS.input },
  title: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  meta: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  price: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.primary, marginTop: 6 },
  actions: { gap: 8 },
  soldTag: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(31,20,22,0.78)', paddingVertical: 3 },
  soldTagText: { fontFamily: FONTS.semibold, fontSize: 10.5, color: COLORS.white, textAlign: 'center' },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F5ECED', alignItems: 'center', justifyContent: 'center' },
});
