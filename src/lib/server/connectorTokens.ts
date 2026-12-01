import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { adminDb } from "./admin";

/*
  Connector tokens: personal keys that let an AI app (Claude, ChatGPT…)
  use The Margin as you, through the MCP endpoint.

  We store only a SHA-256 HASH of each token (a one-way fingerprint), never
  the token itself — the same idea as storing password hashes. If the
  database leaked, the hashes couldn't be used to log in.
  Collection: connectorTokens/{hash} — top level, NOT under users/, and the
  security rules give browsers no access at all. Only this server code uses it.
*/

const COLLECTION = "connectorTokens";
const MAX_TOKENS_PER_USER = 5;

export type TokenInfo = { id: string; label: string; createdAt: string; lastUsedAt: string | null };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Make a new token for this user. The plain token is returned ONCE and never stored. */
export async function createConnectorToken(uid: string, label: string): Promise<{ token: string; info: TokenInfo } | { error: string }> {
  const db = adminDb();
  const existing = await db.collection(COLLECTION).where("uid", "==", uid).get();
  if (existing.size >= MAX_TOKENS_PER_USER) return { error: `You can have at most ${MAX_TOKENS_PER_USER} tokens. Revoke one first.` };

  // 32 random bytes = 256 bits: impossible to guess. base64url = letters, digits, - and _
  const token = `shub_${randomBytes(32).toString("base64url")}`;
  const id = hashToken(token);
  const info: TokenInfo = { id, label: label.trim().slice(0, 40) || "AI app", createdAt: new Date().toISOString(), lastUsedAt: null };
  await db.collection(COLLECTION).doc(id).set({ uid, label: info.label, createdAt: info.createdAt, lastUsedAt: null });
  return { token, info };
}

export async function listConnectorTokens(uid: string): Promise<TokenInfo[]> {
  const snapshot = await adminDb().collection(COLLECTION).where("uid", "==", uid).get();
  return snapshot.docs
    .map((doc) => ({ id: doc.id, label: doc.get("label"), createdAt: doc.get("createdAt"), lastUsedAt: doc.get("lastUsedAt") ?? null }))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/** Delete a token — only if it belongs to this user. */
export async function revokeConnectorToken(uid: string, id: string): Promise<boolean> {
  const ref = adminDb().collection(COLLECTION).doc(id);
  const doc = await ref.get();
  if (!doc.exists || doc.get("uid") !== uid) return false;
  await ref.delete();
  return true;
}

/** The uid a token belongs to, or null. Also records when it was last used. */
export async function userForConnectorToken(token: string): Promise<string | null> {
  if (!token.startsWith("shub_") || token.length > 100) return null;
  const ref = adminDb().collection(COLLECTION).doc(hashToken(token));
  const doc = await ref.get();
  if (!doc.exists) return null;
  // Don't make the request wait for this write
  ref.update({ lastUsedAt: new Date().toISOString() }).catch(() => {});
  return doc.get("uid") as string;
}
