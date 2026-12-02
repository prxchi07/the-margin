"use client";

import { useState } from "react";
import { inputClasses, secondaryButton } from "@/components/ui/styles";

/** Rename the pet (used in its room and in the side panel). */
export default function NameField({ name, onSave }: { name: string; onSave: (name: string) => void }) {
  const [text, setText] = useState(name);
  return (
    <div className="mt-3 flex gap-2">
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={20} aria-label="Pet's name" className={inputClasses} />
      <button type="button" disabled={text.trim() === name} onClick={() => onSave(text.trim())} className={secondaryButton}>Rename</button>
    </div>
  );
}
