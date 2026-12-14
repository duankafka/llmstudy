import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  backendGet,
  type InterviewQuestionDetail,
  type InterviewTopicDetail,
  type InterviewTopicSummary,
  type LessonDetail,
} from "@/lib/backend";
import { topicLessonPath } from "@/lib/interview-modules";
import QuestionCard from "@/components/question-card";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const topic = await backendGet<InterviewTopicDetail>(`/api/interview/topics/${slug}`).catch(
    () => null,
  );
  if (!topic) return {};
  return {
    title: `${topic.title} Interview Questions for AI & ML Engineers (${topic.questions.length} with Answers) · LLM Dojo`,
    description: `${topic.questions.length} ${topic.title.toLowerCase()} interview questions for AI and ML engineer roles, junior to senior, each with a model answer.`,
  };
}

const SITE_URL = "https://llmdojo.dev";

export async function generateStaticParams() {
  const topics = await backendGet<InterviewTopicSummary[]>("/api/interview/topics");
  return topics.map((t) => ({ slug: t.slug }));
}

/** FAQ ld+json acceptedAnswer 文本：去 markdown 强调符/HTML 标签并压平空白 */
function plainText(md: string): string {
  return md
    .replace(/<[^>]*>/g, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatUpdated(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

const LEVEL_DOT: Record<string, string> = {
  junior: "bg-[var(--ink-mint)]",
  "mid-level": "bg-[var(--ink-amber)]",
  senior: "bg-[var(--ink-coral)]",
};

export default async function InterviewTopic({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const topic = await backendGet<InterviewTopicDetail>(`/api/interview/topics/${slug}`).catch(
    () => null,
  );
  if (!topic) notFound();

  const questions = await Promise.all(
    [...topic.questions]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((q) => backendGet<InterviewQuestionDetail>(`/api/interview/questions/${q.slug}`)),
  );

  const counts = { junior: 0, mid: 0, senior: 0 };
  for (const q of questions) {
    if (q.level === "junior") counts.junior++;
    else if (q.level === "mid-level") counts.mid++;
    else counts.senior++;
  }

  const updated =
    questions.map((q) => q.metaJson?.updated_at).filter(Boolean).sort().at(-1) ?? "";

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

  const lessonLink = topicLessonPath(topic);
  const lesson = lessonLink
    ? await backendGet<LessonDetail>(`/api/learn/modules/${lessonLink.replace("/", "/lessons/")}`).catch(
        () => null,
      )
    : null;

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <article className="mx-auto w-full max-w-3xl pb-16">
        <a
          className="text-sm text-muted transition duration-200 hover:text-foreground"
          href="/interview"
        >
          All interview questions
        </a>
        <header className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-3xl bg-surface p-6 sm:p-8">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-semibold tracking-tight">
              {topic.title} interview questions
            </h1>
            <p className="mt-1 text-sm text-muted">{questions.length} questions with model answers</p>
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
                  <span aria-hidden="true" className={`size-2 rounded-full ${LEVEL_DOT[l.key === "mid" ? "mid-level" : l.key]}`}></span>
                  {l.label}{" "}
                  <span className="font-medium tabular-nums text-foreground">{l.count}</span>
                </li>
              ))}
          </ul>
        </header>
        <p className="mt-6 px-1 text-base leading-7 text-foreground/90">
          {questions.length} {topic.title.toLowerCase()} questions asked in AI engineer, ML
          engineer and applied AI engineer interviews, each with a model answer you can say out
          loud in a minute or two: {levelSummary}.
          {lesson && lessonLink && (
            <>
              {" "}
              The lesson{" "}
              <a
                className="font-medium text-foreground underline underline-offset-4"
                href={`/learn/${lessonLink}`}
              >
                {lesson.title}
              </a>{" "}
              teaches the ideas behind them.
            </>
          )}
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
                  name: `${topic.title} interview questions`,
                  url: `${SITE_URL}/interview/topic/${topic.slug}`,
                  ...(updated ? { dateModified: updated } : {}),
                  mainEntity: questions.map((q) => ({
                    "@type": "Question",
                    name: q.title,
                    acceptedAnswer: { "@type": "Answer", text: plainText(q.bodyMd) },
                  })),
                },
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Interview prep", item: `${SITE_URL}/interview` },
                    {
                      "@type": "ListItem",
                      position: 2,
                      name: `${topic.title} interview questions`,
                      item: `${SITE_URL}/interview/topic/${topic.slug}`,
                    },
                  ],
                },
              ],
            }),
          }}
        />
        <div className="mt-8">
          {questions.map((q, i) => (
            <QuestionCard key={q.slug} q={q} qn={i + 1} />
          ))}
        </div>
      </article>
    </main>
  );
}
