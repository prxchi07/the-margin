/*
  POST /api/client-error — the browser reports a crash here; we write it to
  the server log (visible in the hosting provider's logs). A free stand-in
  for an error-tracking service like Sentry. Sizes are capped so the route
  can't be used to flood the log with huge entries.
*/
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { message?: unknown; digest?: unknown; path?: unknown };
    const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
    console.error("[client error]", JSON.stringify({ message: text(body.message, 500), digest: text(body.digest, 100), path: text(body.path, 200) }));
  } catch {
    // ignore malformed reports
  }
  return new Response(null, { status: 204 }); // 204 = OK, nothing to send back
}
