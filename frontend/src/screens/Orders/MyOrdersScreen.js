// Historique des commandes avec filtre par statut (Étudiant 4).
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import ScreenHeader from '../../components/ScreenHeader';
import OrderCard from '../../components/orders/OrderCard';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { cartOrdersService } from '../../services/cartOrdersService';
import { ORDER_FILTERS, filterOrders } from '../../utils/orderUtils';
import { COLORS, FONTS, RADIUS } from '../../utils/theme';

export default function MyOrdersScreen({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setError('');
    try {
      setOrders(await cartOrdersService.listOrders());
      setStatus('ready');
    } catch (e) {
      setError(e.message || 'Impossible de charger vos commandes.');
      setStatus('error');
    }
  }, []);

  // Recharge à chaque retour sur l'écran (le statut a pu changer dans le détail).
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

  const visible = filterOrders(orders, filter);

  let empty;
  if (status === 'loading' && orders.length === 0) empty = <LoadingView label="Chargement de vos commandes…" />;
  else if (status === 'error' && orders.length === 0) empty = <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />;
  else if (orders.length === 0) {
    empty = (
      <EmptyView
        icon="receipt-outline"
        title="Aucune commande"
        message="Vos commandes apparaîtront ici dès votre premier achat."
        actionLabel="Découvrir le catalogue"
        onAction={() => navigation.navigate('Catalog')}
      />
    );
  } else {
    empty = <EmptyView icon="funnel-outline" title="Aucune commande dans cette catégorie" message="Choisissez un autre filtre pour voir vos autres commandes." />;
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Mes commandes" onBack={navigation.goBack} />

      {orders.length > 0 ? (
        <View style={styles.filters}>
          {ORDER_FILTERS.map((f) => {
            const active = filter === f.id;
            const n = filterOrders(orders, f.id).length;
            return (
              <Pressable key={f.id} onPress={() => setFilter(f.id)} style={[styles.chip, active && styles.chipActive]} accessibilityRole="button" accessibilityState={{ selected: active }}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label} ({n})</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {status === 'error' && orders.length > 0 ? (
        <View style={styles.offline}>
          <Text style={styles.offlineText} numberOfLines={2}>{error}</Text>
          <Text style={styles.offlineLink} onPress={load}>Réessayer</Text>
        </View>
      ) : null}

      <FlatList
        data={visible}
        keyExtractor={(o) => o.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={empty}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        renderItem={({ item }) => <OrderCard order={item} onPress={() => navigation.navigate('OrderDetails', { id: item.id })} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 18, paddingBottom: 8 },
  chip: { borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.text },
  chipTextActive: { color: COLORS.white },
  list: { padding: 18, paddingTop: 8, paddingBottom: 40, flexGrow: 1 },
  offline: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.errorBg, marginHorizontal: 18, marginBottom: 6, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  offlineText: { flex: 1, fontFamily: FONTS.regular, fontSize: 12, color: COLORS.error },
  offlineLink: { fontFamily: FONTS.semibold, fontSize: 12.5, color: COLORS.primary, marginLeft: 10 },
});
