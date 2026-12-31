import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';
import { Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold } from '@expo-google-fonts/poppins';
import { AuthProvider } from './src/context/AuthContext';
import { FavoritesOutfitsProvider } from './src/context/FavoritesOutfitsContext';
import { CartProvider } from './src/context/CartContext';
import { MessagesProvider } from './src/context/MessagesContext';
import AppNavigator from './src/navigation/AppNavigator';
import { COLORS } from './src/utils/theme';

export default function App() {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary }}>
        <ActivityIndicator color={COLORS.white} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <FavoritesOutfitsProvider>
          <CartProvider>
            <MessagesProvider>
              <AppNavigator />
            </MessagesProvider>
          </CartProvider>
        </FavoritesOutfitsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
