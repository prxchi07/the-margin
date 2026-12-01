// The title row at the top of every page, so all pages look consistent.

type PageHeaderProps = {
  title: string;
  subtitle?: string; // "?" means optional: a page can leave it out
};

export default function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
    </header>
  );
}
