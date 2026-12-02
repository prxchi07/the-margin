import "server-only";
import { getApps, initializeApp } from "firebase-admin/app";
import { getAppCheck } from "firebase-admin/app-check";

/*
  Server side of App Check: is this request really from our website?
  Only enforced when APP_CHECK_ENFORCE=true (after the owner registers a
  reCAPTCHA key and sets NEXT_PUBLIC_RECAPTCHA_SITE_KEY). Until then every
  request passes, so local development and the emulators keep working.
*/
const ENFORCE = process.env.APP_CHECK_ENFORCE === "true";

export async function appCheckPasses(request: Request): Promise<boolean> {
  if (!ENFORCE) return true;
  const token = request.headers.get("x-firebase-appcheck");
  if (!token) return false;
  try {
    const app = getApps()[0] ?? initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID });
    await getAppCheck(app).verifyToken(token);
    return true;
  } catch {
    return false;
  }
}
