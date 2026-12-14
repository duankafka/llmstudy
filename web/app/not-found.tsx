import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "LLM Dojo: AI engineering course and interview prep",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-xl px-4 py-24 text-center sm:px-6">
        <p className="font-mono text-sm text-muted">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page doesn&apos;t exist</h1>
        <p className="mt-2 text-muted">The lesson or page may have moved, or isn&apos;t published yet.</p>
        <div className="mt-6 flex justify-center">
          <Link
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 bg-foreground text-background hover:opacity-90"
            href="/"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
