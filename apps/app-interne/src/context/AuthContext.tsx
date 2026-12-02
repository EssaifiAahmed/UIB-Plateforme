import React, { createContext, useContext, useState, useEffect } from 'react';

export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ETUDIANT = 'ETUDIANT',
  PROFESSEUR = 'PROFESSEUR',
  PRESIDENT = 'PRESIDENT',
  DIRECTEUR_PEDAGOGIQUE = 'DIRECTEUR_PEDAGOGIQUE',
  AGENT_SCOLARITE = 'AGENT_SCOLARITE',
  AGENT_RH = 'AGENT_RH',
  AGENT_FINANCE = 'AGENT_FINANCE',
}

interface User {
  email: string;
  sub: number; // personne_id
  nom: string;
  prenom: string;
  roles: Role[];
  ecole_id?: number;
  campus_id?: number;
  agent_id?: number;
  prof_id?: number;
  ecole?: {
    id?: number;
    id_ecole?: number;
    nom: string;
    campus?: {
      id_campus: number;
      nom: string;
      ville?: string;
    };
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, userData: User, remember?: boolean) => void;
  logout: () => void;
  hasRole: (role: Role) => boolean;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clearAuthStorage = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
};

const getJwtExpiryTimestamp = (jwt: string) => {
  try {
    const payload = JSON.parse(atob(jwt.split('.')[1] || ''));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

const isJwtExpired = (jwt: string) => {
  const expiry = getJwtExpiryTimestamp(jwt);
  return expiry !== null && expiry <= Date.now();
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('token') || sessionStorage.getItem('token');
    const savedUser = localStorage.getItem('user') || sessionStorage.getItem('user');

    if (savedToken && savedUser) {
      if (isJwtExpired(savedToken)) {
        clearAuthStorage();
        window.location.replace('/login');
        setLoading(false);
        return;
      }

      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = (newToken: string, userData: User, remember = false) => {
    setToken(newToken);
    setUser(userData);
    const persistentStorage = remember ? localStorage : sessionStorage;
    const transientStorage = remember ? sessionStorage : localStorage;

    transientStorage.removeItem('token');
    transientStorage.removeItem('user');
    persistentStorage.setItem('token', newToken);
    persistentStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    clearAuthStorage();
    window.location.replace('/login');
  };

  useEffect(() => {
    if (!token) return;

    const expiry = getJwtExpiryTimestamp(token);
    if (expiry === null) return;

    const delay = expiry - Date.now();
    if (delay <= 0) {
      logout();
      return;
    }

    const timeout = window.setTimeout(logout, delay);
    return () => window.clearTimeout(timeout);
  }, [token]);

  const hasRole = (role: Role) => {
    return user?.roles.includes(role) || false;
  };

  const value = {
    user,
    token,
    login,
    logout,
    hasRole,
    isAuthenticated: !!token,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
