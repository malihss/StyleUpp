// Petites boîtes de dialogue communes (fonctionnent aussi sur le web).
import { Alert, Platform } from 'react-native';

// Demande une confirmation. Renvoie une promesse : true si l'utilisateur confirme.
export function confirmAction({ title, message, confirmLabel = 'Confirmer', destructive = false }) {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message ?? ''}`));
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ])
  );
}

export function showMessage(title, message) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message ?? ''}`);
  else Alert.alert(title, message);
}

// Fonctionnalité gérée par un autre membre du groupe (en attendant l'intégration).
export const comingSoon = (feature, owner) =>
  showMessage(feature, `Cette fonctionnalité sera branchée par ${owner} lors de l'intégration.`);
