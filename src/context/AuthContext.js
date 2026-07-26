import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";

const STORAGE_KEY = "tig-mobile-auth";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    restore();
  }, []);

  async function restore() {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (!stored) {
        setIsLoading(false);
        return;
      }

      const parsed = JSON.parse(stored);
      setToken(parsed.token);
      setUser(parsed.user);
      const currentUser = await api.get("/api/auth/me", parsed.token);
      await persist(parsed.token, currentUser);
    } catch {
      await logout();
    } finally {
      setIsLoading(false);
    }
  }

  async function persist(nextToken, nextUser) {
    setToken(nextToken);
    setUser(nextUser);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ token: nextToken, user: nextUser }));
  }

  async function login(email, password) {
    const result = await api.post("/api/auth/login", { email, password });
    await persist(result.token, result.user);
  }

  async function logout() {
    setToken(null);
    setUser(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }

  const value = useMemo(() => ({
    token,
    user,
    isLoading,
    login,
    logout
  }), [token, user, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
