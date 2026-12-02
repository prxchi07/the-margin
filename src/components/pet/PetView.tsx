"use client";

import { useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { Cookie, Hand, Moon, Volleyball } from "lucide-react";
import { petAccessories, petSpecies, petTricks, speciesFor, type AccessoryId } from "@/config/pets";
import { useFocusSessions, useSubjects, useTasks } from "@/hooks/useStudyData";
import { useFlashcards } from "@/hooks/useFlashcards";
import { usePet } from "@/hooks/usePet";
import { usePetBrain } from "@/hooks/usePetBrain";
import { hasWebGL, useReducedMotion } from "@/hooks/useMotion";
import { useToday } from "@/hooks/useToday";
import { isDue } from "@/lib/flashcards";
import { knownTricks, petLines, petStage, type Pet, type PetAction } from "@/lib/pet";
import { buildSceneData } from "@/lib/sceneData";
import { cardClasses, chipClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";
import NameField from "./NameField";
import type { PetPart } from "./PetModel";

const PetCanvas = dynamic(() => import("./PetCanvas"), { ssr: false, loading: () => <p className="p-10 text-center font-hand text-2xl text-text-muted">waking up…</p> });
const noop = () => () => {};

// What the pet is doing, in words (also for people who can't see the 3D)
const doing: Record<PetAction, string> = {
  idle: "is watching you", happy: "loves that", boop: "got booped", giggle: "is ticklish", eat: "is enjoying a treat", play: "is playing ball", sleep: "is asleep",
  study: "is studying with you", cheer: "is cheering for you", wave: "says hi", spin: "is spinning", dance: "is dancing", flip: "did a backflip!",
};
const touchReaction: Record<PetPart, PetAction> = { head: "happy", nose: "boop", tummy: "giggle", tail: "spin" };

export default function PetView() {
  const { pet, loading } = usePet();
  if (loading) return <p className="font-hand text-2xl text-text-muted">Looking for little footprints…</p>;
  return pet.adopted ? <PetRoom /> : <Adopt />;
}

// ---------------------------------------------------------------- adopting

function Adopt() {
  const { pet, updatePet } = usePet();
  const { action, actionId, act, hour } = usePetBrain();
  const [draft, setDraft] = useState<Pet>(pet);
  const today = useToday();
  const species = speciesFor(draft.species);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[3fr_2fr]">
      <Stage pet={draft} action={action} actionId={actionId} hour={hour} onTouch={(part) => act(touchReaction[part])} />
      <section className={`${cardClasses} p-5`}>
        <h2 className="kicker mb-3 border-b border-ink pb-1">Choose your companion</h2>
        <SpeciesPicker species={draft.species} coat={draft.coat} onPick={(changes) => { setDraft({ ...draft, ...changes }); act("wave"); }} />
        <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={20} placeholder={`Name your ${species.label.toLowerCase()}`} aria-label="Pet's name" className={`${inputClasses} mt-4`} />
        <button
          type="button"
          onClick={() => updatePet({ adopted: true, species: draft.species, coat: draft.coat, name: draft.name.trim(), adoptedOn: today ?? "" })}
          className={`${primaryButton} mt-3 w-full`}
        >
          Adopt {draft.name.trim() || `this ${species.label.toLowerCase()}`}
        </button>
        <p className="mt-3 text-xs text-text-muted">It never gets hungry or upset. Finish things to earn treats, or just visit.</p>
      </section>
    </div>
  );
}

function SpeciesPicker({ species, coat, onPick }: { species: string; coat: string; onPick: (changes: { species?: string; coat?: string }) => void }) {
  const current = speciesFor(species);
  return (
    <>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Animal">
        {petSpecies.map((option) => (
          <button key={option.id} type="button" aria-pressed={option.id === current.id} onClick={() => onPick({ species: option.id, coat: "" })} className={chipClasses(option.id === current.id)}>{option.label}</button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Coat">
        {current.coats.map((option, i) => {
          const selected = coat === option.id || (coat === "" && i === 0);
          return (
            <button key={option.id} type="button" aria-pressed={selected} onClick={() => onPick({ coat: option.id })} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm ${selected ? "border-accent" : "border-border"}`}>
              <span aria-hidden="true" className="h-4 w-4 rounded-full border border-border" style={{ background: `linear-gradient(135deg, ${option.main} 50%, ${option.light} 50%)` }} /> {option.label}
            </button>
          );
        })}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- its room

function PetRoom() {
  const { pet, care, updatePet } = usePet();
  const { action, actionId, act, hour, focusing } = usePetBrain();
  const { tasks } = useTasks();
  const { subjects } = useSubjects();
  const { sessions } = useFocusSessions();
  const { cards } = useFlashcards();
  const today = useToday();
  const [line, setLine] = useState(0);
  const [message, setMessage] = useState("");
  const stage = petStage(pet.bond);
  const name = pet.name || speciesFor(pet.species).label;
  const tricks = knownTricks(pet.bond);

  const news = today === null ? null : buildSceneData({ today, subjects, attendance: [], tasks, sessions, cardsDue: cards.filter((card) => isDue(card, today)).length });
  const lines = news === null ? [] : petLines(pet.name, { ...news, hour });

  function react(next: PetAction, kind?: "pet" | "feed" | "play") {
    setMessage("");
    if (kind && !care(kind)) return setMessage("No treats left. Finish a task, a focus session or a review to earn one.");
    act(next);
    setLine(line + 1);
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[3fr_2fr]">
      <div>
        <Stage pet={pet} action={action} actionId={actionId} hour={hour} onTouch={(part) => react(touchReaction[part], "pet")} speech={lines.length > 0 ? lines[line % lines.length] : ""} />
        <p className="mt-1 text-center text-sm text-text-muted" role="status">{name} {doing[action]}{focusing && action !== "study" ? " (and waiting to study)" : ""}.</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => react("happy", "pet")} className={`${secondaryButton} flex items-center gap-1.5`}><Hand size={16} aria-hidden="true" /> Pet</button>
          <button type="button" onClick={() => react("eat", "feed")} className={`${secondaryButton} flex items-center gap-1.5`}><Cookie size={16} aria-hidden="true" /> Treat ({pet.treats})</button>
          <button type="button" onClick={() => react("play", "play")} className={`${secondaryButton} flex items-center gap-1.5`}><Volleyball size={16} aria-hidden="true" /> Play ball</button>
          <button type="button" onClick={() => react(action === "sleep" ? "wave" : "sleep")} className={`${secondaryButton} flex items-center gap-1.5`}><Moon size={16} aria-hidden="true" /> {action === "sleep" ? "Wake" : "Nap"}</button>
        </div>
        {message && <p className="mt-2 text-center text-sm text-text-muted">{message}</p>}
        <p className="mt-2 text-center text-xs text-text-muted">Try touching its head, nose, tummy and tail.</p>
      </div>

      <div className="flex flex-col gap-4">
        <section className={`${cardClasses} p-5`}>
          <h2 className="kicker mb-2 border-b border-ink pb-1">{name} · {stage.name}</h2>
          <p className="text-sm">Bond <span className="font-display text-2xl">{pet.bond}</span>{stage.next !== null && <span className="text-text-muted"> · grows up a little at {stage.next}</span>}</p>
          <p className="kicker mb-1 mt-4">Tricks</p>
          <div className="flex flex-wrap gap-2">
            {petTricks.map((trick) => {
              const known = tricks.some((t) => t.id === trick.id);
              return (
                <button key={trick.id} type="button" disabled={!known} onClick={() => react(trick.id)} className={`${secondaryButton} py-1`}>
                  {trick.label}{!known && ` · bond ${trick.bond}`}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-text-muted">Finished tasks, focus sessions, reviews and practice earn treats. Bond never goes down.</p>
        </section>

        <section className={`${cardClasses} p-5`}>
          <h2 className="kicker mb-2 border-b border-ink pb-1">Dress up and settings</h2>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Wearing">
            {(Object.keys(petAccessories) as AccessoryId[]).map((id) => (
              <button key={id} type="button" aria-pressed={pet.accessory === id} onClick={() => { updatePet({ accessory: id }); act("happy"); }} className={chipClasses(pet.accessory === id)}>{petAccessories[id]}</button>
            ))}
          </div>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-text-muted">Name, animal and coat</summary>
            <NameField key={pet.name} name={pet.name} onSave={(next) => updatePet({ name: next })} />
            <div className="mt-3"><SpeciesPicker species={pet.species} coat={pet.coat} onPick={(changes) => { updatePet(changes); act("wave"); }} /></div>
          </details>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={pet.corner} onChange={(e) => updatePet({ corner: e.target.checked })} className="h-4 w-4 accent-accent" />
            Keep me company on every other page
          </label>
        </section>
      </div>
    </div>
  );
}

function Stage({ pet, action, actionId, hour, onTouch, speech = "" }: { pet: Pet; action: PetAction; actionId: number; hour: number; onTouch: (part: PetPart) => void; speech?: string }) {
  const reduced = useReducedMotion();
  const webgl = useSyncExternalStore(noop, hasWebGL, () => false);
  return (
    <div className="relative h-[26rem] overflow-hidden rounded-card border border-border bg-surface">
      {speech && <p className="absolute left-1/2 top-3 z-10 max-w-[90%] -translate-x-1/2 rounded-card border border-border bg-surface px-4 py-1 text-center font-hand text-2xl leading-tight shadow">{speech}</p>}
      {action === "sleep" && <span className="pet-zzz pet-zzz-big" aria-hidden="true">z</span>}
      {webgl ? (
        <div className="h-full cursor-pointer"><PetCanvas pet={pet} action={action} actionId={actionId} animate={!reduced} den={{ hour }} onTouch={onTouch} /></div>
      ) : (
        <p className="p-10 text-center text-sm text-text-muted">This device can&apos;t show 3D, but your pet is here and everything below still works.</p>
      )}
    </div>
  );
}
