import "server-only";
import { verifyUser } from "@/lib/server/verifyUser";
import { availableProviders } from "./providers";

/*
  The first checks every AI route makes, in one place:
    1. Is any AI provider set up?   2. Who is calling (valid Firebase ID token)?
  Returns the user's id, or a ready-made error Response to send back.
*/

/** A JSON error response with an HTTP status code. */
export function fail(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

export async function authorizeAi(request: Request): Promise<string | Response> {
  if (availableProviders().length === 0) return fail(503, "AI isn't set up yet."); // 503 = service unavailable
  const uid = await verifyUser(request);
  if (uid === null) return fail(401, "Please sign in again."); // 401 = not authenticated
  return uid;
}

/** Read a JSON body safely: anything that isn't a JSON object becomes null. */
export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body !== null && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
