import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [general, setGeneral] = useState({});
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user ?? null);
      setGeneral(data.general ?? {});
      setBrands(data.brands ?? []);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const value = useMemo(() => ({
    user,
    general,
    brands,
    loading,
    refresh,
    async login(email, password) {
      const { data } = await api.post('/auth/login', { email, password });
      setUser(data.user);
      await refresh();
      return data.user;
    },
    async register(payload) {
      const { data } = await api.post('/auth/register', payload);
      setUser(data.user);
      return data.user;
    },
    async logout() {
      await api.post('/auth/logout');
      setUser(null);
    },
  }), [user, general, brands, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return context;
}
