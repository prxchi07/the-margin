import type { User } from "firebase/auth";

/*
  Calls one of our AI routes from the browser. Sends the ID token so the
  server knows who you are, and turns error responses into readable errors.
  <T> = the shape of the answer you expect (a generic, like in Java).
*/
export async function callAi<T>(user: User, path: string, body: unknown): Promise<T> {
  const token = await user.getIdToken();
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  // A broken server might not send JSON; fall back to an empty object
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}
