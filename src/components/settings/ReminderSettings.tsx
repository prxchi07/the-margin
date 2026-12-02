"use client";

import { useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { REMINDERS_KEY } from "@/components/reminders/ClassReminders";
import { cardClasses, secondaryButton } from "@/components/ui/styles";

// Turn class reminders on or off for THIS device (asks the browser for permission).
export default function ReminderSettings() {
  const [enabled, setEnabled] = useLocalStorage<boolean>(REMINDERS_KEY, false);
  const [message, setMessage] = useState("");

  async function turnOn() {
    if (typeof Notification === "undefined" || !("serviceWorker" in navigator)) {
      setMessage("This browser can't show notifications. On iPhone, add The Margin to your home screen first (Share → Add to Home Screen).");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setEnabled(true);
      setMessage("");
    } else {
      setMessage("Notifications are blocked for this site. Allow them in your browser's site settings, then try again.");
    }
  }

  return (
    <section className={`${cardClasses} p-5 text-sm`}>
      <h2 className="kicker mb-3 border-b border-ink pb-1">Class reminders</h2>
      <p className="text-text-muted">
        After each class in your timetable ends, get a notification asking whether you attended. Works while The Margin is open or installed on this device.
      </p>
      <button type="button" onClick={enabled ? () => setEnabled(false) : turnOn} className={`${secondaryButton} mt-3`}>
        {enabled ? "Turn off on this device" : "Turn on for this device"}
      </button>
      {enabled && <p className="mt-2 font-hand text-lg text-success">on for this device ✓</p>}
      {message && <p className="mt-2 text-danger">{message}</p>}
    </section>
  );
}
