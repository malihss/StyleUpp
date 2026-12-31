// Navigation principale + protection des écrans.
// - Non connecté  -> seule la pile Auth (Onboarding, Login, Register) est accessible.
// - Connecté      -> seule la pile App (onglets + EditProfile) est accessible.
// Il est donc impossible d'atteindre un écran protégé sans session valide.
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import OnboardingScreen from '../screens/Onboarding/OnboardingScreen';
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import EditProfileScreen from '../screens/Profile/EditProfileScreen';
import SmartAssistantChatScreen from '../screens/messaging/SmartAssistantChatScreen';
import MessagesScreen from '../screens/messaging/MessagesScreen';
import ChatScreen from '../screens/messaging/ChatScreen';
import MySalesScreen from '../screens/Orders/MySalesScreen';
import CartScreen from '../screens/Cart/CartScreen';
import CheckoutScreen from '../screens/Cart/CheckoutScreen';
import OrderConfirmationScreen from '../screens/Cart/OrderConfirmationScreen';
import MyOrdersScreen from '../screens/Orders/MyOrdersScreen';
import OrderDetailsScreen from '../screens/Orders/OrderDetailsScreen';
import FavoritesScreen from '../screens/Favorites/FavoritesScreen';
import OutfitCreatorScreen from '../screens/Outfits/OutfitCreatorScreen';
import MyOutfitsScreen from '../screens/Outfits/MyOutfitsScreen';
import OutfitDetailsScreen from '../screens/Outfits/OutfitDetailsScreen';
import HomeScreen from '../screens/Products/HomeScreen';
import CatalogScreen from '../screens/Products/CatalogScreen';
import ProductDetailsScreen from '../screens/Products/ProductDetailsScreen';
import AddProductScreen from '../screens/Products/AddProductScreen';
import EditProductScreen from '../screens/Products/EditProductScreen';
import MyProductsScreen from '../screens/Products/MyProductsScreen';
import TabBar from '../components/TabBar';
import { COLORS } from '../utils/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: COLORS.background, primary: COLORS.primary } };

function AuthStack() {
  return (
    <Stack.Navigator initialRouteName="Onboarding" screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

// Onglets : Accueil (Étudiant 2), Panier (4), Favoris (3), Messages = conversations + assistant (5), Profil (1).
function MainTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Favorites" component={FavoritesScreen} />
      <Tab.Screen name="Messages" component={MessagesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      {/* Étudiant 5 – messagerie (plein écran : la zone de saisie n'est pas cachée par les onglets) */}
      <Stack.Screen name="Assistant" component={SmartAssistantChatScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="MySales" component={MySalesScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      {/* Étudiant 2 – catalogue et annonces */}
      <Stack.Screen name="Catalog" component={CatalogScreen} />
      <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
      <Stack.Screen name="AddProduct" component={AddProductScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="EditProduct" component={EditProductScreen} />
      <Stack.Screen name="MyProducts" component={MyProductsScreen} />
      {/* Étudiant 3 – favoris et tenues */}
      <Stack.Screen name="MyOutfits" component={MyOutfitsScreen} />
      <Stack.Screen name="OutfitCreator" component={OutfitCreatorScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="OutfitDetails" component={OutfitDetailsScreen} />
      {/* Étudiant 4 – panier et commandes */}
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} options={{ gestureEnabled: false, animation: 'fade' }} />
      <Stack.Screen name="MyOrders" component={MyOrdersScreen} />
      <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, isRestoring } = useAuth();

  if (isRestoring) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary }}>
        <ActivityIndicator size="large" color={COLORS.white} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>{isAuthenticated ? <AppStack /> : <AuthStack />}</NavigationContainer>
  );
}
