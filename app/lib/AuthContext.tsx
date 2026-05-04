import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadStoredAuth, setSession as persistSession, clearSession } from './auth';

type Session = { token: string; userId: string } | null;

type AuthContextType = {
  session: Session;
  loading: boolean;
  setSession: (token: string, userId: string) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSessionState] = useState<Session>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredAuth().then((s) => {
      if (s) setSessionState({ token: s.token, userId: s.userId });
      setLoading(false);
    });
  }, []);

  const setSession = (token: string, userId: string) => {
    persistSession(token, userId);
    setSessionState({ token, userId });
  };

  const signOut = () => {
    clearSession();
    setSessionState(null);
  };

  return (
    <AuthContext.Provider value={{ session, loading, setSession, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
