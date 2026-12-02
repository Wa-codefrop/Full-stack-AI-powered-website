import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { onIdTokenChanged, signOut, type User } from 'firebase/auth';
import { QueryClient } from '@tanstack/react-query';
import { auth, authReady } from './firebase';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30000 } },
});
type Session = {
  user: User | null;
  ready: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};
const SessionContext = createContext<Session | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ user: User | null; ready: boolean }>({
    user: null,
    ready: false,
  });
  const previousUid = useRef<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let unsubscribe = () => {};
    let active = true;
    void authReady
      .then(() => {
        if (!active) return;
        unsubscribe = onIdTokenChanged(auth, (user) => {
          if (previousUid.current !== (user?.uid ?? null)) queryClient.clear();
          previousUid.current = user?.uid ?? null;
          setState({ user, ready: true });
        });
      })
      .catch(() => {
        if (active) setUnavailable(true);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  async function refresh() {
    await auth.currentUser?.reload();
    await auth.currentUser?.getIdToken(true);
    setState({ user: auth.currentUser, ready: true });
    await queryClient.invalidateQueries();
  }
  async function logout() {
    queryClient.clear();
    await signOut(auth);
  }
  if (unavailable)
    return (
      <main className="centered-page" role="alert">
        <h1>Sign-in is unavailable</h1>
        <p>Allow session storage in your browser, then reload to try again.</p>
        <a href="/sign-in">Reload sign-in</a>
      </main>
    );
  return (
    <SessionContext.Provider value={{ ...state, refresh, logout }}>
      {children}
    </SessionContext.Provider>
  );
}
export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Session provider missing.');
  return session;
}
