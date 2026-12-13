// Publication d'un vêtement (Étudiant 2).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import ScreenHeader from '../../components/ScreenHeader';
import ProductForm from '../../components/products/ProductForm';
import { productService } from '../../services/productService';
import { showMessage } from '../../utils/dialogs';
import { COLORS } from '../../utils/theme';

export default function AddProductScreen({ navigation }) {
  const onSubmit = async (form) => {
    const created = await productService.create(form);
    showMessage('Annonce publiée', 'Votre article est maintenant visible dans le catalogue.');
    navigation.replace('ProductDetails', { id: created.id });
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScreenHeader title="Publier un article" onBack={navigation.goBack} />
      <ProductForm submitLabel="Publier l'annonce" submitIcon="cloud-upload-outline" onSubmit={onSubmit} />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: COLORS.background } });
