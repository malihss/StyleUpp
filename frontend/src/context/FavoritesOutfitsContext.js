// Gestion d'état globale des favoris et des tenues (Context API - Étudiant 3).
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { favoritesOutfitsService } from '../services/favoritesOutfitsService';

const FavoritesOutfitsContext = createContext(null);

export function FavoritesOutfitsProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [favoritesStatus, setFavoritesStatus] = useState('idle');
  const [favoritesError, setFavoritesError] = useState('');

  const [outfits, setOutfits] = useState([]);
  const [outfitsStatus, setOutfitsStatus] = useState('idle');
  const [outfitsError, setOutfitsError] = useState('');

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

  useEffect(() => () => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
  }, []);

  const refreshFavorites = useCallback(async () => {
    if (!isAuthenticated) return [];
    setFavoritesStatus((prev) => (prev === 'ready' ? 'ready' : 'loading'));
    setFavoritesError('');
    try {
      const res = await favoritesOutfitsService.getFavorites();
      setFavoriteIds(res.productIds || []);
      setFavorites(res.items || []);
      setFavoritesStatus('ready');
      return res.items || [];
    } catch (e) {
      setFavoritesError(e.message || 'Impossible de charger vos favoris.');
      setFavoritesStatus('error');
      throw e;
    }
  }, [isAuthenticated]);

  const refreshOutfits = useCallback(async () => {
    if (!isAuthenticated) return [];
    setOutfitsStatus((prev) => (prev === 'ready' ? 'ready' : 'loading'));
    setOutfitsError('');
    try {
      const list = await favoritesOutfitsService.listOutfits();
      setOutfits(list);
      setOutfitsStatus('ready');
      return list;
    } catch (e) {
      setOutfitsError(e.message || 'Impossible de charger vos tenues.');
      setOutfitsStatus('error');
      throw e;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setFavoriteIds([]);
      setFavorites([]);
      setFavoritesStatus('idle');
      setFavoritesError('');
      setOutfits([]);
      setOutfitsStatus('idle');
      setOutfitsError('');
      return;
    }
    refreshFavorites().catch(() => {});
    refreshOutfits().catch(() => {});
  }, [isAuthenticated, user?.id, refreshFavorites, refreshOutfits]);

  const isFavorite = useCallback((productId) => favoriteIds.includes(productId), [favoriteIds]);

  const addFavorite = useCallback(
    async (productOrId) => {
      const productId = typeof productOrId === 'string' ? productOrId : productOrId?.id;
      const productObj = typeof productOrId === 'object' ? productOrId : null;
      if (!productId) return null;

      const prevIds = favoriteIds;
      const prevItems = favorites;

      if (!prevIds.includes(productId)) {
        setFavoriteIds([productId, ...prevIds]);
        if (productObj) setFavorites([productObj, ...prevItems]);
      }

      try {
        const res = await favoritesOutfitsService.addFavorite(productId);
        setFavoriteIds(res.productIds || []);
        setFavorites(res.items || []);
        setFavoritesStatus('ready');
        showFeedback('success', res.message || 'Vêtement ajouté aux favoris.');
        return res;
      } catch (e) {
        setFavoriteIds(prevIds);
        setFavorites(prevItems);
        showFeedback('error', e.message || "Impossible d'ajouter aux favoris.");
        throw e;
      }
    },
    [favoriteIds, favorites, showFeedback]
  );

  const removeFavorite = useCallback(
    async (productId) => {
      if (!productId) return null;
      const prevIds = favoriteIds;
      const prevItems = favorites;

      setFavoriteIds((ids) => ids.filter((id) => id !== productId));
      setFavorites((items) => items.filter((item) => item.id !== productId));

      try {
        const res = await favoritesOutfitsService.removeFavorite(productId);
        setFavoriteIds(res.productIds || []);
        setFavorites(res.items || []);
        setFavoritesStatus('ready');
        showFeedback('success', res.message || 'Vêtement retiré des favoris.');
        return res;
      } catch (e) {
        setFavoriteIds(prevIds);
        setFavorites(prevItems);
        showFeedback('error', e.message || 'Impossible de retirer ce favori.');
        throw e;
      }
    },
    [favoriteIds, favorites, showFeedback]
  );

  const toggleFavorite = useCallback(
    async (product) => {
      const productId = typeof product === 'string' ? product : product?.id;
      if (!productId) return { ok: false };
      if (favoriteIds.includes(productId)) {
        await removeFavorite(productId);
        return { ok: true, added: false };
      }
      await addFavorite(product);
      return { ok: true, added: true };
    },
    [favoriteIds, addFavorite, removeFavorite]
  );

  const createOutfit = useCallback(
    async (payload) => {
      try {
        const created = await favoritesOutfitsService.createOutfit(payload);
        setOutfits((prev) => [created, ...prev]);
        setOutfitsStatus('ready');
        showFeedback('success', `Tenue « ${created.name} » créée avec succès.`);
        return created;
      } catch (e) {
        showFeedback('error', e.message || 'Impossible de créer la tenue.');
        throw e;
      }
    },
    [showFeedback]
  );

  const updateOutfit = useCallback(
    async (id, payload) => {
      try {
        const updated = await favoritesOutfitsService.updateOutfit(id, payload);
        setOutfits((prev) => prev.map((o) => (o.id === id ? updated : o)));
        setOutfitsStatus('ready');
        showFeedback('success', `Tenue « ${updated.name} » mise à jour.`);
        return updated;
      } catch (e) {
        showFeedback('error', e.message || 'Impossible de modifier la tenue.');
        throw e;
      }
    },
    [showFeedback]
  );

  const deleteOutfit = useCallback(
    async (id) => {
      const prev = outfits;
      setOutfits((list) => list.filter((o) => o.id !== id));
      try {
        const res = await favoritesOutfitsService.removeOutfit(id);
        showFeedback('success', res.message || 'Tenue supprimée.');
        return res;
      } catch (e) {
        setOutfits(prev);
        showFeedback('error', e.message || 'Impossible de supprimer la tenue.');
        throw e;
      }
    },
    [outfits, showFeedback]
  );

  const value = useMemo(
    () => ({
      favoriteIds,
      favorites,
      favoritesStatus,
      favoritesError,
      outfits,
      outfitsStatus,
      outfitsError,
      feedback,
      showFeedback,
      clearFeedback,
      isFavorite,
      refreshFavorites,
      addFavorite,
      removeFavorite,
      toggleFavorite,
      refreshOutfits,
      createOutfit,
      updateOutfit,
      deleteOutfit,
    }),
    [
      favoriteIds,
      favorites,
      favoritesStatus,
      favoritesError,
      outfits,
      outfitsStatus,
      outfitsError,
      feedback,
      showFeedback,
      clearFeedback,
      isFavorite,
      refreshFavorites,
      addFavorite,
      removeFavorite,
      toggleFavorite,
      refreshOutfits,
      createOutfit,
      updateOutfit,
      deleteOutfit,
    ]
  );

  return <FavoritesOutfitsContext.Provider value={value}>{children}</FavoritesOutfitsContext.Provider>;
}

export function useFavoritesOutfits() {
  const ctx = useContext(FavoritesOutfitsContext);
  if (!ctx) throw new Error('useFavoritesOutfits doit être utilisé dans <FavoritesOutfitsProvider>');
  return ctx;
}
