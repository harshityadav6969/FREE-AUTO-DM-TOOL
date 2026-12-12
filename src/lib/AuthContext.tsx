import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  User, 
  signInWithPopup, 
  signInWithRedirect,
  GoogleAuthProvider, 
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import AuthDialog from '../components/AuthDialog';
import { auth } from './firebase';
import { db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { UserProfile } from '../types';
import { attachPendingIgToken } from './pendingIg';

async function claimSeat(u: User) {
  // Grants a founding (lifetime Pro) seat while seats remain; safe to call repeatedly.
  try {
    if (!u.emailVerified) await u.reload().catch(() => {}); // picks up a just-clicked verification link
    if (!u.emailVerified) return;
    const token = await u.getIdToken(true);
    await fetch('/api/billing?action=claim', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  } catch (e) {
    console.warn('Founding seat check failed', e);
  }
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  /** Opens the sign-in dialog (Google or email). */
  signIn: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, name: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
      console.log("Google auth state changed, user:", nextUser?.uid ?? null);

      if (!nextUser) return;
      (async () => {
        try {
          await attachPendingIgToken(nextUser.uid);
        } catch (e) {
          console.error("Pending IG attach after Google auth failed", e);
        }
        try {
          const ref = doc(db, "users", nextUser.uid);
          const existing = await getDoc(ref);
          if (!existing.exists()) {
            await setDoc(ref, {
              uid: nextUser.uid,
              email: nextUser.email ?? "",
              displayName: nextUser.displayName ?? "User",
              photoURL: nextUser.photoURL ?? "",
              subscriptionTier: "FREE",
              createdAt: new Date().toISOString(),
            });
          }
        } catch (e) {
          console.error("Failed to create user profile", e);
        }
        await claimSeat(nextUser);
      })();
    });
    return unsubscribe;
  }, []);

  const profile = user ? {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? 'User',
    photoURL: user.photoURL ?? '',
    subscriptionTier: 'free',
    createdAt: user.metadata.creationTime ? new Date(user.metadata.creationTime).getTime() : Date.now(),
  } satisfies UserProfile : null;

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      const firebaseError = error as { code?: string };

      if (
        firebaseError.code === 'auth/popup-blocked' ||
        firebaseError.code === 'auth/popup-closed-by-user' ||
        firebaseError.code === 'auth/cancelled-popup-request'
      ) {
        await signInWithRedirect(auth, provider);
        return;
      }

      console.error("Login failed:", error);
      throw error;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
    setDialogOpen(false);
  };

  const signUpWithEmail = async (email: string, password: string, name: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
    await sendEmailVerification(cred.user, { url: `${window.location.origin}/dashboard` }).catch(() => {});
    setDialogOpen(false);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerification = async () => {
    if (auth.currentUser) await sendEmailVerification(auth.currentUser, { url: `${window.location.origin}/dashboard` });
  };

  const googleFromDialog = async () => {
    await loginWithGoogle();
    setDialogOpen(false);
  };

  const logout = async () => {
    ['ig_access_token', 'ig_connected', 'ig_username', 'ig_user_id', 'ig_account'].forEach((k) => localStorage.removeItem(k));
    sessionStorage.removeItem('pendingIgToken');
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user, profile, loading,
        signIn: async () => setDialogOpen(true),
        loginWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, resendVerification, logout,
      }}
    >
      {children}
      {dialogOpen && !user && (
        <AuthDialog
          onClose={() => setDialogOpen(false)}
          onGoogle={googleFromDialog}
          onEmailSignIn={signInWithEmail}
          onEmailSignUp={signUpWithEmail}
          onReset={resetPassword}
        />
      )}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
