import { createContext, useEffect, useState, useCallback } from 'react';
import type { CatalystUser } from '@/types/catalyst';

export interface AuthContextValue {
  user: CatalystUser | null;
  loading: boolean;
  signOut: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CatalystUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.catalyst?.auth.isUserAuthenticated()
      .then(({ content }) => {
        setUser(content);
        setLoading(false);
      })
      .catch(() => {
        setUser(null);
        setLoading(false);
      });
  }, []);

  const signOut = useCallback(() => {
    const loginUrl = `${window.location.origin}/app/index.html`;
    window.catalyst?.auth.signOut(loginUrl);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
