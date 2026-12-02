"use client";

import { useCallback } from "react";
import { useUserDoc } from "@/hooks/useUserDoc";
import { useChainedEdits } from "@/hooks/useChainedEdits";
import { todayKey } from "@/lib/dates";
import { DEFAULT_PET, careChanges, type CareKind, type Pet } from "@/lib/pet";

/** Your pet (settings/pet) and the ways to change it. */
export function usePet() {
  const { value: pet, loading, update } = useUserDoc<Pet>("pet", DEFAULT_PET);
  const chain = useChainedEdits(pet); // quick taps build on each other

  /** Care for it. Returns false if it wasn't possible (no treats). Called from event handlers only. */
  const care = useCallback(
    (kind: CareKind): boolean => {
      let changes: Partial<Pet> | null = null;
      chain((current) => {
        changes = careChanges(current, kind, todayKey());
        return changes ? { ...current, ...changes } : current;
      });
      if (changes) update(changes);
      return changes !== null;
    },
    [chain, update],
  );
  return { pet, loading, care, updatePet: update };
}
