import "server-only";
import { corsHeaders, parseOrigins } from "@/lib/cors";

// Other addresses whose pages may call our streaming and upload routes (set on the server; none by default)
const ALLOWED_ORIGINS = parseOrigins(process.env.CHAT_ALLOWED_ORIGINS);

/** The browser asks permission first ("preflight") before sending our sign-in header to another address. */
export function corsPreflight(request: Request): Response {
  const headers = corsHeaders(request.headers.get("origin"), ALLOWED_ORIGINS);
  return new Response(null, { status: Object.keys(headers).length > 0 ? 204 : 403, headers });
}

/** Wrap a route so an allowed page at another address can read its answer (errors included). */
export function withCors(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const response = await handler(request);
    for (const [name, value] of Object.entries(corsHeaders(request.headers.get("origin"), ALLOWED_ORIGINS))) response.headers.set(name, value);
    return response;
  };
}
