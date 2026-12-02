"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { useHydrated } from "@/hooks/useHydrated";
import { apiHeaders, getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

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
    // If we came back from a redirect sign-in (see below), finish it. Errors are logged, not thrown.
    getRedirectResult(getFirebaseAuth()).catch((error) => console.error("Redirect sign-in failed:", error));
    return unsubscribe; // stop listening when the app closes
  }, []);

  async function signInWithGoogle() {
    // "async/await" waits for the Google pop-up to finish without freezing the page.
    // Similar to waiting for a result in Python's asyncio.
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(getFirebaseAuth(), provider);
    } catch (error) {
      // Phones and strict browsers often block pop-ups. Then go to Google's page
      // in this same tab instead; Firebase brings the user back here afterwards.
      const code = (error as { code?: string }).code ?? "";
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(getFirebaseAuth(), provider);
        return;
      }
      throw error;
    }
  }

  async function signOutUser() {
    // A demo can't be signed back into, so delete it (and its sample data) on the way out
    const current = getFirebaseAuth().currentUser;
    if (current?.isAnonymous) {
      try {
        await fetch("/api/account", { method: "DELETE", headers: await apiHeaders(current, false), signal: AbortSignal.timeout(8_000) });
      } catch {
        // offline or slow: the server's own clean-up will get it later
      }
    }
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
  const hydrated = useHydrated();
  if (value === null) throw new Error("useAuth must be used inside <AuthProvider>");
  // The server always draws "still checking". Firebase can restore your sign-in before a
  // <Suspense> part (the sidebar) has hydrated; drawing "signed in" there too early wouldn't
  // match the server's HTML (React error #418). So every component starts from the same answer.
  return hydrated ? value : { ...value, user: null, loading: true };
}
