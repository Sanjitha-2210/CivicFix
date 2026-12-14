import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerCitizen,
} from '../services/authService';
import { disconnectSocket } from '../services/socketClient';
import {
  clearStoredToken,
  getPortalScope,
  getStoredToken,
  setStoredToken,
} from '../utils/tokenStorage';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const location = useLocation();
  const portalScope = getPortalScope(location.pathname);

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken(portalScope));
  const [loading, setLoading] = useState(Boolean(getStoredToken(portalScope)));

  const clearAuthState = useCallback(
    (targetScope = portalScope) => {
      clearStoredToken(targetScope);
      setToken(null);
      setUser(null);
    },
    [portalScope]
  );

  const refreshUser = useCallback(async () => {
    const activeToken = getStoredToken(portalScope);
    if (!activeToken) {
      setToken(null);
      setUser(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const data = await fetchCurrentUser();
      setUser(data.user);
      setToken(activeToken);
      return data.user;
    } catch {
      clearAuthState(portalScope);
      return null;
    } finally {
      setLoading(false);
    }
  }, [portalScope, clearAuthState]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuthState(getPortalScope());
    };

    window.addEventListener('civicfix:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('civicfix:unauthorized', handleUnauthorized);
    };
  }, [clearAuthState]);

  const login = useCallback(
    async (credentials) => {
      const scope = getPortalScope();
      const data = await loginUser(credentials);
      setStoredToken(data.token, scope);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    },
    []
  );

  const register = useCallback(async (payload) => {
    return registerCitizen(payload);
  }, []);

  const logout = useCallback(async () => {
    const scope = getPortalScope();
    disconnectSocket();
    try {
      if (getStoredToken(scope)) {
        await logoutUser();
      }
    } catch {
      // Proceed with client-side cleanup even if network call fails
    } finally {
      clearAuthState(scope);
    }
  }, [clearAuthState]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, token, loading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
