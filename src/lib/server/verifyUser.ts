import "server-only"; // build error if a browser component ever imports this file

/*
  Who is calling our API? The browser sends the signed-in user's Firebase
  "ID token" (a signed, short-lived proof of identity). We ask Google's
  Identity Toolkit to check it — no extra library needed. If the token is
  fake, expired or for another project, Google says no.

  With the emulators, the same request goes to the local Auth emulator.
*/

const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "";
const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";
const LOOKUP_URL = USE_EMULATORS
  ? "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:lookup"
  : "https://identitytoolkit.googleapis.com/v1/accounts:lookup";

/** Returns the user's id if the token is valid, otherwise null. */
export async function verifyUser(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  const idToken = header.slice("Bearer ".length);

  try {
    const response = await fetch(`${LOOKUP_URL}?key=${encodeURIComponent(API_KEY)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { users?: { localId?: string }[] };
    return data.users?.[0]?.localId ?? null;
  } catch {
    return null; // network problem: treat as not verified
  }
}
