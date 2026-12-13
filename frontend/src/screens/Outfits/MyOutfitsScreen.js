// Écran MyOutfits : liste des tenues créées par l'utilisateur (Étudiant 3).
import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import ScreenHeader, { RoundButton } from '../../components/ScreenHeader';
import OutfitCard from '../../components/outfits/OutfitCard';
import FeedbackToast from '../../components/FeedbackToast';
import { EmptyView, ErrorView, LoadingView } from '../../components/StateView';
import { useFavoritesOutfits } from '../../context/FavoritesOutfitsContext';
import { confirmAction } from '../../utils/dialogs';
import { COLORS } from '../../utils/theme';

export default function MyOutfitsScreen({ navigation }) {
  const {
    outfits,
    outfitsStatus,
    outfitsError,
    feedback,
    clearFeedback,
    refreshOutfits,
    deleteOutfit,
  } = useFavoritesOutfits();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshOutfits().catch(() => {});
    }, [refreshOutfits])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshOutfits();
    } catch {
      // géré par le contexte
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async (outfit) => {
    const ok = await confirmAction({
      title: 'Supprimer la tenue ?',
      message: `La tenue « ${outfit.name} » sera définitivement supprimée.`,
      confirmLabel: 'Supprimer',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteOutfit(outfit.id);
    } catch {
      // erreur affichée dans FeedbackToast
    }
  };

  const addButton = (
    <RoundButton
      icon="add"
      color={COLORS.primary}
      label="Créer une tenue"
      onPress={() => navigation.navigate('OutfitCreator')}
    />
  );

  let empty = null;
  if (outfitsStatus === 'loading' && outfits.length === 0) {
    empty = <LoadingView label="Chargement de vos tenues…" />;
  } else if (outfitsStatus === 'error' && outfits.length === 0) {
    empty = (
      <ErrorView
        message={outfitsError}
        onRetry={() => refreshOutfits().catch(() => {})}
      />
    );
  } else {
    empty = (
      <EmptyView
        icon="sparkles-outline"
        title="Aucune tenue créée"
        message="Assemblez vos vêtements préférés pour enregistrer vos premières tenues."
        actionLabel="Créer une tenue"
        onAction={() => navigation.navigate('OutfitCreator')}
      />
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Mes tenues" onBack={navigation.goBack} right={addButton} />

      <FeedbackToast feedback={feedback} onDismiss={clearFeedback} style={styles.toast} />

      <FlatList
        data={outfits}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={empty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => (
          <OutfitCard
            outfit={item}
            onPress={() => navigation.navigate('OutfitDetails', { id: item.id })}
            onEdit={() =>
              navigation.navigate('OutfitCreator', { outfitId: item.id, outfit: item })
            }
            onDelete={() => handleDelete(item)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  toast: { marginHorizontal: 18, marginBottom: 8 },
  list: { padding: 18, paddingTop: 8, paddingBottom: 40, flexGrow: 1 },
});
