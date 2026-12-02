import { findBranch } from "@/config/branches";
import { fieldProfiles, type FieldId, type FieldProfile } from "@/config/fields";
import { fieldSkins, type BackdropId, type FieldSkin, type PaletteId, type SceneId, type TimerSkin, type WidgetId } from "@/config/fieldSkins";
import { backdropOptions, paletteOptions, sceneOptions, timerOptions, widgetOptions } from "@/config/lookOptions";
import { themeFor } from "@/config/themes";

/*
  One function decides how the app looks and what it's called for you.
  Three layers, each overriding the one before:
      field  →  branch  →  your own choices (Settings › Build your own look)
  Pages never ask "is this a medical student?"; they read the result.
*/

/** Your own choices. null or missing = "use my field's". */
export type CustomLook = {
  scene?: SceneId | null;
  palette?: PaletteId | null;
  backdrop?: BackdropId | null;
  timer?: TimerSkin | null;
  widgets?: WidgetId[] | null;
};

/** What resolving needs from the profile (kept loose: saved data can be old or odd). */
export type LookInput = { field: string; branch?: string; look?: CustomLook | null; theme: string };

export type Look = {
  field: FieldProfile; // names, tools, templates
  skin: FieldSkin; // visuals
  timer: TimerSkin; // the timer actually used (your choice → theme → field)
  startLabel: string;
  branchLabel: string | null;
};

/** The saved value if it's still a real option, otherwise the fallback. */
function known<T extends string>(saved: T | null | undefined, options: Record<T, string>, fallback: T): T {
  return saved && Object.hasOwn(options, saved) ? saved : fallback;
}

export function resolveLook(input: LookInput): Look {
  const fieldId: FieldId = Object.hasOwn(fieldProfiles, input.field) ? (input.field as FieldId) : "other";
  const branch = findBranch(fieldId, input.branch);

  // Layer 1 + 2. { ...a, ...b } copies a, then b's values replace a's.
  const field: FieldProfile = { ...fieldProfiles[fieldId], ...branch?.profile };
  const baseSkin = fieldSkins[fieldId];
  const skin: FieldSkin = { ...baseSkin, ...branch?.skin, words: { ...baseSkin.words, ...branch?.skin?.words } };

  // Layer 3: your own choices
  const mine = input.look ?? {};
  skin.scene = known(mine.scene, sceneOptions, skin.scene);
  skin.palette = known(mine.palette, paletteOptions, skin.palette);
  skin.backdrop = known(mine.backdrop, backdropOptions, skin.backdrop);
  skin.timer = known(mine.timer, timerOptions, skin.timer);
  if (Array.isArray(mine.widgets)) skin.widgets = mine.widgets.filter((id) => Object.hasOwn(widgetOptions, id));

  const theme = themeFor(input.theme);
  return {
    field,
    skin,
    // A timer you picked yourself beats the theme's; the theme's beats the field's
    timer: mine.timer ? skin.timer : (theme.timer ?? skin.timer),
    startLabel: theme.startLabel ?? skin.words.focus,
    branchLabel: branch?.label ?? null,
  };
}
