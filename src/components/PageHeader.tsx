// The top of every page, styled like a newspaper section: small capitals,
// a big serif title, a subtitle, and a heavy ink rule underneath.

type PageHeaderProps = {
  title: string;
  subtitle?: string; // "?" means optional: a page can leave it out
  kicker?: string; // the small capitals above the title, e.g. "The Margin · Section B"
};

export default function PageHeader({ title, subtitle, kicker = "The Margin" }: PageHeaderProps) {
  return (
    <header className="mb-6 border-b-2 border-ink pb-3">
      <p className="kicker">{kicker}</p>
      <h1 className="font-display text-4xl leading-tight sm:text-5xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
    </header>
  );
}
