"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { useProfile } from "@/hooks/useStudyData";
import { DEFAULT_PROFILE, knownUniversities } from "@/lib/profile";
import Onboarding from "./Onboarding";
import DemoSeeder from "@/components/demo/DemoSeeder";

/*
  After sign-in: new users see the setup flow first; everyone else sees the
  page. Like AuthGate, the page is still rendered (hidden) underneath so
  Next.js's development checks can see every page.
*/
export default function OnboardingGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { profile, loading, saveProfile } = useProfile();

  const needsOnboarding = !loading && !profile.onboardingDone;
  // Guest ("Try the demo") accounts skip setup: they get the sample semester instead
  const isDemo = Boolean(user?.isAnonymous);

  return (
    <>
      {loading && <p className="mt-16 text-center text-sm text-text-muted">Loading your profile…</p>}
      {needsOnboarding && isDemo && <DemoSeeder />}
      {needsOnboarding && !isDemo && (
        <Onboarding
          // Start from the defaults, with the name taken from the Google account
          // and Amity pre-selected (most users), which also fills in its attendance rule
          initial={{
            ...DEFAULT_PROFILE,
            ...profile,
            name: profile.name || user?.displayName || "",
            university: profile.university || knownUniversities[0].name,
            attendanceRule: profile.university ? profile.attendanceRule : knownUniversities[0].attendanceRule,
          }}
          onFinish={saveProfile}
        />
      )}
      <div hidden={loading || needsOnboarding}>{children}</div>
    </>
  );
}
