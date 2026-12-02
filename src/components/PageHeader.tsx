import { Suspense } from "react";
import FieldMark from "@/components/fields/FieldMark";

// The top of every page, styled like a newspaper section: small capitals, a big
// serif title, your field's objects, and a heavy rule that starts in its colours.

type PageHeaderProps = {
  title: string;
  subtitle?: string; // "?" means optional: a page can leave it out
  kicker?: string; // the small capitals above the title, e.g. "The Margin · Section B"
};

export default function PageHeader({ title, subtitle, kicker = "The Margin" }: PageHeaderProps) {
  return (
    <header className="mb-6">
      <div className="flex items-end justify-between gap-4 pb-3">
        <div className="min-w-0">
          <p className="kicker">{kicker}</p>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
        </div>
        {/* Reads the current URL, so it needs a Suspense boundary (like the sidebar) */}
        <Suspense fallback={null}>
          <FieldMark />
        </Suspense>
      </div>
      <div className="page-rule" />
    </header>
  );
}
