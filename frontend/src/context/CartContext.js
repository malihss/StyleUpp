// État global du panier (Context API - Étudiant 4).
// Utilisé par l'écran Panier, le bouton « Ajouter au panier » et le badge de la barre d'onglets.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { cartOrdersService } from '../services/cartOrdersService';

const CartContext = createContext(null);

const EMPTY_CART = { items: [], itemCount: 0, unavailableCount: 0, subtotal: 0, shipping: 0, total: 0, missingForFreeShipping: 0 };

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const feedbackTimer = useRef(null);

  const showFeedback = useCallback((type, message) => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setFeedback({ id: Date.now(), type, message });
    feedbackTimer.current = setTimeout(() => setFeedback(null), 3200);
  }, []);

  const clearFeedback = useCallback(() => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setFeedback(null);
  }, []);

  useEffect(() => () => feedbackTimer.current && clearTimeout(feedbackTimer.current), []);

  // Recharge le panier depuis l'API (les articles ont pu être vendus ou supprimés entre-temps).
  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) return EMPTY_CART;
    setStatus((prev) => (prev === 'ready' ? 'ready' : 'loading'));
    setError('');
    try {
      const res = await cartOrdersService.getCart();
      setCart(res);
      setStatus('ready');
      return res;
    } catch (e) {
      setError(e.message || 'Impossible de charger votre panier.');
      setStatus('error');
      throw e;
    }
  }, [isAuthenticated]);

  // Charge le panier à la connexion, le vide à la déconnexion.
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setCart(EMPTY_CART);
      setStatus('idle');
      setError('');
      return;
    }
    refreshCart().catch(() => {});
  }, [isAuthenticated, user?.id, refreshCart]);

  const isInCart = useCallback((productId) => cart.items.some((l) => l.productId === productId), [cart.items]);

  const addToCart = useCallback(
    async (productOrId) => {
      const productId = typeof productOrId === 'string' ? productOrId : productOrId?.id;
      if (!productId) return null;
      try {
        const res = await cartOrdersService.addToCart(productId);
        setCart(res);
        setStatus('ready');
        showFeedback('success', res.message || 'Article ajouté au panier.');
        return res;
      } catch (e) {
        showFeedback('error', e.message || "Impossible d'ajouter cet article au panier.");
        throw e;
      }
    },
    [showFeedback]
  );

  const removeFromCart = useCallback(
    async (productId) => {
      const previous = cart;
      // Mise à jour immédiate de l'écran ; on annule si l'API échoue.
      setCart((c) => ({ ...c, items: c.items.filter((l) => l.productId !== productId) }));
      try {
        const res = await cartOrdersService.removeFromCart(productId);
        setCart(res);
        showFeedback('success', res.message || 'Article retiré du panier.');
        return res;
      } catch (e) {
        setCart(previous);
        showFeedback('error', e.message || "Impossible de retirer l'article.");
        throw e;
      }
    },
    [cart, showFeedback]
  );

  const clearCart = useCallback(async () => {
    const previous = cart;
    setCart(EMPTY_CART);
    try {
      const res = await cartOrdersService.clearCart();
      setCart(res);
      showFeedback('success', res.message || 'Panier vidé.');
      return res;
    } catch (e) {
      setCart(previous);
      showFeedback('error', e.message || 'Impossible de vider le panier.');
      throw e;
    }
  }, [cart, showFeedback]);

  const value = useMemo(
    () => ({
      cart,
      items: cart.items,
      lineCount: cart.items.length, // pastille de l'onglet Panier
      status,
      error,
      feedback,
      showFeedback,
      clearFeedback,
      isInCart,
      refreshCart,
      addToCart,
      removeFromCart,
      clearCart,
    }),
    [cart, status, error, feedback, showFeedback, clearFeedback, isInCart, refreshCart, addToCart, removeFromCart, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart doit être utilisé dans <CartProvider>');
  return ctx;
}
