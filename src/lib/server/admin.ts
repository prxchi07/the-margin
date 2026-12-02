import "server-only";
import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

/*
  Firebase Admin SDK — the server's own access to Firestore.

  IMPORTANT: admin access IGNORES security rules (rules only apply to
  browsers). So every function that uses adminDb() must itself make sure
  it only touches the right user's data — always users/{uid}/… with the uid
  we verified from a token. Never take a uid from the request body.

  Credentials:
    - Emulators: none needed (we point it at the local Firestore emulator).
    - Firebase App Hosting: automatic.
    - Your laptop against the real project: run `gcloud auth application-default login`
      once (or set GOOGLE_APPLICATION_CREDENTIALS to a service-account file — never commit it).
*/

const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

function adminApp() {
  if (USE_EMULATORS) {
    // The Admin SDK reads these to talk to the local emulators instead of Google
    process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";
  }
  // initializeApp may only run once per server process; reuse the existing app after that
  return getApps()[0] ?? initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID });
}

export function adminDb() {
  return getFirestore(adminApp());
}

/** Admin access to Firebase Auth (used only to delete an account the user asked to delete). */
export function adminAuth() {
  return getAuth(adminApp());
}

/** Today's date ("YYYY-MM-DD") in the app's time zone (APP_TIMEZONE, default India). */
export function serverToday(): string {
  // The "en-CA" locale happens to format dates as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: process.env.APP_TIMEZONE ?? "Asia/Kolkata" }).format(new Date());
}
