// « Mes ventes » (Profil > Mes ventes) : articles vendus, acheteur, statut de la commande et total encaissé.
import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from '../../components/ScreenHeader';
import ProductImage from '../../components/products/ProductImage';
import StatusBadge from '../../components/orders/StatusBadge';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { cartOrdersService } from '../../services/cartOrdersService';
import { formatPrice } from '../../utils/catalog';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

function SaleRow({ sale }) {
  const date = new Date(sale.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <View style={styles.row}>
      <View style={styles.thumb}>
        <ProductImage uri={sale.image} product={sale} iconSize={24} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.title} numberOfLines={1}>
          {sale.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {sale.buyerName}
          {sale.city ? ` · ${sale.city}` : ''} · {date}
        </Text>
        <View style={styles.bottom}>
          <StatusBadge status={sale.status} />
          <View style={{ alignItems: 'flex-end' }}>
            {sale.originalPrice ? <Text style={styles.strike}>{formatPrice(sale.originalPrice)}</Text> : null}
            <Text style={styles.price}>{formatPrice(sale.price)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function MySalesScreen({ navigation }) {
  const [data, setData] = useState({ sales: [], count: 0, revenue: 0 });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await cartOrdersService.listSales());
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

  let empty = null;
  if (status === 'loading') empty = <LoadingView />;
  else if (status === 'error') empty = <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />;
  else
    empty = (
      <EmptyView
        icon="cash-outline"
        title="Aucune vente pour le moment"
        message="Quand un acheteur commande l’une de vos annonces, elle apparaît ici."
        actionLabel="Publier un article"
        onAction={() => navigation.navigate('AddProduct')}
      />
    );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Mes ventes" onBack={navigation.goBack} />
      <FlatList
        data={status === 'ready' ? data.sales : []}
        keyExtractor={(s) => `${s.orderId}_${s.productId}`}
        contentContainerStyle={[styles.list, !data.sales.length && { flexGrow: 1 }]}
        ListHeaderComponent={
          status === 'ready' && data.count ? (
            <View style={styles.summary}>
              <View style={styles.stat}>
                <Ionicons name="bag-handle-outline" size={20} color={COLORS.white} />
                <Text style={styles.statValue}>{data.count}</Text>
                <Text style={styles.statLabel}>article{data.count > 1 ? 's' : ''} vendu{data.count > 1 ? 's' : ''}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.stat}>
                <Ionicons name="cash-outline" size={20} color={COLORS.white} />
                <Text style={styles.statValue}>{formatPrice(data.revenue)}</Text>
                <Text style={styles.statLabel}>de ventes</Text>
              </View>
            </View>
          ) : null
        }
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
        renderItem={({ item }) => <SaleRow sale={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  list: { paddingHorizontal: 18, paddingBottom: 40 },
  summary: { flexDirection: 'row', backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: 16, marginBottom: 14 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: FONTS.title, fontSize: 22, color: COLORS.white, marginTop: 4 },
  statLabel: { fontFamily: FONTS.regular, fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  divider: { width: 1, backgroundColor: 'rgba(255,255,255,0.25)', marginHorizontal: 8 },
  row: { flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: 10, marginBottom: 10 },
  thumb: { width: 64, height: 78, borderRadius: 12, overflow: 'hidden', backgroundColor: '#F2E9EA' },
  title: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  meta: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 8 },
  strike: { fontFamily: FONTS.regular, fontSize: 11, color: COLORS.textMuted, textDecorationLine: 'line-through' },
  price: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.primary },
});
