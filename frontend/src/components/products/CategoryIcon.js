// Icônes des catégories. Robe, pantalon et veste sont dessinés en SVG
// (ils n'existent pas dans les packs d'icônes) ; les autres viennent de MaterialCommunityIcons.
import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const PATHS = {
  robes: 'M9 2h6l-1 3.5 2.5 3-1.2 1.3L19 21H5l3.7-11.2L7.5 8.5 10 5.5z',
  pantalons: 'M6 2h12l1 20h-5l-2-12.5L10 22H5z',
  vestes:
    'M8.5 2 12 5l3.5-3L21 5v7l-2.5.8V22H14v-9l-2-4-2 4v9H5.5v-9.2L3 12V5z',
};

const MCI = {
  hauts: 'tshirt-crew-outline',
  chaussures: 'shoe-heel',
  accessoires: 'purse-outline',
};

export default function CategoryIcon({ category, size = 24, color }) {
  if (PATHS[category]) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={PATHS[category]} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    );
  }
  return <MaterialCommunityIcons name={MCI[category] ?? 'hanger'} size={size} color={color} />;
}
