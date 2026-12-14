import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  backendGet,
  type CourseModule,
  type InterviewTopicDetail,
  type InterviewTopicSummary,
  type LessonDetail,
  type ModuleDetail,
} from "@/lib/backend";
import { buildInterviewModules } from "@/lib/interview-modules";
import {
  ART_MOD1,
  ART_MOD2,
  ART_MOD3,
  ART_MOD4,
  ART_MOD5,
  ART_MOD6,
  ART_MOD7,
  SvgHtml,
} from "@/components/art";
import { LESSON_ARTS } from "@/lib/lesson-arts";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string }>;
}): Promise<Metadata> {
  const { module } = await params;
  const detail = await backendGet<ModuleDetail>(`/api/learn/modules/${module}`).catch(
    () => null,
  );
  return { title: detail ? `${detail.title} · LLM Dojo` : undefined };
}

const MODULE_ARTS = [ART_MOD1, ART_MOD2, ART_MOD3, ART_MOD4, ART_MOD5, ART_MOD6, ART_MOD7];

export async function generateStaticParams() {
  const modules = await backendGet<CourseModule[]>("/api/learn/modules");
  return modules.map((m) => ({ module: m.slug }));
}

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const [modules, detail] = await Promise.all([
    backendGet<CourseModule[]>("/api/learn/modules"),
    backendGet<ModuleDetail>(`/api/learn/modules/${module}`).catch(() => null),
  ]);
  if (!detail) notFound();
  const sorted = [...modules].sort((a, b) => a.sortOrder - b.sortOrder);
  const index = sorted.findIndex((m) => m.slug === module);

  const lessonDetails = await Promise.all(
    detail.lessons.map((l) =>
      backendGet<LessonDetail>(`/api/learn/modules/${module}/lessons/${l.slug}`),
    ),
  );
  const topicCount = lessonDetails.reduce((n, d) => n + d.topics.length, 0);
  const minutes = lessonDetails.reduce((n, d) => n + d.durationMin, 0);

  const topics = await backendGet<InterviewTopicSummary[]>("/api/interview/topics");
  const groups = buildInterviewModules(
    topics,
    Object.fromEntries(sorted.map((m) => [m.slug, m.title])),
  );
  const group = groups.find((g) => g.moduleSlug === module) ?? groups[0];
  const groupTopics = topics.filter((t) => group.topicSlugs.includes(t.slug));
  const groupDetails = await Promise.all(
    groupTopics.map((t) => backendGet<InterviewTopicDetail>(`/api/interview/topics/${t.slug}`)),
  );
  const questionCount = groupDetails.reduce((n, d) => n + d.questions.length, 0);

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-6xl pb-16">
        <a className="text-sm text-muted transition duration-200 hover:text-foreground" href="/curriculum">
          Curriculum
        </a>
        <header className="mt-4 grid gap-6 rounded-3xl bg-surface p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-center">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">Module {String(index + 1).padStart(2, "0")}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">{detail.title}</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-foreground/90">{detail.description}</p>
            <dl className="mt-6 flex gap-8">
              <div className="flex flex-col">
                <dt className="text-xs text-muted">Lessons</dt>
                <dd className="order-first text-2xl font-semibold tabular-nums">{detail.lessons.length}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs text-muted">Topics</dt>
                <dd className="order-first text-2xl font-semibold tabular-nums">{topicCount}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs text-muted">Minutes</dt>
                <dd className="order-first text-2xl font-semibold tabular-nums">{minutes}</dd>
              </div>
            </dl>
          </div>
          <div aria-hidden="true" className="aspect-[16/10] overflow-hidden rounded-2xl bg-background">
            <div className="h-full w-full px-3 py-2">
              <SvgHtml html={MODULE_ARTS[index % MODULE_ARTS.length]} />
            </div>
          </div>
        </header>
        <section aria-labelledby="lessons-title" className="mt-10">
          <h2 id="lessons-title" className="text-base font-semibold tracking-tight">
            Lessons
          </h2>
          <ol className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {detail.lessons.map((l, i) => {
              const d = lessonDetails[i];
              const first = d.topics[0];
              return (
                <li key={l.slug}>
                  <a
                    className="group flex h-full flex-col rounded-3xl bg-surface p-3 transition duration-200 hover:bg-foreground/10"
                    href={`/learn/${module}/${l.slug}/${first.slug}`}
                  >
                    <span aria-hidden="true" className="aspect-[16/10] overflow-hidden rounded-2xl bg-background">
                      <div className="h-full w-full px-2 py-1">
                        <SvgHtml html={(LESSON_ARTS[module] ?? [])[i] ?? MODULE_ARTS[index % MODULE_ARTS.length]} />
                      </div>
                    </span>
                    <span className="flex flex-1 flex-col px-2 pb-2 pt-4">
                      <span className="flex min-h-6 items-center justify-between gap-2 font-mono text-xs text-muted">
                        Lesson {i + 1}
                      </span>
                      <span className="mt-1 text-base font-semibold leading-snug">{l.title}</span>
                      <span className="mt-auto pt-3 text-xs text-muted">
                        {l.durationMin} min · {d.topics.length} topics · <span className="capitalize">{l.level}</span>
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
        <section
          aria-labelledby="interview-title"
          className="mt-10 flex flex-col gap-5 rounded-3xl bg-surface p-6 sm:flex-row sm:items-center sm:p-8"
        >
          <div className="min-w-0 flex-1">
            <h2 id="interview-title" className="text-base font-semibold tracking-tight">
              Interview prep
            </h2>
            <p className="mt-1 text-sm text-muted">{questionCount} questions on this module&apos;s topics.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {groupTopics.map((t) => (
                <li key={t.slug}>
                  <a
                    className="flex h-8 items-center rounded-full bg-surface-2 px-3 text-sm transition duration-200 hover:bg-foreground/10"
                    href={`/interview/topic/${t.slug}`}
                  >
                    {t.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <a
            className="flex h-11 shrink-0 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition duration-200 hover:opacity-90"
            href="/interview"
          >
            Practise these
          </a>
        </section>
      </div>
    </main>
  );
}
