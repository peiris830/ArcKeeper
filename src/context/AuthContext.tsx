import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { FirestoreStoryRepository } from '../lib/storage/firestoreRepo';
import { LocalStoryRepository } from '../lib/storage/localRepo';
import type { StoryRepository } from '../lib/storage/repository';

export type StorageMode = 'cloud' | 'local';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isFirebaseConfigured: boolean;
  usingLocalPreview: boolean;
  mode: StorageMode;
  authError: string | null;
  repository: StoryRepository;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  enterLocalPreview: () => void;
  exitLocalPreview: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const localRepoInstance = new LocalStoryRepository();

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [forceLocalPreview, setForceLocalPreview] = useState<boolean>(!isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      setForceLocalPreview(true);
      return;
    }

    const unsub = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        setUser(firebaseUser);
        if (firebaseUser) {
          setForceLocalPreview(false);
        }
        setLoading(false);
      },
      (err) => {
        setAuthError(err.message);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const mode: StorageMode =
    isFirebaseConfigured && db && user && !forceLocalPreview ? 'cloud' : 'local';

  const repository: StoryRepository = useMemo(() => {
    if (mode === 'cloud' && db && user) {
      return new FirestoreStoryRepository(db, user.uid);
    }
    return localRepoInstance;
  }, [mode, user]);

  const signInWithGoogle = async () => {
    if (!auth || !googleProvider) {
      setAuthError('Firebase is not configured yet. Add keys in .env.local to enable Cloud Sync.');
      return;
    }
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setForceLocalPreview(false);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const signOut = async () => {
    if (auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  };

  const enterLocalPreview = () => {
    setAuthError(null);
    setForceLocalPreview(true);
  };

  const exitLocalPreview = () => {
    if (isFirebaseConfigured) {
      setForceLocalPreview(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseConfigured,
        usingLocalPreview: forceLocalPreview,
        mode,
        authError,
        repository,
        signInWithGoogle,
        signOut,
        enterLocalPreview,
        exitLocalPreview,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
