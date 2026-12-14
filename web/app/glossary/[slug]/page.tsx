import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  backendGet,
  type GlossaryEntryDetail,
  type GlossaryEntrySummary,
} from "@/lib/backend";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const e = await backendGet<GlossaryEntryDetail>(`/api/glossary/${slug}`).catch(() => null);
  if (!e) return {};
  const hasQuestions = e.questions.length > 0;
  return {
    title: `${e.term}: Definition${hasQuestions ? " and Interview Questions" : ""} · LLM Dojo`,
    description: `${e.term}: ${e.blurb}`,
  };
}

const SITE_URL = "https://llmdojo.dev";

const LEVEL_DOT: Record<string, string> = {
  junior: "bg-[var(--ink-mint)]",
  "mid-level": "bg-[var(--ink-amber)]",
  senior: "bg-[var(--ink-coral)]",
};

export async function generateStaticParams() {
  const entries = await backendGet<GlossaryEntrySummary[]>("/api/glossary");
  return entries.map((e) => ({ slug: e.slug }));
}

export default async function GlossaryTerm({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const e = await backendGet<GlossaryEntryDetail>(`/api/glossary/${slug}`).catch(() => null);
  if (!e) notFound();

  const url = `${SITE_URL}/glossary/${e.slug}`;
  const taughtPath = e.taughtAt
    ? `/learn/${e.taughtAt.module}/${e.taughtAt.lesson}/${e.taughtAt.topic}`
    : null;

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <article className="mx-auto w-full max-w-3xl pb-16">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "DefinedTerm",
                  name: e.term,
                  ...(e.alias ? { alternateName: [e.alias] } : {}),
                  description: e.blurb,
                  url,
                  inDefinedTermSet: `${SITE_URL}/glossary#terms`,
                },
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Glossary", item: `${SITE_URL}/glossary` },
                    { "@type": "ListItem", position: 2, name: e.term, item: url },
                  ],
                },
              ],
            }),
          }}
        />
        <a
          className="text-sm text-muted transition duration-200 hover:text-foreground"
          href="/glossary"
        >
          Glossary
        </a>
        <header className="mt-4 rounded-3xl bg-surface p-6 sm:p-8">
          <h1 className="text-3xl font-semibold tracking-tight">{e.term}</h1>
          {e.alias && <p className="mt-1 text-sm text-muted">Also called {e.alias}</p>}
          <p className="mt-4 text-lg leading-8 text-foreground/90">{e.blurb}</p>
        </header>
        {taughtPath && e.topicTitle && (
          <a
            className="mt-4 block rounded-3xl border border-border p-6 transition duration-200 hover:bg-surface"
            href={taughtPath}
          >
            <span className="text-sm text-muted">Learn it in the lesson</span>
            <span className="mt-1 block font-semibold">{e.topicTitle}</span>
            <span className="mt-0.5 block text-sm text-muted">
              {e.moduleTitle} · {e.lessonTitle}
            </span>
          </a>
        )}
        {e.questions.length > 0 && (
          <section className="mt-10">
            <h2 className="px-1 text-xl font-semibold tracking-tight">
              Interview questions about {e.term}
            </h2>
            <ul className="mt-4 divide-y divide-border rounded-3xl bg-surface px-2">
              {e.questions.map((q) => (
                <li key={q.slug} className="px-4 py-5">
                  <a
                    className="flex gap-3 font-medium hover:underline underline-offset-4"
                    href={`/interview/q/${q.slug}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-2 size-2 shrink-0 rounded-full ${LEVEL_DOT[q.level] ?? ""}`}
                    ></span>
                    <span>{q.title}</span>
                  </a>
                  <p className="mt-1 pl-5 text-sm leading-6 text-muted">{q.blurb}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {e.relatedTerms.length > 0 && (
          <section className="mt-10">
            <h2 className="px-1 text-xl font-semibold tracking-tight">Taught alongside</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {e.relatedTerms.map((r) => (
                <li key={r.slug}>
                  <a
                    className="block rounded-full bg-surface px-4 py-2 text-sm transition duration-200 hover:bg-foreground/10"
                    href={`/glossary/${r.slug}`}
                  >
                    {r.term}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </main>
  );
}
