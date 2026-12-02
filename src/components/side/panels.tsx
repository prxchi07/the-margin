"use client";

import Link from "next/link";
import { petAccessories, speciesFor, type AccessoryId } from "@/config/pets";
import { useMoods } from "@/hooks/useStudyData";
import { usePet } from "@/hooks/usePet";
import { useToday } from "@/hooks/useToday";
import { petStage } from "@/lib/pet";
import MoodPicker from "@/components/mood/MoodPicker";
import MoodDetails from "@/components/mood/MoodDetails";
import NameField from "@/components/pet/NameField";
import { chipClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

export function MoodPanel() {
  const { moods, loading } = useMoods();
  const today = useToday();
  if (today === null || loading) return null;
  const entry = moods.find((mood) => mood.date === today) ?? null;
  return (
    <div>
      <p className="mb-2 font-display text-2xl">How are you today?</p>
      <MoodPicker date={today} entry={entry} size={40} />
      {entry && <MoodDetails key={entry.id} entry={entry} />}
      <Link href="/mood" className="mt-5 inline-block text-sm text-accent">See the month →</Link>
    </div>
  );
}

export function PetPanel() {
  const { pet, loading, updatePet } = usePet();
  if (loading) return null;
  if (!pet.adopted) {
    return (
      <div>
        <p className="mb-3 text-sm">Adopt a small 3D companion who keeps you company on every page.</p>
        <Link href="/pet" className={`${primaryButton} inline-block`}>Choose a pet</Link>
      </div>
    );
  }
  const name = pet.name || speciesFor(pet.species).label;
  return (
    <div className="flex flex-col gap-4 text-sm">
      <p className="font-display text-2xl">{name} <span className="text-base text-text-muted">· {petStage(pet.bond).name.toLowerCase()} · bond {pet.bond} · {pet.treats} treats</span></p>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={pet.corner} onChange={(e) => updatePet({ corner: e.target.checked })} className="h-4 w-4 accent-accent" /> Show {name} on every page
      </label>
      <div>
        <p className="kicker mb-1">Wearing</p>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Wearing">
          {(Object.keys(petAccessories) as AccessoryId[]).map((id) => (
            <button key={id} type="button" aria-pressed={pet.accessory === id} onClick={() => updatePet({ accessory: id })} className={chipClasses(pet.accessory === id)}>{petAccessories[id]}</button>
          ))}
        </div>
      </div>
      <div><p className="kicker">Name</p><NameField key={pet.name} name={pet.name} onSave={(next) => updatePet({ name: next })} /></div>
      <Link href="/pet" className={`${secondaryButton} self-start`}>Visit its room (treats, tricks, ball)</Link>
    </div>
  );
}
