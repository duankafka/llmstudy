import {
  backendGet,
  type CourseModule,
  type InterviewCompanySummary,
  type InterviewTopicDetail,
  type InterviewTopicSummary,
  type LessonDetail,
  type ModuleDetail,
} from "@/lib/backend";
import { buildInterviewModules } from "@/lib/interview-modules";
import { ART_EMBEDDINGS, ART_GPT2, ART_HERO_XOR, ART_TOKENIZATION, SvgHtml } from "@/components/art";
import { IconChevronRight, IconLock } from "@/components/icons";

export const instant = false;

const HERO_LOGOS = ["openai", "anthropic", "google", "meta", "nvidia", "perplexity"];

const LESSON_THUMBS: Record<string, string> = {
  "how-networks-learn": ART_HERO_XOR,
  tokenization: ART_TOKENIZATION,
  embeddings: ART_EMBEDDINGS,
};

function thumb(slug: string) {
  return LESSON_THUMBS[slug] ?? ART_HERO_XOR;
}

export default async function Home() {
  const [modules, companies, topics] = await Promise.all([
    backendGet<CourseModule[]>("/api/learn/modules"),
    backendGet<InterviewCompanySummary[]>("/api/interview/companies"),
    backendGet<InterviewTopicSummary[]>("/api/interview/topics"),
  ]);
  const sortedModules = [...modules].sort((a, b) => a.sortOrder - b.sortOrder);
  const [moduleDetails, topicDetails] = await Promise.all([
    Promise.all(sortedModules.map((m) => backendGet<ModuleDetail>(`/api/learn/modules/${m.slug}`))),
    Promise.all(topics.map((t) => backendGet<InterviewTopicDetail>(`/api/interview/topics/${t.slug}`))),
  ]);

  const totalLessons = moduleDetails.reduce((n, m) => n + m.lessons.length, 0);
  const totalQuestions = topicDetails.reduce((n, t) => n + t.questions.length, 0);

  const levelCounts: Record<string, number> = { junior: 0, mid: 0, senior: 0 };
  const perTopicCounts = new Map<number, number>();
  for (const t of topicDetails) {
    perTopicCounts.set(t.id, t.questions.length);
    for (const q of t.questions) {
      const lv = q.level.toLowerCase() === "mid-level" ? "mid" : q.level.toLowerCase();
      if (lv in levelCounts) levelCounts[lv]++;
    }
  }
  const interviewGroups = buildInterviewModules(
    topics,
    Object.fromEntries(modules.map((m) => [m.slug, m.title])),
  );
  const groupCounts = interviewGroups.map((g) =>
    g.topicSlugs.reduce((n, slug) => {
      const t = topics.find((x) => x.slug === slug);
      return n + (t ? perTopicCounts.get(t.id) ?? 0 : 0);
    }, 0),
  );

  const first = moduleDetails[0];
  const firstLesson = first.lessons[0];
  const firstThree = first.lessons.slice(0, 3);
  const firstLessonDetails = await Promise.all(
    first.lessons.map((l) => backendGet<LessonDetail>(`/api/learn/modules/${first.slug}/lessons/${l.slug}`)),
  );
  const bySlug = new Map(firstLessonDetails.map((d) => [d.slug, d]));
  const moduleTopicCount = firstLessonDetails.reduce((n, d) => n + d.topics.length, 0);
  const start = bySlug.get(firstLesson.slug)!;
  const startTopic = start.topics[0];

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="flex flex-col gap-4 lg:col-span-8 lg:gap-6">
          <section aria-labelledby="hello" className="flex flex-1 flex-col rounded-3xl bg-surface p-5 sm:p-6">
            <div>
              <p className="text-sm font-medium text-accent">Free, no paywall</p>
              <h1
                id="hello"
                className="mt-2 max-w-xl text-[2rem] font-semibold leading-tight tracking-tight text-balance sm:text-[2.5rem]"
              >
                Get ready for AI engineering interviews
              </h1>
              <p className="mt-3 max-w-xl text-base leading-7 text-muted text-pretty">
                {totalQuestions} interview questions with model answers, {totalLessons} lessons, and labs that run in
                your browser: train a neural network, or prompt GPT-2 and watch it pick each token.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a
                  className="flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition duration-200 hover:opacity-90"
                  href="/interview"
                >
                  Practise questions
                </a>
                <a
                  className="flex h-10 items-center rounded-full bg-surface-2 px-5 text-sm transition duration-200 hover:bg-border"
                  href="/curriculum"
                >
                  Browse the curriculum
                </a>
                <a
                  className="flex h-10 items-center rounded-full bg-surface-2 px-5 text-sm transition duration-200 hover:bg-border"
                  href="/playground/gpt2"
                >
                  Try GPT-2
                </a>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-sm text-muted">Questions reported at</span>
                <ul className="flex items-center gap-1.5">
                  {HERO_LOGOS.map((slug) => (
                    <li key={slug}>
                      <a
                        title={slug[0].toUpperCase() + slug.slice(1)}
                        className="block rounded-xl transition duration-200 hover:-translate-y-0.5"
                        href={`/interview/companies/${slug}`}
                      >
                        <span
                          aria-hidden="true"
                          className="grid shrink-0 place-items-center rounded-xl bg-white ring-1 ring-border size-9"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/logos/${slug}.svg`} alt="" className="size-3/5 object-contain" />
                        </span>
                        <span className="sr-only">{slug[0].toUpperCase() + slug.slice(1)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <a
                  className="text-sm font-medium underline-offset-4 transition duration-200 hover:underline"
                  href="/interview/companies"
                >
                  and {companies.length - HERO_LOGOS.length} more
                </a>
              </div>
            </div>
            <div className="mt-6 grid flex-1 gap-5 rounded-2xl bg-surface-2 p-5 sm:grid-cols-[minmax(0,1fr)_17rem] sm:items-center">
              <div className="min-w-0">
                <p className="text-xs font-medium text-accent">
                  Start here · Module {String(sortedModules[0].sortOrder).padStart(2, "0")}
                </p>
                <h2 className="mt-1 text-xl font-semibold leading-snug tracking-tight">{firstLesson.title.split(":")[0]}</h2>
                <p className="mt-1 truncate text-sm text-muted">
                  Topic 1: {startTopic.title}
                </p>
                <div className="mt-5">
                  <div aria-hidden="true" className="flex gap-1">
                    {Array.from({ length: start.topics.length }).map((_, i) => (
                      <span key={i} className="h-1.5 flex-1 rounded-full bg-border"></span>
                    ))}
                  </div>
                  <p className="mt-2 font-mono text-xs text-muted">
                    0 of {start.topics.length} topics · {start.durationMin} min
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <a
                    className="transition duration-200 flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background hover:opacity-90"
                    href={`/learn/${first.slug}/${firstLesson.slug}/${startTopic.slug}`}
                  >
                    Start lesson
                  </a>
                  <a
                    className="transition duration-200 flex h-10 items-center rounded-full bg-surface px-5 text-sm hover:bg-border"
                    href={`/learn/${first.slug}/${firstLesson.slug}`}
                  >
                    Outline
                  </a>
                </div>
              </div>
              <div aria-hidden="true" className="hidden aspect-[16/10] overflow-hidden rounded-2xl bg-background sm:block">
                <div className="h-full w-full px-2 py-1">
                  <SvgHtml html={ART_HERO_XOR} />
                </div>
              </div>
            </div>
          </section>
          <section aria-labelledby="current-module" className="flex flex-col rounded-3xl bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-accent">Module {String(sortedModules[0].sortOrder).padStart(2, "0")}</p>
                <h2 id="current-module" className="mt-1 text-base font-semibold">
                  {first.title}
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  0 of {first.lessons.length} lessons started · {moduleTopicCount} topics
                </p>
              </div>
              <a
                className="transition duration-200 flex h-10 items-center rounded-full bg-surface-2 px-5 text-sm hover:bg-border"
                href={`/learn/${first.slug}`}
              >
                View module
              </a>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {firstThree.map((l) => {
                const d = bySlug.get(l.slug)!;
                const t0 = d.topics[0];
                return (
                  <a
                    key={l.slug}
                    className="group flex gap-3 rounded-2xl bg-surface-2 p-3 transition hover:bg-border/70 sm:flex-col sm:gap-0"
                    href={`/learn/${first.slug}/${l.slug}/${t0.slug}`}
                  >
                    <div
                      aria-hidden="true"
                      className="aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl bg-background sm:aspect-[16/10] sm:w-auto"
                    >
                      <div className="h-full w-full px-2 py-1">
                        <SvgHtml html={thumb(l.slug)} />
                      </div>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col py-1 sm:px-1 sm:pb-1 sm:pt-3">
                      <p className="line-clamp-2 text-sm font-semibold leading-snug">{l.title.split(":")[0]}</p>
                      <p className="mt-1 text-xs text-muted">
                        {l.durationMin} min · <span className="capitalize">{l.level}</span>
                      </p>
                      <div className="mt-auto pt-3 sm:pt-4">
                        <div className="flex items-center gap-3">
                          <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                            <div className="h-full rounded-full bg-accent" style={{ width: "0%" }}></div>
                          </div>
                          <span className="font-mono text-xs text-muted">0/{d.topics.length}</span>
                        </div>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        </div>
        <div className="flex flex-col gap-4 lg:col-span-4 lg:gap-6">
          <section aria-labelledby="week" className="rounded-3xl bg-surface p-5 sm:p-6">
            <div className="flex h-full flex-col">
              <p className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <IconLock className="size-4 text-muted" />
                Review
              </p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Sign in free and the quick checks you miss come back on the right day: after 1 day, then 3, then 7,
                until they stick. Everything else here stays free without an account.
              </p>
              <a
                className="mt-4 flex h-10 w-fit items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition duration-200 hover:opacity-90"
                href="/sign-in?next=%2Fprogress%23review"
              >
                Sign in free
              </a>
            </div>
          </section>
          <section aria-labelledby="playground" className="flex flex-col gap-4 rounded-3xl bg-surface p-5 sm:p-6">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <SvgHtml html={ART_GPT2} />
              <div className="min-w-0">
                <h2 id="playground" className="text-base font-semibold">
                  Playground
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Train a neural network or prompt GPT-2, live in your browser, no code.
                </p>
              </div>
            </div>
            <a
              className="flex h-10 shrink-0 items-center justify-center rounded-full bg-surface-2 px-5 text-sm transition duration-200 hover:bg-border"
              href="/playground"
            >
              Open the playground
            </a>
          </section>
          <section aria-labelledby="interview" className="flex-1 rounded-3xl bg-surface p-5 sm:p-6">
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between gap-3">
                <h2 id="interview" className="text-base font-semibold">
                  Interview prep
                </h2>
                <span className="text-xs text-muted">{interviewGroups.length} sections</span>
              </div>
              <p className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-semibold tracking-tight tabular-nums">{totalQuestions}</span>
                <span className="text-sm text-muted">questions to practise</span>
              </p>
              <p className="mt-1 text-xs text-muted">
                {levelCounts.junior} junior · {levelCounts.mid} mid · {levelCounts.senior} senior
              </p>
              <ul className="mb-4 mt-3 divide-y divide-border">
                {interviewGroups.slice(0, 3).map((g, i) => (
                  <li key={g.anchor}>
                    <a
                      className="transition duration-200 -mx-2 flex items-center gap-3 rounded-xl px-2 py-3.5 hover:bg-surface-2"
                      href={`/interview#${g.anchor}`}
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{g.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted">{groupCounts[i]} questions</span>
                      <IconChevronRight className="size-4 shrink-0 text-muted" />
                    </a>
                  </li>
                ))}
              </ul>
              <a
                className="mt-auto flex h-10 items-center justify-center rounded-full bg-surface-2 px-5 text-sm transition duration-200 hover:bg-border"
                href="/interview"
              >
                Practise all {totalQuestions} questions
              </a>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
