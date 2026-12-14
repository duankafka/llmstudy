import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  apiGet,
  backendGet,
  MemberOnlyError,
  type CourseModule,
  type LessonDetail,
  type LessonTopicDetail,
  type ModuleDetail,
} from "@/lib/backend";
import { Markdown } from "@/lib/md";
import { IconLock } from "@/components/icons";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string; lesson: string; topic: string }>;
}): Promise<Metadata> {
  const { module, lesson, topic } = await params;
  const lDetail = await backendGet<LessonDetail>(
    `/api/learn/modules/${module}/lessons/${lesson}`,
  ).catch(() => null);
  const t = lDetail?.topics.find((x) => x.slug === topic);
  if (!t) return {};
  let description: string | undefined;
  const member = await apiGet<LessonTopicDetail>(`/api/learn/topics/${t.id}`, false).catch(
    (e) => {
      if (e instanceof MemberOnlyError) return null;
      throw e;
    },
  );
  if (member) {
    const { rest } = splitBeforeYouStart(member.bodyMd);
    const text = rest.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
    description = text.slice(0, 160) + (text.length > 160 ? "…" : "");
  }
  return { title: `${t.title} · ${lDetail!.title} · LLM Dojo`, description };
}

const SITE_URL = "https://llmdojo.dev";

