import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { SESSION_ENDED } from "../services/api.js";
import { login as loginRequest, me, register as registerRequest } from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("raveos_user");
    return raw ? JSON.parse(raw) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("raveos_token"));
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    me()
      .then((current) => {
        setUser(current);
        localStorage.setItem("raveos_user", JSON.stringify(current));
      })
      .catch(() => {
        // An expired session is handled below. A network problem must not sign anyone out.
      })
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    window.addEventListener(SESSION_ENDED, logout);
    return () => window.removeEventListener(SESSION_ENDED, logout);
  }, []);

  function persist(auth) {
    setToken(auth.token);
    setUser(auth.user);
    localStorage.setItem("raveos_token", auth.token);
    localStorage.setItem("raveos_user", JSON.stringify(auth.user));
  }

  async function login(credentials) {
    const auth = await loginRequest(credentials);
    persist(auth);
    return auth.user;
  }

  async function register(payload) {
    return registerRequest(payload);
  }

  function updateSession(auth) {
    persist(auth);
  }

  function logout() {
    setToken(null);
    setUser(null);
    localStorage.removeItem("raveos_token");
    localStorage.removeItem("raveos_user");
  }

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      updateSession,
      logout,
      isAuthenticated: Boolean(token && user),
      role: user?.role,
    }),
    [user, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
