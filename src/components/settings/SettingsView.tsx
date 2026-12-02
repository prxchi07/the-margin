"use client";

import { useProfile } from "@/hooks/useStudyData";
import SettingsForm from "./SettingsForm";
import AiSettings from "./AiSettings";
import ConnectorSettings from "./ConnectorSettings";
import LookBuilder from "./LookBuilder";
import ReminderSettings from "./ReminderSettings";
import ShareSettings from "./ShareSettings";
import DataSettings from "./DataSettings";

// Waits for the profile to load, THEN shows the form, so the form's fields
// start with your saved values (not the empty defaults).
export default function SettingsView() {
  const { profile, loading, updateProfile } = useProfile();
  if (loading) return <p className="text-sm text-text-muted">Loading settings…</p>;
  return (
    <div className="flex flex-col gap-4">
      <SettingsForm profile={profile} onUpdate={updateProfile} />
      <LookBuilder />
      <ReminderSettings />
      <AiSettings />
      <ConnectorSettings />
      <ShareSettings />
      <DataSettings />
    </div>
  );
}
