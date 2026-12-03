import type { Metadata } from "next";
import { Suspense } from "react";
import { Caveat, Geist_Mono, Instrument_Serif, Space_Grotesk } from "next/font/google";
import Sidebar from "@/components/Sidebar";
import { AuthProvider } from "@/components/auth/AuthProvider";
import AuthGate from "@/components/auth/AuthGate";
import ImportLocalData from "@/components/auth/ImportLocalData";
import OnboardingGate from "@/components/onboarding/OnboardingGate";
import ThemeApplier from "@/components/settings/ThemeApplier";
import ClassReminders from "@/components/reminders/ClassReminders";
import DemoPresence from "@/components/demo/DemoPresence";
import DemoBanner from "@/components/demo/DemoBanner";
import CommandPalette from "@/components/command/CommandPalette";
import ImportStatus from "@/components/imports/ImportStatus";
import CelebrationLayer from "@/components/motion/CelebrationLayer";
import SectionTabs from "@/components/SectionTabs";
import SideTools from "@/components/side/SideTools";
import Tour from "@/components/tour/Tour";
import UpdateWatcher from "@/components/update/UpdateWatcher";
import UndoToast from "@/components/trash/UndoToast";
import FeedbackDialog from "@/components/feedback/FeedbackDialog";
import CornerPet from "@/components/pet/CornerPet";
import TiltLayer from "@/components/motion/TiltLayer";
import "./globals.css";

/*
  Three typefaces give The Margin its look (Next.js downloads them at build
  time and serves them from our own site — no request to Google from users):
    Instrument Serif — newspaper headlines and big numbers
    Caveat           — handwriting: notes in the margin
    Space Grotesk    — everyday body text
*/
const headline = Instrument_Serif({ variable: "--font-headline", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const handwriting = Caveat({ variable: "--font-handwriting", subsets: ["latin"], weight: ["500", "700"] });
const body = Space_Grotesk({ variable: "--font-body", subsets: ["latin"] });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The Margin",
  description: "Your semester, printed fresh each day: tasks, attendance, syllabus, flashcards and focus.",
};

// The root layout wraps every page. The sidebar lives here, so it stays
// on screen (and keeps its state) while you move between pages.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${headline.variable} ${handwriting.variable} ${body.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) add their own
          attributes to <body> before React loads, which React would report as a mismatch.
          This only ignores differences in <body>'s own attributes, not anything inside it. */}
      <body className="flex min-h-full font-sans" suppressHydrationWarning>
        {/* AuthProvider makes the signed-in user available to every component */}
        <AuthProvider>
          {/* Applies the light/dark choice from your profile */}
          <ThemeApplier />
          <TiltLayer />
          <CelebrationLayer />
          <Suspense fallback={null}>
            <UpdateWatcher />
          </Suspense>
          {/* The sidebar reads the current URL. Next.js asks for a Suspense
              boundary around such components so the rest of the page can
              still be prerendered if a future route's URL isn't known at build time. */}
          <Suspense fallback={null}>
            <Sidebar />
          </Suspense>
          {/* pb-20 leaves room for the phone bottom bar so it never covers content */}
          <main className="min-w-0 flex-1 p-6 pb-20 md:p-8 md:pr-16">
            <div className="mx-auto max-w-5xl">
              {/* Pages only show once you're signed in */}
              <AuthGate>
                {/* New users go through setup first */}
                <OnboardingGate>
                  <DemoBanner />
                  <DemoPresence />
                  <UndoToast />
                  <FeedbackDialog />
                  <ImportLocalData />
                  <ClassReminders />
                  <CommandPalette />
                  {/* Reads the current URL, so (like the sidebar) it needs a Suspense boundary */}
                  <Suspense fallback={null}>
                    <ImportStatus />
                    <CornerPet />
                  </Suspense>
                  <Suspense fallback={null}>
                    <SectionTabs />
                    <SideTools />
                    <Tour />
                  </Suspense>
                  {children}
                </OnboardingGate>
              </AuthGate>
            </div>
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