/** bodyMd 开头的 `**Before you start**\n\n{text}` 渲染成 info aside(原站特殊结构) */
function splitBeforeYouStart(bodyMd: string): { before: string | null; rest: string } {
  const m = bodyMd.match(/^\*\*Before you start\*\*\s*\n+\s*((?:.|\n)*?)(?=\n\n|\n\*\*|\n#)/);
  if (!m) return { before: null, rest: bodyMd };
  return { before: m[1].trim(), rest: bodyMd.slice((m.index ?? 0) + m[0].length).trim() };
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ module: string; lesson: string; topic: string }>;
}) {
  const { module, lesson, topic } = await params;
  const modules = await backendGet<CourseModule[]>("/api/learn/modules");
  const sorted = [...modules].sort((a, b) => a.sortOrder - b.sortOrder);
  const mIndex = sorted.findIndex((m) => m.slug === module);
  const mDetail = await backendGet<ModuleDetail>(`/api/learn/modules/${module}`).catch(() => null);
  if (!mDetail) notFound();
  const lIndex = mDetail.lessons.findIndex((l) => l.slug === lesson);
  if (lIndex === -1) notFound();
  const lDetail = await backendGet<LessonDetail>(
    `/api/learn/modules/${module}/lessons/${lesson}`,
  ).catch(() => null);
  if (!lDetail) notFound();
  const tIndex = lDetail.topics.findIndex((t) => t.slug === topic);
  if (tIndex === -1) notFound();
  const tSummary = lDetail.topics[tIndex];

  const member = await apiGet<LessonTopicDetail>(`/api/learn/topics/${tSummary.id}`, false).catch(
    (e) => {
      if (e instanceof MemberOnlyError) return null;
      throw e;
    },
  );

  const prevTopic = lDetail.topics[tIndex - 1];
  const nextTopic = lDetail.topics[tIndex + 1];
  const nextLessonInModule = mDetail.lessons[lIndex + 1];

  let nextLessonHref: string | null = null;
  let nextLessonLabel: string | null = null;
  if (nextTopic) {
    nextLessonLabel = null;
  } else if (nextLessonInModule) {
    nextLessonHref = `/learn/${module}/${nextLessonInModule.slug}`;
    nextLessonLabel = "Next lesson";
  } else {
    const nextModule = sorted[mIndex + 1];
    if (nextModule) {
      const nextModuleDetail = await backendGet<ModuleDetail>(
        `/api/learn/modules/${nextModule.slug}`,
      ).catch(() => null);
      if (nextModuleDetail?.lessons[0]) {
        nextLessonHref = `/learn/${nextModule.slug}/${nextModuleDetail.lessons[0].slug}`;
        nextLessonLabel = "Next lesson";
      }
    }
  }
  const finishHref = nextTopic ? null : nextLessonHref ? nextLessonHref : `/learn/${module}`;

  const signInNext = encodeURIComponent(`/learn/${module}/${lesson}/${topic}`);
  const before = member ? splitBeforeYouStart(member.bodyMd) : { before: null, rest: "" };
  const ldDescription = member
    ? before.rest.replace(/\*\*/g, "").split("\n\n")[0]?.slice(0, 160).trim() +
      (before.rest.split("\n\n")[0]?.length > 160 ? "…" : "")
    : undefined;

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-6xl pb-16">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "LearningResource",
                  name: tSummary.title,
                  ...(ldDescription ? { description: ldDescription } : {}),
                  url: `${SITE_URL}/learn/${module}/${lesson}/${topic}`,
                  learningResourceType: "Topic",
                  educationalLevel: lDetail.level,
                  isPartOf: {
                    "@type": "LearningResource",
                    name: lDetail.title,
                    url: `${SITE_URL}/learn/${module}/${lesson}`,
                  },
                  provider: { "@id": `${SITE_URL}/#org` },
                  inLanguage: "en",
                },
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Curriculum", item: `${SITE_URL}/curriculum` },
                    { "@type": "ListItem", position: 2, name: mDetail.title, item: `${SITE_URL}/learn/${module}` },
                    { "@type": "ListItem", position: 3, name: lDetail.title, item: `${SITE_URL}/learn/${module}/${lesson}` },
                    {
                      "@type": "ListItem",
                      position: 4,
                      name: tSummary.title,
                      item: `${SITE_URL}/learn/${module}/${lesson}/${topic}`,
                    },
                  ],
                },
              ],
            }),
          }}
        />
        <div className="sticky top-[4.75rem] z-30 rounded-full bg-surface px-5 py-3 shadow-[0_-1rem_0_0.5rem_var(--surface-2)]">
          <div className="flex items-center justify-between gap-3 text-xs">
            <a
              className="truncate font-medium text-muted transition duration-200 hover:text-foreground"
              href={`/learn/${module}/${lesson}`}
            >
              {lDetail.title}
            </a>
            <span className="flex shrink-0 items-center gap-2 font-mono text-muted">
              {tIndex + 1} / {lDetail.topics.length}
            </span>
          </div>
          <ol className="mt-2 flex gap-1" aria-label="Topics">
            {lDetail.topics.map((t, i) => (
              <li key={t.slug} className="flex-1">
                <a
                  aria-current={i === tIndex ? "step" : undefined}
                  title={`${i + 1}. ${t.title}`}
                  className={`block h-1.5 rounded-full transition duration-200 ${
                    i === tIndex ? "bg-accent" : "bg-border hover:bg-foreground/30"
                  }`}
                  href={`/learn/${module}/${lesson}/${t.slug}`}
                >
                  <span className="sr-only">
                    {i + 1}. {t.title}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-4 grid gap-10 xl:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="min-w-0 rounded-3xl bg-surface px-5 py-8 sm:px-10 sm:py-10">
            <details className="group mb-8 rounded-2xl bg-surface-2 xl:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm">
                <span>
                  <span className="font-medium">In this lesson</span>{" "}
                  <span className="text-muted">· topic {tIndex + 1} of {lDetail.topics.length}</span>
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="size-4 text-muted transition duration-200 group-open:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 8 5 5 5-5"></path>
                </svg>
              </summary>
              <ol className="px-2 pb-2">
                {lDetail.topics.map((t, i) => (
                  <li key={t.slug}>
                    <a
                      aria-current={i === tIndex ? "page" : undefined}
                      className={`flex gap-2.5 rounded-xl px-2 py-1.5 leading-5 transition duration-200 ${
                        i === tIndex
                          ? "bg-foreground/10 font-medium text-foreground"
                          : "text-muted hover:bg-foreground/5 hover:text-foreground"
                      }`}
                      href={`/learn/${module}/${lesson}/${t.slug}`}
                    >
                      <span className="w-4 shrink-0 font-mono text-xs leading-5">{i + 1}</span>
                      {t.title}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
            <article className="mx-auto max-w-[44rem]">
              <p className="text-xs font-medium text-muted">Topic {tIndex + 1}</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">{tSummary.title}</h1>
              {member ? (
                <>
                  {before.before && (
                    <aside className="my-6 rounded-md border-l-4 px-4 py-3 text-sm border-info bg-info-soft">
                      <p className="font-semibold">Before you start</p>
                      <div className="mt-1 leading-relaxed">
                        <p className="mt-4 leading-7">{before.before}</p>
                      </div>
                    </aside>
                  )}
                  <Markdown md={before.rest} />
                </>
              ) : (
                <aside className="my-6 rounded-2xl bg-surface-2 p-6">
                  <p className="flex items-center gap-2 text-base font-semibold tracking-tight">
                    <IconLock className="size-4 text-muted" />
                    Sign in to read
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    The whole course is free. Sign in and this topic opens right here — and your progress, saved.
                  </p>
                  <a
                    className="mt-4 flex h-10 w-fit items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition duration-200 hover:opacity-90"
                    href={`/sign-in?next=${signInNext}`}
                  >
                    Sign in free
                  </a>
                </aside>
              )}
            </article>
            <nav
              aria-label="Topic navigation"
              className="mx-auto mt-12 flex max-w-[44rem] items-center justify-between gap-3 border-t border-border pt-6"
            >
              {prevTopic ? (
                <a
                  className="flex h-10 shrink-0 items-center rounded-full bg-surface-2 px-5 text-sm transition duration-200 hover:bg-foreground/10"
                  href={`/learn/${module}/${lesson}/${prevTopic.slug}`}
                >
                  Back
                </a>
              ) : (
                <a
                  className="flex h-10 shrink-0 items-center rounded-full bg-surface-2 px-5 text-sm transition duration-200 hover:bg-foreground/10"
                  href={`/learn/${module}/${lesson}`}
                >
                  Overview
                </a>
              )}
              <a
                className="flex h-10 min-w-0 max-w-[65%] items-center gap-1 rounded-full bg-foreground px-5 text-sm font-medium text-background transition duration-200 hover:opacity-90"
                href={nextTopic ? `/learn/${module}/${lesson}/${nextTopic.slug}` : (finishHref ?? undefined)}
              >
                {nextTopic ? (
                  <span className="truncate">Next: {nextTopic.title}</span>
                ) : nextLessonLabel ? (
                  nextLessonLabel
                ) : (
                  "Finish lesson ✓"
                )}
              </a>
            </nav>
            <div className="mx-auto mt-6 max-w-[44rem]">
              <p className="text-sm text-muted">
                <button
                  type="button"
                  className="underline underline-offset-4 transition duration-200 hover:text-foreground"
                >
                  Report a mistake or suggest a fix
                </button>{" "}
                · Need help?{" "}
                <a
                  href="mailto:support@llmdojo.dev"
                  className="underline underline-offset-4 transition duration-200 hover:text-foreground"
                >
                  support@llmdojo.dev
                </a>
              </p>
            </div>
          </div>
          <aside className="hidden xl:block">
            <nav aria-label="In this lesson" className="sticky top-[9.75rem] rounded-3xl bg-surface p-4 text-sm">
              <p className="px-2 pt-1 text-xs font-medium uppercase tracking-wider text-muted">In this lesson</p>
              <ol className="mt-2">
                {lDetail.topics.map((t, i) => (
                  <li key={t.slug}>
                    <a
                      aria-current={i === tIndex ? "page" : undefined}
                      className={`flex gap-2.5 rounded-xl px-2 py-1.5 leading-5 transition duration-200 ${
                        i === tIndex
                          ? "bg-foreground/10 font-medium text-foreground"
                          : "text-muted hover:bg-foreground/5 hover:text-foreground"
                      }`}
                      href={`/learn/${module}/${lesson}/${t.slug}`}
                    >
                      <span className="w-4 shrink-0 font-mono text-xs leading-5">{i + 1}</span>
                      {t.title}
                    </a>
                  </li>
                ))}
              </ol>
              <a
                className="mt-3 block px-2 pb-1 text-xs text-muted transition duration-200 hover:text-foreground"
                href={`/learn/${module}/${lesson}`}
              >
                Overview and sources
              </a>
            </nav>
          </aside>
        </div>
      </div>
    </main>
  );
}
