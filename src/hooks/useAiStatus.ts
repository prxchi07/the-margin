"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiHeaders } from "@/lib/firebase";

export type AiStatus = { providers: { id: string; label: string }[]; remaining: number };

/*
  Which AI providers the server has keys for, and how many AI requests you
  have left today. `refresh()` re-checks (e.g. after using one) by bumping a
  version number, which re-runs the effect.
*/
export function useAiStatus() {
  const { user } = useAuth();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!user) return;
    let cancelled = false; // if the effect is cleaned up before the answer arrives, ignore the answer
    apiHeaders(user, false)
      .then((headers) => fetch("/api/ai/status", { headers }))
      .then((response) => (response.ok ? (response.json() as Promise<AiStatus>) : null))
      .then((data) => {
        if (!cancelled && data) setStatus(data);
      })
      .catch(() => {
        // Offline or server down: leave the status unknown
      });
    return () => {
      cancelled = true;
    };
  }, [user, version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  return { status, refresh };
}
