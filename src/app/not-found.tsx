import Link from "next/link";

// Shown for any URL that doesn't exist.
export default function NotFound() {
  return (
    <div className="mx-auto mt-12 max-w-md text-center">
      <p className="kicker">Page 404</p>
      <h1 className="mt-1 font-display text-5xl">Not in this edition</h1>
      <p className="mt-3 font-hand text-2xl text-accent">this page doesn&apos;t exist — maybe a typo?</p>
      <Link href="/" className="mt-5 inline-block rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent">
        Back to the front page
      </Link>
    </div>
  );
}
