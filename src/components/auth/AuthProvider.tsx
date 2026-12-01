"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

/*
  Who is signed in, available to every component.

  "Context" is React's way to share a value with the whole tree without
  passing it through every component's props — like a global variable,
  but one that re-renders the components that read it when it changes.
*/

type AuthState = {
  user: User | null;
  loading: boolean; // true until Firebase has told us whether someone is signed in
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  signInAsTestUser: () => Promise<void>; // emulators only, see AuthGate
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    // Firebase calls this now and whenever the user signs in or out.
    // It also remembers the sign-in between visits by itself.
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe; // stop listening when the app closes
  }, []);

  async function signInWithGoogle() {
    // "async/await" waits for the Google pop-up to finish without freezing the page.
    // Similar to waiting for a result in Python's asyncio.
    await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
  }

  async function signOutUser() {
    await signOut(getFirebaseAuth());
  }

  // Only used against the local emulators (testing tools can't always use pop-ups).
  // An anonymous account is a throwaway user with an id but no name or password.
  async function signInAsTestUser() {
    await signInAnonymously(getFirebaseAuth());
  }

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signOutUser, signInAsTestUser }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Read the signed-in user from any client component. */
export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (value === null) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
