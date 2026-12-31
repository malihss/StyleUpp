// Nombre de messages non lus (pastille de l'onglet Messages). Rafraîchi toutes les 20 s quand on est connecté.
//
//   const { unreadCount, refreshUnread } = useMessages();
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './AuthContext';
import { messagingService } from '../services/messagingService';

const POLL_MS = 20000;
const MessagesContext = createContext(null);

export function MessagesProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(async () => {
    try {
      const list = await messagingService.listConversations();
      setUnreadCount(list.reduce((sum, c) => sum + (c.unreadCount || 0), 0));
      return list;
    } catch {
      return null; // pas bloquant (hors ligne, session expirée...)
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setUnreadCount(0);
      return undefined;
    }
    refreshUnread();
    const timer = setInterval(refreshUnread, POLL_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshUnread());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [isAuthenticated, user?.id, refreshUnread]);

  const value = useMemo(() => ({ unreadCount, refreshUnread }), [unreadCount, refreshUnread]);
  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>;
}

export function useMessages() {
  const ctx = useContext(MessagesContext);
  if (!ctx) throw new Error('useMessages doit être utilisé dans <MessagesProvider>');
  return ctx;
}
