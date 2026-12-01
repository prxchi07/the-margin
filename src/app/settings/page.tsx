import PageHeader from "@/components/PageHeader";
import SettingsView from "@/components/settings/SettingsView";

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Your profile, attendance rule, theme, AI and connected apps." />
      <SettingsView />
    </>
  );
}
