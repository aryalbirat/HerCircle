import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import API from "../services/api";

const AuthContext = createContext(null);

function getStoredToken() {
  return localStorage.getItem("hc_token") || localStorage.getItem("token") || null;
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem("hc_user") || localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch (_err) {
    return null;
  }
}

function clearAuthStorage() {
  localStorage.removeItem("hc_token");
  localStorage.removeItem("hc_user");
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("role");
}

function persistAuthStorage(nextToken, nextUser) {
  if (nextToken) {
    localStorage.setItem("hc_token", nextToken);
  }
  if (nextUser) {
    localStorage.setItem("hc_user", JSON.stringify(nextUser));
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearAuthStorage();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await API.get("/auth/me");
      const freshUser = res.data?.user || null;
      if (freshUser) {
        persistAuthStorage(activeToken, freshUser);
        setToken(activeToken);
        setUser(freshUser);
      }
      return freshUser;
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        if (status === 403) {
          toast.error(
            err.response?.data?.message || "Your account has been suspended by an administrator."
          );
        }
        logout();
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (getStoredToken()) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  const login = useCallback(async (identifier, password) => {
    const res = await API.post("/auth/login", { identifier, password });
    const { token: nextToken, user: nextUser } = res.data;
    persistAuthStorage(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await API.post("/auth/register", payload);
    const { token: nextToken, user: nextUser } = res.data;
    persistAuthStorage(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  const updateUserState = useCallback((nextUser) => {
    setUser(nextUser);
    const activeToken = getStoredToken();
    if (activeToken && nextUser) {
      persistAuthStorage(activeToken, nextUser);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        refreshUser,
        updateUserState
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
