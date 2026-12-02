"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getToken, initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from "firebase/app-check";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

/*
  Emulators: fake Auth + Firestore running on this Mac
  (npx firebase emulators:start --only auth,firestore --project demo-studyhub).
  Used for testing without touching the real project. Switched on only when
  NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true.
*/
export const usingEmulators = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

/*
  Firebase setup. The values come from .env.local (never committed).

  Is it safe that these end up in the browser? Yes — the Firebase web config
  only says WHICH project to talk to; it's not a password. What protects the
  data is firestore.rules (each user can only touch users/{their own id}).

  NEXT_PUBLIC_ in the name is what allows Next.js to include a variable in
  browser code. Anything without it stays on the server only.
*/
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  // The emulators need some bucket name; the real one comes from .env.local
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || `${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.appspot.com`,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** True when .env.local has been filled in. */
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

/*
  "Lazy" setup: nothing is created until the first time it's needed, and only
  in the browser. Next.js also runs client components on the server once
  (to pre-build the HTML), where browser storage doesn't exist — creating
  Firestore at the top of this file would crash there.
*/
let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let appCheck: AppCheck | null = null;
let storage: FirebaseStorage | null = null;

/*
  App Check (optional, off until NEXT_PUBLIC_RECAPTCHA_SITE_KEY is set):
  proves requests come from THIS website and not a script copying our public
  config. Google's reCAPTCHA v3 runs invisibly and gives the page a token.
  Firestore checks it (once enforced in the Firebase console), and our own
  API routes check it when APP_CHECK_ENFORCE=true on the server.
*/
const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "";
export const appCheckEnabled = RECAPTCHA_SITE_KEY !== "" && !usingEmulators;

function getFirebaseApp(): FirebaseApp {
  if (app === null) {
    // getApps() guards against creating a second copy after a hot reload in development
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    if (appCheckEnabled) {
      appCheck = initializeAppCheck(app, { provider: new ReCaptchaV3Provider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true });
    }
  }
  return app;
}

/** Firebase Storage: where note attachments (PDFs, Word files, photos) are kept. */
export function getFileStorage(): FirebaseStorage {
  if (storage === null) {
    storage = getStorage(getFirebaseApp());
    if (usingEmulators) connectStorageEmulator(storage, "127.0.0.1", 9199);
  }
  return storage;
}

/** Headers for calls to our own API routes: who you are (ID token) + App Check token if enabled. */
export async function apiHeaders(user: { getIdToken: () => Promise<string> }, json = true): Promise<Record<string, string>> {
  const headers: Record<string, string> = { Authorization: `Bearer ${await user.getIdToken()}` };
  if (json) headers["Content-Type"] = "application/json";
  getFirebaseApp(); // makes sure App Check is set up
  if (appCheck) {
    try {
      headers["X-Firebase-AppCheck"] = (await getToken(appCheck)).token;
    } catch (error) {
      console.error("App Check token failed:", error);
    }
  }
  return headers;
}

export function getFirebaseAuth(): Auth {
  if (auth === null) {
    auth = getAuth(getFirebaseApp());
    if (usingEmulators) connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return auth;
}

export function getDb(): Firestore {
  if (db === null) {
    db = initializeFirestore(getFirebaseApp(), {
      // Keep a copy of your data in the browser (IndexedDB): pages load instantly,
      // and the app keeps working offline, syncing when you're back online.
      // The tab manager lets several open tabs share that copy.
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
    if (usingEmulators) connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  return db;
}
