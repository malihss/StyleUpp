// Image d'un vêtement. Sans photo (ou si elle ne charge pas) : illustration avec l'icône de la catégorie.
import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import CategoryIcon from './CategoryIcon';
import { colorById } from '../../utils/catalog';
import { resolveImageUrl } from '../../services/productService';

export default function ProductImage({ product, uri, style, iconSize = 54 }) {
  const [failed, setFailed] = useState(false);
  const source = resolveImageUrl(uri ?? product?.images?.[0]);

  if (source && !failed) {
    return <Image source={{ uri: source }} style={[styles.fill, style]} resizeMode="cover" onError={() => setFailed(true)} />;
  }

  const hex = colorById(product?.color)?.hex ?? '#B98C95';
  return (
    <View style={[styles.fill, styles.placeholder, { backgroundColor: `${hex}22` }, style]}>
      <CategoryIcon category={product?.category} size={iconSize} color={hex === '#F4F1EC' ? '#B9AFA4' : hex} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
