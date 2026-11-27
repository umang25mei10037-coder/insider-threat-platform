import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../api/client';

export type UserType = 'ROLE_ADMIN' | 'ROLE_SOC_ANALYST' | 'ROLE_EMPLOYEE';

interface AuthState {
  token: string | null;
  username: string | null;
  userType: UserType | null;
  isAuthenticated: boolean;
  isEmployee: boolean;
  isSOC: boolean;
  login: (username: string, password: string) => Promise<{ userType: UserType }>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem('sentinel_token'));
  const [username, setUsername] = useState<string | null>(localStorage.getItem('sentinel_user'));
  const [userType, setUserType] = useState<UserType | null>(
    (localStorage.getItem('sentinel_user_type') as UserType) || null
  );

  const isAuthenticated = !!token;
  const isEmployee = userType === 'ROLE_EMPLOYEE';
  const isSOC = userType === 'ROLE_ADMIN' || userType === 'ROLE_SOC_ANALYST';

  useEffect(() => {
    if (token) {
      localStorage.setItem('sentinel_token', token);
    } else {
      localStorage.removeItem('sentinel_token');
    }
  }, [token]);

  useEffect(() => {
    if (username) {
      localStorage.setItem('sentinel_user', username);
    } else {
      localStorage.removeItem('sentinel_user');
    }
  }, [username]);

  useEffect(() => {
    if (userType) {
      localStorage.setItem('sentinel_user_type', userType);
    } else {
      localStorage.removeItem('sentinel_user_type');
    }
  }, [userType]);

  const login = async (user: string, password: string): Promise<{ userType: UserType }> => {
    const form = new URLSearchParams();
    form.append('username', user);
    form.append('password', password);
    const res = await api.post('/auth/login', form, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    const responseUserType = (res.data.user_type || 'ROLE_EMPLOYEE') as UserType;
    const tokenStr = res.data.access_token;
    const userStr = res.data.username || user;

    localStorage.setItem('sentinel_token', tokenStr);
    localStorage.setItem('sentinel_user', userStr);
    localStorage.setItem('sentinel_user_type', responseUserType);

    setToken(tokenStr);
    setUsername(userStr);
    setUserType(responseUserType);
    return { userType: responseUserType };
  };

  const logout = () => {
    localStorage.removeItem('sentinel_token');
    localStorage.removeItem('sentinel_user');
    localStorage.removeItem('sentinel_user_type');
    setToken(null);
    setUsername(null);
    setUserType(null);
  };

  return (
    <AuthContext.Provider value={{ token, username, userType, isAuthenticated, isEmployee, isSOC, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
