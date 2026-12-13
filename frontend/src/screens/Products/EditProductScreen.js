// Modification / suppression d'une annonce par son vendeur (Étudiant 2).
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from '../../components/ScreenHeader';
import ProductForm from '../../components/products/ProductForm';
import { ErrorView, LoadingView } from '../../components/StateView';
import { useAuth } from '../../context/AuthContext';
import { productService } from '../../services/productService';
import { confirmAction, showMessage } from '../../utils/dialogs';
import { COLORS, FONTS } from '../../utils/theme';

export default function EditProductScreen({ navigation, route }) {
  const { id } = route.params;
  const { user } = useAuth();
  const [initial, setInitial] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const p = await productService.getById(id);
      if (p.sellerId !== user?.id) throw new Error("Vous ne pouvez modifier que vos propres annonces.");
      setInitial({
        title: p.title,
        description: p.description,
        price: String(p.price),
        category: p.category,
        size: p.size,
        color: p.color,
        condition: p.condition,
        photos: p.images ?? [],
      });
      setStatus('ready');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, [id, user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const onSubmit = async (form) => {
    await productService.update(id, form);
    showMessage('Annonce mise à jour', 'Vos modifications ont été enregistrées.');
    navigation.goBack();
  };

  const onDelete = async () => {
    const ok = await confirmAction({
      title: 'Supprimer l’annonce ?',
      message: 'Cette action est définitive.',
      confirmLabel: 'Supprimer',
      destructive: true,
    });
    if (!ok) return;
    try {
      await productService.remove(id);
      // Revenir avant la page de détails (qui n'existe plus)
      const routes = navigation.getState().routes;
      const prev = routes[routes.length - 2];
      navigation.pop(prev?.name === 'ProductDetails' ? 2 : 1);
    } catch (e) {
      showMessage('Erreur', e.message);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Modifier l'annonce" onBack={navigation.goBack} />
      {status === 'loading' ? (
        <LoadingView />
      ) : status === 'error' ? (
        <ErrorView message={error} onRetry={() => { setStatus('loading'); load(); }} />
      ) : (
        <ProductForm
          initial={initial}
          submitLabel="Enregistrer les modifications"
          onSubmit={onSubmit}
          footer={
            <Pressable style={styles.delete} onPress={onDelete}>
              <Ionicons name="trash-outline" size={17} color={COLORS.error} />
              <Text style={styles.deleteText}>Supprimer l'annonce</Text>
            </Pressable>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  delete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 18, padding: 10 },
  deleteText: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.error },
});
