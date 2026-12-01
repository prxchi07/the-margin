import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { navItems } from "@/config/navigation";

// Phones: every page in one list, for the ones that don't fit in the bottom bar.
export default function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <ul className="rounded-card border border-border bg-surface px-4">
        {navItems.map((item) => (
          <li key={item.href} className="border-b border-border last:border-b-0">
            <Link href={item.href} className="block py-3 text-sm hover:text-accent">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
