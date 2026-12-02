/*
  CORS: by default a browser won't let a page on one address read answers from
  another. The chat needs exactly that: the page is at the short address, and
  the chat goes straight to the server's own address so it can stream.
  Only the addresses in our list are allowed; every other site gets nothing.
*/

/** "https://a.app, https://b.app" → a clean list. Anything that isn't a plain address is dropped ("*" too). */
export function parseOrigins(setting: string | undefined): string[] {
  return (setting ?? "")
    .split(",")
    .map((text) => text.trim())
    .filter((text) => {
      try {
        return new URL(text).origin === text; // exactly scheme + host, nothing more
      } catch {
        return false;
      }
    });
}

/** The headers that let this origin read the answer; {} if it isn't allowed. */
export function corsHeaders(origin: string | null, allowed: string[]): Record<string, string> {
  if (origin === null || !allowed.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Firebase-AppCheck",
    "Access-Control-Max-Age": "3600", // the browser may remember this permission for an hour
    Vary: "Origin", // the answer depends on who asks, so caches must not mix them up
  };
}
