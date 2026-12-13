// Gestion d'état globale de l'authentification (Context API).
// Expose : user, isAuthenticated, isRestoring, preferences,
//          login, register, logout, updateProfile, changePassword, refreshProfile, updatePreferences.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import {
  DEFAULT_PREFS,
  clearSession,
  getPreferences,
  getSession,
  savePreferences,
  saveSession,
} from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [preferences, setPreferences] = useState(DEFAULT_PREFS);
  const [isRestoring, setIsRestoring] = useState(true); // restauration de la session au lancement

  // Au démarrage : on relit les préférences et la session stockées, puis on vérifie le jeton auprès de l'API
  useEffect(() => {
    (async () => {
      try {
        setPreferences(await getPreferences());
        const session = await getSession();
        if (session?.token) {
          setToken(session.token);
          setUser(session.user);
          try {
            const fresh = await authService.getProfile();
            setUser(fresh);
            await saveSession({ token: session.token, user: fresh });
          } catch (e) {
            if (e.status === 401) {
              // jeton invalide/expiré -> on déconnecte
              await clearSession();
              setToken(null);
              setUser(null);
            }
            // autre erreur (réseau) : on garde la session locale (mode hors-ligne)
          }
        }
      } finally {
        setIsRestoring(false);
      }
    })();
  }, []);

  const updatePreferences = useCallback(async (changes) => {
    const next = await savePreferences(changes);
    setPreferences(next);
    return next;
  }, []);

  const openSession = useCallback(async ({ token: newToken, user: newUser }) => {
    await saveSession({ token: newToken, user: newUser });
    setToken(newToken);
    setUser(newUser);
  }, []);

  const login = useCallback(
    async ({ email, password, rememberEmail }) => {
      const result = await authService.login({ email: email.trim(), password });
      await updatePreferences({ rememberEmail, rememberedEmail: rememberEmail ? email.trim() : '' });
      await openSession(result);
      return result.user;
    },
    [openSession, updatePreferences]
  );

  const register = useCallback(
    async ({ firstName, lastName, email, password }) => {
      const result = await authService.register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      });
      await openSession(result);
      return result.user;
    },
    [openSession]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // même si l'API échoue, on vide la session locale
    }
    await clearSession();
    setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (updates) => {
      const updated = await authService.updateProfile(updates);
      setUser(updated);
      await saveSession({ token, user: updated });
      return updated;
    },
    [token]
  );

  const changePassword = useCallback((payload) => authService.changePassword(payload), []);

  const refreshProfile = useCallback(async () => {
    const fresh = await authService.getProfile();
    setUser(fresh);
    await saveSession({ token, user: fresh });
    return fresh;
  }, [token]);

  const value = useMemo(
    () => ({
      user,
      token,
      preferences,
      isAuthenticated: !!token,
      isRestoring,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      refreshProfile,
      updatePreferences,
    }),
    [user, token, preferences, isRestoring, login, register, logout, updateProfile, changePassword, refreshProfile, updatePreferences]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
