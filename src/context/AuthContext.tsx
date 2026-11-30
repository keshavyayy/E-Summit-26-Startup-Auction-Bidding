import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';

export type UserRole = 'admin' | 'viewer';

export interface AppUser {
  uid: string;
  role: UserRole;
  authMethod: 'google' | 'credentials';
  identifier: string;
  displayName: string;
}

interface AuthContextValue {
  user: AppUser | null;
  isAdmin: boolean;
  loading: boolean;
  submittingCredentials: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithCredentials: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingCredentials, setSubmittingCredentials] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Kept strictly in React memory — NEVER written to localStorage/sessionStorage
  const localTokenRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // Do not clobber an active local organizer session when Firebase has no user
      if (!firebaseUser) {
        if (active && !localTokenRef.current) {
          setUser(null);
          setLoading(false);
        } else if (active) {
          setLoading(false);
        }
        return;
      }

      // If user signed in via Google, clear any prior local credential token
      localTokenRef.current = null;
      if (active) setLoading(true);

      try {
        const token = await firebaseUser.getIdToken();
        const res = await fetch('/api/auth/session', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          throw new Error('Unable to verify session access.');
        }

        const data = (await res.json()) as { user: AppUser };
        if (active) {
          setUser(data.user);
          setAuthError(null);
        }
      } catch (error: any) {
        if (active) {
          setUser(null);
          setAuthError(
            error?.message || 'Unable to verify Google account session.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error: any) {
      if (error?.code === 'auth/popup-closed-by-user') {
        return;
      }
      setAuthError(
        error?.message || 'Unable to complete Google Sign-In. Please try again.'
      );
    }
  }, []);

  const signInWithCredentials = useCallback(
    async (username: string, password: string) => {
      setAuthError(null);
      setSubmittingCredentials(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          setAuthError(
            typeof payload?.error === 'string'
              ? payload.error
              : 'Invalid username or password.'
          );
          return;
        }

        // Sign out any lingering Firebase Google session before switching to local admin
        if (auth.currentUser) {
          await firebaseSignOut(auth).catch(() => {});
        }

        localTokenRef.current = payload.token as string;
        setUser(payload.user as AppUser);
        setAuthError(null);
      } catch {
        setAuthError('Unable to reach authentication server. Please try again.');
      } finally {
        setSubmittingCredentials(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setAuthError(null);
    localTokenRef.current = null;
    setUser(null);
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
  }, []);

  const getIdToken = useCallback(async () => {
    if (localTokenRef.current) {
      return localTokenRef.current;
    }
    if (!auth.currentUser) {
      throw new Error('Authentication required. Please sign in.');
    }
    return auth.currentUser.getIdToken();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: user?.role === 'admin',
        loading,
        submittingCredentials,
        authError,
        signInWithGoogle,
        signInWithCredentials,
        signOut,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
