import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Language = 'en' | 'hi';
export type UserRole = 'farmer' | 'researcher' | 'admin';

export interface LocationInfo {
  id: number;
  state: string;
  district: string;
  block: string;
  panchayat: string;
  block_id: string;
  lat: number;
  lon: number;
}

export interface UserProfile {
  id: number;
  phone: string;
  email?: string | null;
  name: string;
  role: UserRole;
  preferred_language?: Language;
  location_id?: number;
}

interface AppContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  location: LocationInfo;
  setLocation: (loc: LocationInfo) => void;
  user: UserProfile | null;
  setSession: (user: UserProfile | null, accessToken?: string, refreshToken?: string) => void;
  setUser: (user: UserProfile | null) => void;
  logout: () => void;
  isResearcher: boolean;
}

const DEFAULT_LOCATION: LocationInfo = {
  id: 1,
  state: 'Andhra Pradesh',
  district: 'Anantapur',
  block: 'Anantapur',
  panchayat: 'Anantapur Central',
  block_id: 'BLK_00001',
  lat: 15.56,
  lon: 79.51,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('mm_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const [location, setLocationState] = useState<LocationInfo>(() => {
    try {
      const saved = localStorage.getItem('mm_loc');
      return saved ? JSON.parse(saved) : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });

  const [user, setUserState] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('mm_user');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      return parsed ? { ...parsed, role: parsed.role || 'farmer' } : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    localStorage.setItem('mm_lang', lang);
  }, [lang]);

  const setLocation = useCallback((loc: LocationInfo) => {
    setLocationState(loc);
    localStorage.setItem('mm_loc', JSON.stringify(loc));
  }, []);

  const setSession = useCallback(
    (userData: UserProfile | null, accessToken?: string, refreshToken?: string) => {
      setUserState(userData);
      if (userData) {
        localStorage.setItem('mm_user', JSON.stringify({ ...userData, role: userData.role || 'farmer' }));
        if (accessToken) localStorage.setItem('mm_token', accessToken);
        if (refreshToken) localStorage.setItem('mm_refresh_token', refreshToken);
      } else {
        localStorage.removeItem('mm_user');
        localStorage.removeItem('mm_token');
        localStorage.removeItem('mm_refresh_token');
      }
    },
    []
  );

  const setUser = useCallback((userData: UserProfile | null) => {
    setSession(userData);
  }, [setSession]);

  const logout = useCallback(() => {
    const token = localStorage.getItem('mm_token');
    const refresh = localStorage.getItem('mm_refresh_token');
    if (token) {
      const base =
        import.meta.env.VITE_API_BASE_URL ||
        (typeof window !== 'undefined' && window.location.hostname.includes('onrender.com')
          ? 'https://monsoonmitra-backend.onrender.com'
          : 'http://localhost:8000');
      fetch(`${base}/api/v1/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(refresh ? { refresh_token: refresh } : {}),
      }).catch(() => undefined);
    }
    setSession(null);
  }, [setSession]);

  const isResearcher = user?.role === 'researcher' || user?.role === 'admin';

  return (
    <AppContext.Provider
      value={{ lang, setLang, location, setLocation, user, setSession, setUser, logout, isResearcher }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
