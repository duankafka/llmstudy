import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  backendGet,
  type InterviewCompanySummary,
  type InterviewQuestionDetail,
  type InterviewStats,
  type InterviewTopicDetail,
  type InterviewTopicSummary,
} from "@/lib/backend";
import { topicLessonPath } from "@/lib/interview-modules";
import { Markdown } from "@/lib/md";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const q = await backendGet<InterviewQuestionDetail>(`/api/interview/questions/${slug}`).catch(
    () => null,
  );
  if (!q) return {};
  const text = plainText(q.bodyMd);
  return {
    title: `${q.title}: AI engineer interview answer · LLM Dojo`,
    description: text.slice(0, 160) + (text.length > 160 ? "…" : ""),
  };
}

const SITE_URL = "https://llmdojo.dev";

export async function generateStaticParams() {
  const topics = await backendGet<InterviewTopicSummary[]>("/api/interview/topics");
  const details = await Promise.all(
    topics.map((t) => backendGet<InterviewTopicDetail>(`/api/interview/topics/${t.slug}`)),
  );
  return details.flatMap((td) => td.questions.map((q) => ({ slug: q.slug })));
}

const LEVEL_DOT: Record<string, string> = {
  junior: "bg-[var(--ink-mint)]",
  "mid-level": "bg-[var(--ink-amber)]",
  senior: "bg-[var(--ink-coral)]",
};

function levelLabel(level: string) {
  return level === "mid-level"
    ? "Mid-level"
    : level[0].toUpperCase() + level.slice(1);
}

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

export default async function InterviewQuestion({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const q = await backendGet<InterviewQuestionDetail>(`/api/interview/questions/${slug}`).catch(
    () => null,
  );
  if (!q) notFound();

  const [topics, companies] = await Promise.all([
    backendGet<InterviewTopicSummary[]>("/api/interview/topics"),
    backendGet<InterviewCompanySummary[]>("/api/interview/companies"),
  ]);
  const topicSlug =
    topics.find((t) => t.id === q.topicId)?.slug ??
    q.related.find((r) => r.kind === "interview_topic")?.slug;
  const topic = topicSlug
    ? await backendGet<InterviewTopicDetail>(`/api/interview/topics/${topicSlug}`).catch(
        () => null,
      )
    : null;

  const stats = await backendGet<InterviewStats>("/api/interview/stats");
  const total = stats.questionCount;

  const related = await Promise.all(
    q.related
      .filter((r) => r.kind === "interview_question")
      .map((r) =>
        backendGet<InterviewQuestionDetail>(`/api/interview/questions/${r.slug}`).catch(
          () => null,
        ),
      ),
  );

  const companyBySlug = new Map(companies.map((c) => [c.name, c.slug]));
  const sourceCompanies =
    q.source && q.source !== "candidates" ? q.source.split(", ") : [];
  const collected = collectedLabel(q.metaJson?.collected);

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <article className="mx-auto w-full max-w-3xl pb-16">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <a className="transition duration-200 hover:text-foreground" href="/interview">
            Interview prep
          </a>{" "}
          /{" "}
          {topic && (
            <a
              className="transition duration-200 hover:text-foreground"
              href={`/interview/topic/${topic.slug}`}
            >
              {topic.title}
            </a>
          )}
        </nav>
        <header className="mt-4 rounded-3xl bg-surface p-6 sm:p-8">
          <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${LEVEL_DOT[q.level] ?? ""}`}
            ></span>
            {levelLabel(q.level)} interview question
            {(q.source === "candidates" || sourceCompanies.length > 0) && (
              <>
                <span aria-hidden="true">·</span>
                {q.source === "candidates" ? "Asked by candidates" : `Asked at ${q.source}`}
                {collected && (
                  <>
                    <span aria-hidden="true">·</span>
                    {collected}
                  </>
                )}
              </>
            )}
          </p>
          <h1 className="mt-3 text-2xl font-semibold leading-snug tracking-tight text-balance sm:text-3xl">
            {q.title}
          </h1>
        </header>
        <section aria-labelledby="answer" className="mt-4 rounded-3xl bg-surface p-6 sm:p-8">
          <h2 id="answer" className="text-xs font-medium uppercase tracking-wider text-muted">
            Model answer
          </h2>
          <div className="mt-4">
            <div className="text-base leading-8 text-foreground/90 [&>p:first-child]:mt-0 [&>p]:mt-4 [&_strong]:rounded-sm [&_strong]:bg-[linear-gradient(transparent_55%,color-mix(in_oklab,var(--accent)_28%,transparent)_55%)] [&_strong]:font-semibold [&_strong]:text-foreground">
              <Markdown md={q.bodyMd} />
            </div>
          </div>
        </section>
        <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-6">
          <div>
            <p className="font-semibold">Practise the rest</p>
            <p className="mt-1 text-sm text-muted">
              {topic?.questions.length ?? 0} {topic?.title} questions, {total} in all, each with
              a model answer. Free.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {topic && topicLessonPath(topic) && (
              <a
                className="flex h-10 items-center rounded-full bg-surface-2 px-5 text-sm transition duration-200 hover:bg-foreground/10"
                href={`/learn/${topicLessonPath(topic)}`}
              >
                Read the lesson
              </a>
            )}
            {topic && (
              <a
                className="flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition duration-200 hover:opacity-90"
                href={`/interview?topic=${topic.slug}`}
              >
                Practise {topic.title}
              </a>
            )}
          </div>
        </section>
        {sourceCompanies.length > 0 && (
          <p className="mt-4 px-1 text-sm text-muted">
            More from{" "}
            {sourceCompanies.map((name, i) => {
              const cSlug = companyBySlug.get(name);
              return (
                <span key={name}>
                  {i > 0 && ", "}
                  {cSlug ? (
                    <a
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                      href={`/interview/companies/${cSlug}`}
                    >
                      {name} interview questions
                    </a>
                  ) : (
                    `${name} interview questions`
                  )}
                </span>
              );
            })}
            .
          </p>
        )}
        {related.length > 0 && (
          <section aria-labelledby="related" className="mt-10">
            <h2 id="related" className="px-1 text-base font-semibold tracking-tight">
              More {topic?.title} interview questions
            </h2>
            <ul className="mt-3 divide-y divide-border rounded-3xl bg-surface px-2">
              {related.map((r) =>
                r ? (
                  <li key={r.slug}>
                    <a
                      className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm transition duration-200 hover:bg-foreground/5"
                      href={`/interview/q/${r.slug}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 rounded-full ${LEVEL_DOT[r.level] ?? ""}`}
                      ></span>
                      <span className="flex-1">{r.title}</span>
                    </a>
                  </li>
                ) : null,
              )}
            </ul>
          </section>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "FAQPage",
                  url: `${SITE_URL}/interview/q/${q.slug}`,
                  mainEntity: [
                    {
                      "@type": "Question",
                      name: q.title,
                      acceptedAnswer: { "@type": "Answer", text: plainText(q.bodyMd) },
                    },
                  ],
                },
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Interview prep", item: `${SITE_URL}/interview` },
                    ...(topic
                      ? [
                          {
                            "@type": "ListItem",
                            position: 2,
                            name: topic.title,
                            item: `${SITE_URL}/interview/topic/${topic.slug}`,
                          },
                          {
                            "@type": "ListItem",
                            position: 3,
                            name: q.title,
                            item: `${SITE_URL}/interview/q/${q.slug}`,
                          },
                        ]
                      : []),
                  ],
                },
              ],
            }),
          }}
        />
      </article>
    </main>
  );
}
