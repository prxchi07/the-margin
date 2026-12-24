"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiHeaders } from "@/lib/firebase";
import { cardClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

type TokenInfo = { id: string; label: string; createdAt: string; lastUsedAt: string | null };

/*
  "Connect an AI app": create a personal connector token for the MCP
  endpoint (/api/mcp), see your tokens, revoke them.
  The token is shown ONCE — the server only keeps a hash of it.
*/
export default function ConnectorSettings() {
  const { user } = useAuth();
  const [tokens, setTokens] = useState<TokenInfo[] | null>(null);
  const [label, setLabel] = useState("");
  const [newToken, setNewToken] = useState("");
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0); // bump to reload the list
  const [origin, setOrigin] = useState("");

  /** fetch() with your sign-in attached; returns the JSON answer or throws a readable error. */
  const request = useCallback(
    async (method: string, query = "", body?: object) => {
      if (!user) throw new Error("Not signed in.");
      const response = await fetch(`/api/connector/tokens${query}`, {
        method,
        headers: await apiHeaders(user),
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; tokens?: TokenInfo[]; token?: string };
      if (!response.ok) throw new Error(data.error ?? "Something went wrong.");
      return data;
    },
    [user],
  );

  useEffect(() => {
    let cancelled = false;
    request("GET")
      .then((data) => {
        if (!cancelled) setTokens(data.tokens ?? []);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [request, version]);

  // The site's address (e.g. http://localhost:3000) is only known in the browser
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a browser-only value once after the first render
    setOrigin(window.location.origin);
  }, []);

  async function create() {
    setError("");
    try {
      const data = await request("POST", "", { label: label || "Claude" });
      setNewToken(data.token ?? "");
      setLabel("");
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  async function revoke(token: TokenInfo) {
    if (!window.confirm(`Revoke "${token.label}"? Apps using it will stop working.`)) return;
    try {
      await request("DELETE", `?id=${encodeURIComponent(token.id)}`);
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  const endpoint = `${origin}/api/mcp`;

  return (
    <section className={`${cardClasses} p-5 text-sm`}>
      <h2 className="kicker mb-3 border-b border-ink pb-1">Connect an AI app (MCP)</h2>
      <p className="mb-3 text-text-muted">
        Lets Claude (or another app that supports MCP connectors) read your subjects, timetable, attendance, grades, tasks, notes and flashcards. When you ask, it can add
        tasks, flashcards and pages, mark a task done or tick a topic. It can&apos;t delete anything, and it never sees your mood log.
      </p>

      {newToken && (
        <div data-no-reload className="mb-3 rounded-control border border-warning bg-warning-soft p-3">
          <p className="font-medium">Copy your token now. It won&apos;t be shown again.</p>
          <code className="mt-1 block break-all rounded-control bg-surface p-2 text-xs">{newToken}</code>
          <p className="mt-3 text-xs font-medium">Claude app (claude.ai)</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-xs">
            <li>
              Open{" "}
              <a href="https://claude.ai/customize/connectors" target="_blank" rel="noreferrer" className="underline">
                claude.ai/customize/connectors
              </a>{" "}
              on a computer.
            </li>
            <li>Choose Add, then Add custom connector.</li>
            <li>
              Name: The Margin. URL: <code className="break-all">{endpoint}</code>
            </li>
            <li>For sign-in, choose API key, paste the token, and send it as Authorization: Bearer.</li>
            <li>
              No API key option? Choose No sign-in, open Request headers, pick authorization, and type <code>Bearer</code>, a space, then the token.
            </li>
            <li>Choose Add, then ask Claude: &quot;What&apos;s due today in The Margin?&quot;</li>
          </ol>
          <p className="mt-3 text-xs font-medium">Claude Code: run in a terminal</p>
          <code className="mt-1 block break-all rounded-control bg-surface p-2 text-xs">
            claude mcp add --transport http studyhub {endpoint} --header &quot;Authorization: Bearer {newToken}&quot;
          </code>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => navigator.clipboard.writeText(newToken)} className={`${secondaryButton} py-1`}>
              Copy token
            </button>
            <button type="button" onClick={() => navigator.clipboard.writeText(endpoint)} className={`${secondaryButton} py-1`}>
              Copy URL
            </button>
            <button type="button" onClick={() => setNewToken("")} className={`${secondaryButton} py-1`}>
              Done
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Name, e.g. Claude on my laptop" aria-label="Token name" maxLength={40} className={inputClasses} />
        <button type="button" onClick={create} className={`${primaryButton} shrink-0`}>
          Create token
        </button>
      </div>

      {tokens === null ? (
        <p className="mt-3 text-text-muted">{error ? "" : "Loading tokens…"}</p>
      ) : tokens.length === 0 ? (
        <p className="mt-3 text-text-muted">No tokens yet.</p>
      ) : (
        <ul className="mt-3">
          {tokens.map((token) => (
            <li key={token.id} className="flex items-center gap-3 border-b border-border py-2 last:border-b-0">
              <span className="min-w-0 flex-1 truncate">
                {token.label}
                <span className="text-xs text-text-muted">
                  {" "}· created {token.createdAt.slice(0, 10)} · {token.lastUsedAt ? `last used ${token.lastUsedAt.slice(0, 10)}` : "never used"}
                </span>
              </span>
              <button type="button" onClick={() => revoke(token)} className="text-xs text-text-muted hover:text-danger">
                Revoke
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-2 text-danger">{error}</p>}
      <p className="mt-3 text-xs text-text-muted">Endpoint: {endpoint || "/api/mcp"}. Treat a token like a password: anyone with it can read your study data. If one leaks, revoke it here.</p>
    </section>
  );
}
