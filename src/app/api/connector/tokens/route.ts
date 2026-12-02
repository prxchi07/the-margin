import { verifyUser } from "@/lib/server/verifyUser";
import { appCheckPasses } from "@/lib/server/appCheck";
import { createConnectorToken, listConnectorTokens, revokeConnectorToken } from "@/lib/server/connectorTokens";
import { fail, readJsonBody } from "@/lib/server/ai/guard";

/*
  /api/connector/tokens — manage your connector tokens (from Settings).
  All three need your normal sign-in (Firebase ID token).
    GET    → your tokens (labels and dates, never the tokens themselves)
    POST   { label } → a new token, shown once
    DELETE ?id=…     → revoke one
*/

async function withUser(request: Request, handler: (uid: string) => Promise<Response>): Promise<Response> {
  if (!(await appCheckPasses(request))) return fail(403, "This request didn't come from the app.");
  const uid = await verifyUser(request);
  if (uid === null) return fail(401, "Please sign in again.");
  try {
    return await handler(uid);
  } catch (error) {
    // Most likely: the server has no Admin credentials (see src/lib/server/admin.ts)
    console.error("Connector tokens failed:", error);
    return fail(500, "The server couldn't reach the database. Check its Firebase Admin credentials.");
  }
}

export function GET(request: Request) {
  return withUser(request, async (uid) => Response.json({ tokens: await listConnectorTokens(uid) }));
}

export function POST(request: Request) {
  return withUser(request, async (uid) => {
    const body = await readJsonBody(request);
    const result = await createConnectorToken(uid, typeof body?.label === "string" ? body.label : "");
    if ("error" in result) return fail(400, result.error);
    return Response.json(result);
  });
}

export function DELETE(request: Request) {
  return withUser(request, async (uid) => {
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const revoked = await revokeConnectorToken(uid, id);
    return revoked ? Response.json({ ok: true }) : fail(404, "Token not found.");
  });
}
