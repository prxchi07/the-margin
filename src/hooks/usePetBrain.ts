"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useNowMinutes } from "@/hooks/useNowMinutes";
import { onCelebrate } from "@/lib/celebrate";
import { actionSeconds, restingAction, type PetAction } from "@/lib/pet";
import type { TimerState } from "@/lib/timer";

/*
  Decides what the pet is doing right now: something you just asked for, or,
  when that's over, its resting behaviour (study with you, sleep, or idle).
*/
export function usePetBrain() {
  const [timed, setTimed] = useState<{ action: PetAction; id: number } | null>(null);
  const [lastTouch, setLastTouch] = useState<number | null>(null); // in minutes since midnight
  const [timer] = useLocalStorage<TimerState | null>("studyhub.timer", null);
  const nowMinutes = useNowMinutes();

  const act = useCallback((action: PetAction) => {
    const now = new Date();
    setLastTouch(now.getHours() * 60 + now.getMinutes());
    setTimed((current) => ({ action, id: (current?.id ?? 0) + 1 }));
  }, []);

  // A timed action ends by itself
  useEffect(() => {
    if (timed === null || !Number.isFinite(actionSeconds[timed.action])) return;
    const id = window.setTimeout(() => setTimed((current) => (current?.id === timed.id ? { action: "idle", id: timed.id } : current)), actionSeconds[timed.action] * 1000);
    return () => window.clearTimeout(id);
  }, [timed]);

  useEffect(() => onCelebrate(() => act("cheer")), [act]);

  const hour = nowMinutes === null ? 12 : Math.floor(nowMinutes / 60);
  const quiet = nowMinutes === null || lastTouch === null ? 0 : Math.max(0, nowMinutes - lastTouch);
  const focusing = timer?.status === "running" && timer.phase === "focus";
  const busy = timed !== null && timed.action !== "idle";
  const resting = restingAction({ focusing, hour, quietMinutes: lastTouch !== null && quiet < 2 ? 0 : quiet });
  // Just woken by you? It stays awake for two minutes, even at night
  const awake = lastTouch !== null && quiet < 2 && resting === "sleep";
  return { action: busy ? timed.action : awake ? ("idle" as const) : resting, actionId: timed?.id ?? 0, act, hour, focusing };
}
