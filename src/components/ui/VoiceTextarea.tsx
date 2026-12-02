"use client";

import { joinSpoken } from "@/lib/speech";
import MicButton from "./MicButton";

// Omit<…> = all of a normal textarea's props except the two we handle ourselves
type VoiceTextareaProps = Omit<React.ComponentProps<"textarea">, "value" | "onChange"> & {
  value: string;
  onText: (text: string) => void;
  wrapperClassName?: string;
  micOpens?: "down" | "up";
};

/** A normal text box with a mic in its corner. Spoken words are added at the end. */
export default function VoiceTextarea({ value, onText, className = "", wrapperClassName = "", micOpens, ...rest }: VoiceTextareaProps) {
  return (
    <span className={`relative block w-full ${wrapperClassName}`}>
      <textarea {...rest} value={value} onChange={(e) => onText(e.target.value)} className={`${className} pr-11`} />
      <span className="absolute right-1.5 top-1.5">
        <MicButton opens={micOpens} label={rest["aria-label"] ?? rest.placeholder ?? "text"} onWords={(words) => onText(joinSpoken(value, words))} />
      </span>
    </span>
  );
}
