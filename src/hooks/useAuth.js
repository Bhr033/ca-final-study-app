import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase/client';

const ERROR_MESSAGES = {
  'auth/email-already-in-use': 'An account already exists for that email — try signing in instead.',
  'auth/invalid-email': 'That email address doesn\u2019t look right.',
  'auth/weak-password': 'Password should be at least 6 characters.',
  'auth/wrong-password': 'Incorrect password.',
  'auth/user-not-found': 'No account found for that email.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/too-many-requests': 'Too many attempts — wait a bit and try again.',
  'auth/network-request-failed': 'No network connection.',
};

const friendlyError = (err) => ERROR_MESSAGES[err?.code] || err?.message || 'Something went wrong.';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const signUp = async (email, password) => {
    if (!auth) throw new Error('Cloud sync is not set up yet — see SETUP.md.');
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(friendlyError(err));
    }
  };

  const signIn = async (email, password) => {
    if (!auth) throw new Error('Cloud sync is not set up yet — see SETUP.md.');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(friendlyError(err));
    }
  };

  const resetPassword = async (email) => {
    if (!auth) throw new Error('Cloud sync is not set up yet.');
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(friendlyError(err));
    }
  };

  const signOutUser = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  return { user, authLoading, signUp, signIn, resetPassword, signOutUser, configured: isFirebaseConfigured };
}
