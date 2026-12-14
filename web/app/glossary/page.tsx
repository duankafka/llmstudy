import type { Metadata } from "next";
import { backendGet, type GlossaryEntrySummary } from "@/lib/backend";

export const instant = false;

export const metadata: Metadata = {
  title: "Glossary · LLM Dojo",
  description: "Every term used in the lessons, with a short definition and where it is taught.",
};

const SITE_URL = "https://llmdojo.dev";

export default async function GlossaryIndex() {
  const entries = await backendGet<GlossaryEntrySummary[]>("/api/glossary");

  const letters = [...new Set(entries.map((e) => e.term[0].toUpperCase()))].sort();
  const byLetter = (l: string) =>
    entries
      .filter((e) => e.term[0].toUpperCase() === l)
      .sort((a, b) => a.term.localeCompare(b.term));

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-3xl pb-16">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "DefinedTermSet",
              "@id": `${SITE_URL}/glossary#terms`,
              name: "LLM Dojo glossary",
              url: `${SITE_URL}/glossary`,
              hasDefinedTerm: entries.map((e) => ({
                "@type": "DefinedTerm",
                name: e.term,
                description: e.blurb,
                url: `${SITE_URL}/glossary/${e.slug}`,
                inDefinedTermSet: `${SITE_URL}/glossary#terms`,
              })),
            }),
          }}
        />
        <header>
          <h1 className="text-3xl font-semibold tracking-tight text-balance">Glossary</h1>
          <div className="mt-2 max-w-2xl text-base text-muted text-pretty">
            {entries.length} terms from the lessons. In lesson text, hover any dotted-underlined
            term for its definition.
          </div>
        </header>
        <nav aria-label="Letters" className="mt-6 flex flex-wrap gap-1.5 font-mono text-sm">
          {letters.map((l) => (
            <a
              key={l}
              href={`#letter-${l}`}
              className="grid size-8 place-items-center rounded-full bg-surface text-muted transition duration-200 hover:bg-foreground/10 hover:text-foreground"
            >
              {l}
            </a>
          ))}
        </nav>
        {letters.map((l) => (
          <section key={l} id={`letter-${l}`} className="mt-10 scroll-mt-24">
            <h2 className="px-1 text-sm font-semibold text-muted">{l}</h2>
            <dl className="mt-3 divide-y divide-border rounded-3xl bg-surface px-2">
              {byLetter(l).map((e) => (
                <div key={e.slug} id={e.slug} className="scroll-mt-24 px-4 py-5">
                  <dt className="font-semibold">
                    <a
                      className="underline-offset-4 transition duration-200 hover:underline"
                      href={`/glossary/${e.slug}`}
                    >
                      {e.term}
                    </a>
                  </dt>
                  <dd className="mt-1 text-sm leading-6 text-muted">{e.blurb}</dd>
                  {e.taughtAt && (
                    <dd className="mt-2 text-xs">
                      <a
                        className="font-medium text-foreground underline-offset-4 transition duration-200 hover:underline"
                        href={`/learn/${e.taughtAt.module}/${e.taughtAt.lesson}/${e.taughtAt.topic}`}
                      >
                        Where this is taught
                      </a>
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </main>
  );
}
