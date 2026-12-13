"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { clearStoredToken, getStoredToken, hasSessionHint, setStoredToken } from "@/lib/auth-storage";
import type { RoleName, UserProfile } from "@/types/auth";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  suppressNextRedirect: boolean;
  clearLogoutRedirect: () => void;
  login: (identifier: string, password: string, rememberMe: boolean) => Promise<string>;
  demoLogin: (role: RoleName) => Promise<string>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
  canAccessRoute: (route: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ROUTE_ALLOWED_ROLES: Record<string, RoleName[]> = {
  "/dashboard": ["system_admin", "city_engineer", "ward_engineer", "field_crew"],
  "/live-map": ["system_admin", "city_engineer", "ward_engineer", "field_crew"],
  "/leak-detection": ["system_admin", "city_engineer", "ward_engineer", "field_crew"],
  "/impact": ["system_admin", "city_engineer", "ward_engineer"],
  "/repairs": ["system_admin", "city_engineer", "ward_engineer", "field_crew"],
  "/sensors": ["system_admin", "city_engineer", "ward_engineer", "field_crew"],
  "/analytics": ["system_admin", "city_engineer", "ward_engineer"],
  "/settings": ["system_admin", "city_engineer", "ward_engineer", "field_crew"],
  "/profile": ["system_admin", "city_engineer", "ward_engineer", "field_crew"],
  "/field": ["system_admin", "city_engineer", "ward_engineer", "field_crew"],
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [suppressNextRedirect, setSuppressNextRedirect] = useState<boolean>(false);

  const clearLogoutRedirect = useCallback(() => {
    setSuppressNextRedirect(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token && !hasSessionHint()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await apiClient.me();
      setUser(profile);
    } catch (err) {
      if (err instanceof ApiClientError && (err.status === 401 || err.status === 403)) {
        clearStoredToken();
        setUser(null);
      } else {
        // Transient network failure should not silently erase a persisted session token
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void refreshUser();
      }
    });
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const login = useCallback(
    async (identifier: string, password: string, rememberMe: boolean): Promise<string> => {
      setSuppressNextRedirect(false);
      const res = await apiClient.login({
        identifier,
        password,
        remember_me: rememberMe,
      });
      setStoredToken(res.access_token, rememberMe);
      setUser(res.user);
      return res.redirect_to;
    },
    []
  );

  const demoLogin = useCallback(async (role: RoleName): Promise<string> => {
    setSuppressNextRedirect(false);
    const res = await apiClient.demoLogin(role);
    setStoredToken(res.access_token, false);
    setUser(res.user);
    return res.redirect_to;
  }, []);

  const logout = useCallback(async () => {
    setSuppressNextRedirect(true);
    try {
      await apiClient.logout();
    } catch {
      // Clear client token even if backend is offline
    } finally {
      clearStoredToken();
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback(
    (perm: string) => {
      if (!user) return false;
      return user.permissions.includes(perm);
    },
    [user]
  );

  const canAccessRoute = useCallback(
    (route: string) => {
      if (!user) return false;
      const allowed = ROUTE_ALLOWED_ROLES[route];
      if (!allowed) return true;
      return allowed.includes(user.role);
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      suppressNextRedirect,
      clearLogoutRedirect,
      login,
      demoLogin,
      logout,
      refreshUser,
      hasPermission,
      canAccessRoute,
    }),
    [
      user,
      loading,
      suppressNextRedirect,
      clearLogoutRedirect,
      login,
      demoLogin,
      logout,
      refreshUser,
      hasPermission,
      canAccessRoute,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return ctx;
}
