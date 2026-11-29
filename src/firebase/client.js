import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

// All values come from Vite env vars (must be prefixed VITE_ to reach the
// browser). See .env.example in the project root and SETUP.md for the full
// step-by-step Firebase console walkthrough.
// These defaults are the same Firebase project the live CA Final OS site uses
// (Firebase web keys are public identifiers, not secrets), so the app, the
// website and the old Netlify site all share one login and one database.
// A .env file can still override any of them.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyArK7BzRQbkRw0kf-Id_IRodkYLX-tV-wE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'ca-final-tracker-a65e5.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'ca-final-tracker-a65e5',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'ca-final-tracker-a65e5.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '324737574774',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:324737574774:web:25b323b1d132de0ab77c57',
};

// Cloud sync is entirely optional. If no .env file has been created, every
// value above is undefined and the app runs exactly as it always did —
// fully local, no crashes, no network calls. Sign-in/sync UI detects this
// via `isFirebaseConfigured` and shows a setup notice instead of a form.
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  // Lets the app keep working offline (airplane mode, patchy wifi) by
  // caching Firestore data on-device and queuing writes until reconnected.
  // Safe to ignore failures here — sync just falls back to online-only.
  enableIndexedDbPersistence(db).catch((err) => {
    if (err.code === 'failed-precondition') {
      // Multiple tabs open; persistence only works in one tab at a time.
    } else if (err.code === 'unimplemented') {
      // Browser doesn't support the required IndexedDB features.
    }
  });
}

export const configuredProjectId = firebaseConfig.projectId || null;

export { app, auth, db };
