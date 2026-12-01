"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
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
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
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

function getFirebaseApp(): FirebaseApp {
  if (app === null) {
    // getApps() guards against creating a second copy after a hot reload in development
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  return app;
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
