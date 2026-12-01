import { createContext, useContext, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { api } from './services/api';

type Admin = { username: string };

interface AuthContextType {
  isAuthenticated: boolean;
  username?: string;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    localStorage.removeItem('rh_auth');

    const interceptor = api.interceptors.response.use(undefined, error => {
      if (isAxiosError(error) && error.response?.status === 401 && error.config?.url !== '/rh/auth/login') {
        setAdmin(null);
      }
      return Promise.reject(error);
    });

    api.get<Admin>('/rh/auth/session', { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setAdmin(data); })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });

    return () => {
      controller.abort();
      api.interceptors.response.eject(interceptor);
    };
  }, []);

  async function login(username: string, password: string) {
    await api.post('/rh/auth/login', { username, password });
    const { data } = await api.get<Admin>('/rh/auth/session');
    setAdmin(data);
  }

  async function logout() {
    await api.post('/rh/auth/logout');
    setAdmin(null);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated: Boolean(admin), username: admin?.username, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
