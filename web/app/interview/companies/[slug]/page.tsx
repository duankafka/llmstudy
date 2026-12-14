import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  backendGet,
  type InterviewCompanyDetail,
  type InterviewCompanySummary,
  type InterviewQuestionDetail,
} from "@/lib/backend";
import QuestionCard from "@/components/question-card";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const c = await backendGet<InterviewCompanyDetail>(`/api/interview/companies/${slug}`).catch(
    () => null,
  );
  if (!c) return {};
  const topics = c.topics.slice(0, 4).map((t) => t.shortLabel ?? t.title);
  const covers =
    topics.length > 1
      ? topics.slice(0, -1).join(", ") + " and " + topics.at(-1)
      : topics.join("");
  return {
    title: `${c.name} Interview Questions for AI & ML Engineers (${c.questionCount} with Answers) · LLM Dojo`,
    description: `${c.questionCount} ${c.name} interview questions for AI and ML engineer roles, with model answers. Covers ${covers}.`,
  };
}

const SITE_URL = "https://llmdojo.dev";

const LEVEL_DOT: Record<string, string> = {
  junior: "bg-[var(--ink-mint)]",
  "mid-level": "bg-[var(--ink-amber)]",
  senior: "bg-[var(--ink-coral)]",
};

/** FAQ ld+json acceptedAnswer 文本：去 markdown 强调符/HTML 标签并压平空白 */
function plainText(md: string): string {
  return md
    .replace(/<[^>]*>/g, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function collectedLabel(collected?: string | null) {
  if (collected === "youtube") return "YouTube";
  if (collected === "github") return "collected on GitHub";
  if (collected === "write-up") return "interview write-up";
  return null;
}

function formatUpdated(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export async function generateStaticParams() {
  const companies = await backendGet<InterviewCompanySummary[]>("/api/interview/companies");
  return companies.map((c) => ({ slug: c.slug }));
}

export default async function Company({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = await backendGet<InterviewCompanyDetail>(`/api/interview/companies/${slug}`).catch(
    () => null,
  );
  if (!c) notFound();

  const details = await Promise.all(
    c.topics.flatMap((t) =>
      t.questions.map((q) =>
        backendGet<InterviewQuestionDetail>(`/api/interview/questions/${q.slug}`),
      ),
    ),
  );
  const bySlug = new Map(details.map((d) => [d.slug, d]));

  const allQuestions = c.topics.flatMap((t) => t.questions);
  const counts = { junior: 0, mid: 0, senior: 0 };
  for (const q of allQuestions) {
    if (q.level === "junior") counts.junior++;
    else if (q.level === "mid-level") counts.mid++;
    else counts.senior++;
  }
  const updated =
    details.map((q) => q.metaJson?.updated_at).filter(Boolean).sort().at(-1) ?? "";

  const levelParts = [
    { label: "junior", count: counts.junior },
    { label: "mid-level", count: counts.mid },
    { label: "senior", count: counts.senior },
  ].filter((l) => l.count > 0);
  const levelSummary =
    levelParts.length > 1
      ? levelParts.slice(0, -1).map((l) => `${l.count} ${l.label}`).join(", ") +
        ` and ${levelParts.at(-1)!.count} ${levelParts.at(-1)!.label}`
      : levelParts.length === 1
        ? `${levelParts[0].count} ${levelParts[0].label}`
        : "";

  const introTopics = [...c.topics]
    .sort((a, b) => b.questions.length - a.questions.length || a.sortOrder - b.sortOrder)
    .slice(0, 6);
  const phrases = introTopics.map((t) => t.shortLabel ?? t.title);
  const covers =
    phrases.length > 1
      ? phrases.slice(0, -1).join(", ") + " and " + phrases.at(-1)!
      : (phrases[0] ?? "");

  let qn = 0;
  const sections = c.topics.map((t) => ({
    topic: t,
    items: t.questions.map((q) => {
      qn += 1;
      const qd = bySlug.get(q.slug)!;
      const collected = collectedLabel(qd.metaJson?.collected);
      return {
        q,
        qd,
        n: qn,
        sourceLine: `Asked at ${q.source}${collected ? ` · ${collected}` : ""}`,
      };
    }),
  }));

  const questionNoun = c.questionCount === 1 ? "question" : "questions";

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <article className="mx-auto w-full max-w-3xl pb-16">
        <a
          className="text-sm text-muted transition duration-200 hover:text-foreground"
          href="/interview/companies"
        >
          All companies
        </a>
        <header className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-3xl bg-surface p-6 sm:p-8">
          <span
            aria-hidden="true"
            className="grid shrink-0 place-items-center rounded-2xl bg-white text-xl ring-1 ring-border size-14"
          >
            <img src={c.logoUrl} alt="" className="size-3/5 object-contain" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-semibold tracking-tight">{c.name} interview questions</h1>
            <p className="mt-1 text-sm text-muted">
              {c.category ?? ""} · {c.questionCount} {questionNoun} reported
            </p>
          </div>
          <ul className="flex gap-4 text-sm" aria-label="By level">
            {[
              { key: "junior", label: "junior", count: counts.junior },
              { key: "mid", label: "mid", count: counts.mid },
              { key: "senior", label: "senior", count: counts.senior },
            ]
              .filter((l) => l.count > 0)
              .map((l) => (
                <li key={l.key} className="flex items-center gap-2 capitalize text-muted">
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${LEVEL_DOT[l.key === "mid" ? "mid-level" : l.key]}`}
                  ></span>
                  {l.label} <span className="font-medium tabular-nums text-foreground">{l.count}</span>
                </li>
              ))}
          </ul>
        </header>
        <p className="mt-6 px-1 text-base leading-7 text-foreground/90">
          These are {c.questionCount} technical questions candidates reported being asked in{" "}
          {c.name} interviews for AI engineer, ML engineer and applied AI engineer roles, each
          with a model answer you can say out loud in a minute or two. They cover {covers}:{" "}
          {levelSummary} {questionNoun}. Every question comes from a public interview write-up
          that names {c.name}.
          {updated && (
            <span className="mt-1 block text-sm text-muted">
              Updated <time dateTime={updated}>{formatUpdated(updated)}</time>
            </span>
          )}
        </p>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "FAQPage",
                  name: `${c.name} interview questions`,
                  url: `${SITE_URL}/interview/companies/${c.slug}`,
                  ...(updated ? { dateModified: updated } : {}),
                  mainEntity: allQuestions.map((q) => {
                    const qd = bySlug.get(q.slug);
                    return {
                      "@type": "Question",
                      name: q.title,
                      acceptedAnswer: { "@type": "Answer", text: plainText(qd?.bodyMd ?? "") },
                    };
                  }),
                },
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    {
                      "@type": "ListItem",
                      position: 1,
                      name: "Interview prep",
                      item: `${SITE_URL}/interview/companies`,
                    },
                    {
                      "@type": "ListItem",
                      position: 2,
                      name: `${c.name} interview questions`,
                      item: `${SITE_URL}/interview/companies/${c.slug}`,
                    },
                  ],
                },
              ],
            }),
          }}
        />
        {sections.map(({ topic, items }) => (
          <section key={topic.id} aria-labelledby={`${topic.slug}-title`} className="mt-10">
            <h2 id={`${topic.slug}-title`} className="text-lg font-semibold tracking-tight">
              {c.name} {topic.companyPhrase ?? topic.shortLabel ?? topic.title} questions
            </h2>
            {items.map(({ q, qd, n, sourceLine }) => (
              <QuestionCard key={q.slug} q={qd} qn={n} sourceLine={sourceLine} />
            ))}
          </section>
        ))}
        <p className="mt-10 px-1 text-xs leading-5 text-muted">
          Each question comes from a public interview write-up or video that names {c.name}; the
          answers are ours. Not affiliated with {c.name}.
        </p>
      </article>
    </main>
  );
}
