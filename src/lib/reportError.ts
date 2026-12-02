/*
  Sends a short error report from the browser to our server log
  (/api/client-error), so problems users hit show up in the hosting logs.
  Never sends personal data: only the message, an id and the page path.
*/
export function reportError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const digest = error instanceof Error && "digest" in error ? String((error as { digest?: unknown }).digest) : "";
  fetch("/api/client-error", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: message.slice(0, 500), digest, path: window.location.pathname }),
    keepalive: true, // still sends if the page is closing
  }).catch(() => {});
}
