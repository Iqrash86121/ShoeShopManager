import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import apiClient, { authEvents, setAuthToken } from "../api/client";
import { useAlert } from "./AlertContext";

const AuthContext = createContext(null);

const TOKEN_KEY = "anwar_shoes_token";
const ADMIN_KEY = "anwar_shoes_admin";

export function AuthProvider({ children }) {
  const alert = useAlert();
  const queryClient = useQueryClient();
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(null);
  const [isBooting, setIsBooting] = useState(true);
  const handlingExpiry = useRef(false);

  // Restore a saved session when the app starts.
  useEffect(() => {
    (async () => {
      try {
        const [savedToken, savedAdmin] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(ADMIN_KEY),
        ]);
        if (savedToken) {
          setAuthToken(savedToken);
          setToken(savedToken);
          setAdmin(savedAdmin ? JSON.parse(savedAdmin) : null);
        }
      } catch (e) {
        // Corrupt storage: fall back to the login screen.
      } finally {
        setIsBooting(false);
      }
    })();
  }, []);

  const login = useCallback(async (username, password) => {
    const { data } = await apiClient.post("/auth/login", { username, password });
    await AsyncStorage.multiSet([
      [TOKEN_KEY, data.token],
      [ADMIN_KEY, JSON.stringify(data.admin)],
    ]);
    handlingExpiry.current = false;
    setAuthToken(data.token);
    setToken(data.token);
    setAdmin(data.admin);
    return data;
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, ADMIN_KEY]);
    setAuthToken(null);
    setToken(null);
    setAdmin(null);
    queryClient.clear(); // never show the previous session's data after signing in again
  }, [queryClient]);

  // The server says the token is no longer valid: sign out and explain why.
  useEffect(() => {
    authEvents.onUnauthorized = async () => {
      if (handlingExpiry.current) return;
      handlingExpiry.current = true;
      await logout();
      alert.warning("Session expired", "For your security, please sign in again.");
    };
    return () => {
      authEvents.onUnauthorized = null;
    };
  }, [logout, alert]);

  return (
    <AuthContext.Provider value={{ admin, token, isAuthenticated: !!token, isBooting, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
