"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Dices, RotateCcw } from "lucide-react";
import { useLook } from "@/hooks/useLook";
import { useProfile } from "@/hooks/useStudyData";
import { backdropOptions, idsOf, paletteOptions, sceneOptions, timerOptions, widgetOptions } from "@/config/lookOptions";
import type { WidgetId } from "@/config/fieldSkins";
import type { CustomLook } from "@/lib/look";
import { SAMPLE_SCENE, sceneCaption } from "@/lib/sceneData";
import TimerVisual from "@/components/focus/TimerVisual";
import { cardClasses, chipClasses, secondaryButton } from "@/components/ui/styles";

// three.js is big, so it's only downloaded if you ask for the 3D preview
const FieldHero = dynamic(() => import("@/components/scene3d/FieldHero"), { ssr: false, loading: () => <p className="p-8 text-center text-sm text-text-muted">Loading 3D…</p> });

const pickOne = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/*
  Build your own look: mix any scene, colours, texture, timer and widgets.
  Every choice saves by itself straight away. "From my field" (null) hands
  that part back to your field or branch.
*/
export default function LookBuilder() {
  const { profile, updateProfile } = useProfile();
  const { skin, timer } = useLook();
  const [show3d, setShow3d] = useState(false);
  const mine = profile.look ?? {};
  const changed = Object.values(mine).some((value) => value !== null && value !== undefined);

  // Firestore merges maps, so this only touches the parts named in `changes`
  const change = (changes: CustomLook) => updateProfile({ look: changes });

  function surprise() {
    change({ scene: pickOne(idsOf(sceneOptions)), palette: pickOne(idsOf(paletteOptions)), backdrop: pickOne(idsOf(backdropOptions)), timer: pickOne(idsOf(timerOptions)) });
  }

  function toggleWidget(id: WidgetId) {
    change({ widgets: skin.widgets.includes(id) ? skin.widgets.filter((w) => w !== id) : [...skin.widgets, id] });
  }

  return (
    <section className={`${cardClasses} p-5`}>
      <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-ink pb-1">
        <h2 className="kicker mr-auto">Build your own look</h2>
        <button type="button" onClick={surprise} className={`${secondaryButton} flex items-center gap-1.5 py-1`}>
          <Dices size={15} aria-hidden="true" /> Surprise me
        </button>
        {changed && (
          <button
            type="button"
            onClick={() => change({ scene: null, palette: null, backdrop: null, timer: null, widgets: null })}
            className={`${secondaryButton} flex items-center gap-1.5 py-1`}
          >
            <RotateCcw size={15} aria-hidden="true" /> Back to my field&apos;s look
          </button>
        )}
      </div>
      <p className="mb-4 text-sm text-text-muted">Mix and match. Each change saves right away and works with every theme.</p>

      {/* ---------- preview ---------- */}
      <div className="relative mb-5 overflow-hidden rounded-card border border-border">
        <div className="backdrop-preview absolute inset-0" data-backdrop={skin.backdrop} aria-hidden="true" />
        <div className="relative grid grid-cols-1 items-center gap-4 p-4 sm:grid-cols-2">
          {show3d ? (
            <figure>
              <FieldHero key={skin.scene} skin={skin} data={SAMPLE_SCENE} />
              <figcaption className="text-center text-xs text-text-muted">sample data · {sceneCaption(skin.scene, SAMPLE_SCENE).join(" · ")}</figcaption>
            </figure>
          ) : (
            <button type="button" onClick={() => setShow3d(true)} className={`${secondaryButton} mx-auto`}>
              Show the 3D scene
            </button>
          )}
          <div className="text-center">
            <TimerVisual visual={timer} progress={0.6} isBreak={false} level={3}>
              <p className="font-display text-3xl">10:00</p>
            </TimerVisual>
          </div>
        </div>
      </div>

      <Choice title="3D scene" options={sceneOptions} value={mine.scene ?? null} onPick={(scene) => change({ scene })} />
      <Choice
        title="Colours"
        options={paletteOptions}
        value={mine.palette ?? null}
        onPick={(palette) => change({ palette })}
        // data-palette works on any element, so each swatch shows its own three colours
        preview={(id) => (
          <span data-palette={id} className="mr-1.5 inline-flex gap-0.5 align-middle" aria-hidden="true">
            {[1, 2, 3].map((n) => <span key={n} className="h-3 w-3 rounded-full" style={{ background: `var(--field-${n})` }} />)}
          </span>
        )}
      />
      <Choice
        title="Background texture"
        options={backdropOptions}
        value={mine.backdrop ?? null}
        onPick={(backdrop) => change({ backdrop })}
        preview={(id) => <span data-backdrop={id} className="backdrop-swatch mr-1.5 inline-block h-5 w-8 rounded-sm align-middle" aria-hidden="true" />}
      />
      <Choice title="Focus timer" options={timerOptions} value={mine.timer ?? null} onPick={(next) => change({ timer: next })} />

      <p className="kicker mb-1 mt-4">Front-page widgets</p>
      <div className="flex flex-wrap gap-1">
        {idsOf(widgetOptions).map((id) => (
          <button key={id} type="button" aria-pressed={skin.widgets.includes(id)} onClick={() => toggleWidget(id)} className={chipClasses(skin.widgets.includes(id))}>
            {skin.widgets.includes(id) && "✓ "}
            {widgetOptions[id]}
          </button>
        ))}
      </div>
    </section>
  );
}

type ChoiceProps<T extends string> = {
  title: string;
  options: Record<T, string>;
  value: T | null; // null = from my field
  onPick: (id: T | null) => void;
  preview?: (id: T) => React.ReactNode;
};

/** A row of options. <T> is a "generic" (like Java's): the same row works for scenes, palettes, timers… */
function Choice<T extends string>({ title, options, value, onPick, preview }: ChoiceProps<T>) {
  return (
    <div className="mt-4" role="group" aria-label={title}>
      <p className="kicker mb-1">{title}</p>
      <div className="flex flex-wrap gap-1">
        <button type="button" aria-pressed={value === null} onClick={() => onPick(null)} className={chipClasses(value === null)}>
          From my field
        </button>
        {idsOf(options).map((id) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)} className={chipClasses(value === id)}>
            {preview?.(id)}
            {options[id]}
          </button>
        ))}
      </div>
    </div>
  );
}
