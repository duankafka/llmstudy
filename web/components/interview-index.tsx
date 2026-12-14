"use client";

import { useState } from "react";
import type { InterviewModuleGroup } from "@/lib/interview-modules";
import { INTERVIEW_ARTS } from "@/lib/interview-arts";
import { Markdown } from "@/lib/md";
import { SvgHtml } from "@/components/art";

export type InterviewIndexQuestion = {
  slug: string;
  title: string;
  level: string;
  source: string | null;
  bodyMd: string;
  sortOrder: number;
};

export type InterviewIndexTopic = {
  slug: string;
  title: string;
  lessonPath: string | null;
  questions: InterviewIndexQuestion[];
};

const LEVEL_DOT: Record<string, string> = {
  junior: "bg-[var(--ink-mint)]",
  "mid-level": "bg-[var(--ink-amber)]",
  senior: "bg-[var(--ink-coral)]",
};

function levelLabel(level: string) {
  return level === "mid-level" ? "Mid" : level[0].toUpperCase() + level.slice(1);
}

export default function InterviewIndex({
  topics,
  groups,
  intro,
  companyCount,
}: {
  topics: InterviewIndexTopic[];
  groups: InterviewModuleGroup[];
  intro: string;
  companyCount: number;
}) {
  const totalQuestions = topics.reduce((n, t) => n + t.questions.length, 0);
  const [topic, setTopic] = useState(topics[0]?.slug ?? "");
  const [level, setLevel] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());

  const active = topics.find((t) => t.slug === topic) ?? topics[0];
  const visible = active
    ? active.questions.filter((q) => {
        if (level === "candidates" && q.source !== "candidates") return false;
        if (level !== "all" && level !== "candidates" && q.level !== level) return false;
        if (query) {
          const ql = query.toLowerCase();
          if (!q.title.toLowerCase().includes(ql) && !q.bodyMd.toLowerCase().includes(ql)) return false;
        }
        return true;
      })
    : [];

  const counts = { junior: 0, mid: 0, senior: 0 };
  for (const q of active?.questions ?? []) {
    if (q.level === "junior") counts.junior++;
    else if (q.level === "mid-level") counts.mid++;
    else if (q.level === "senior") counts.senior++;
  }
  const total = (active?.questions ?? []).length;

  function randomQuestion() {
    if (visible.length === 0) return;
    const pick = visible[Math.floor(Math.random() * visible.length)];
    window.location.href = `/interview/q/${pick.slug}`;
  }

  function toggle(slug: string) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  const searchIcon = (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <circle cx="9" cy="9" r="5.5"></circle>
      <path d="m13.5 13.5 3.5 3.5"></path>
    </svg>
  );

  return (
    <div className="grid w-full grid-cols-1 gap-x-10 pb-16 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,44rem)_minmax(15rem,1fr)]">
      <aside aria-label="Topics" className="hidden lg:block">
        <nav className="sticky top-[5.25rem] max-h-[calc(100dvh-6.5rem)] overflow-y-auto">
          {groups.map((g, gi) => (
            <div key={g.anchor} className={gi === 0 ? "" : "mt-6"}>
              <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">{g.name}</p>
              {g.topicSlugs.map((slug) => {
                const t = topics.find((x) => x.slug === slug);
                if (!t) return null;
                const selected = t.slug === active?.slug;
                return (
                  <button
                    key={slug}
                    type="button"
                    aria-pressed={selected}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm transition duration-200 ${
                      selected
                        ? "bg-foreground/10 font-medium text-foreground"
                        : "text-muted hover:bg-foreground/5 hover:text-foreground"
                    }`}
                    onClick={() => setTopic(slug)}
                  >
                    <span className="flex-1 truncate text-left">{t.title}</span>
                    <span className="tabular-nums">{t.questions.length}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 scroll-mt-20">
        <header>
          <h1 className="text-3xl font-semibold tracking-tight">Interview prep</h1>
          <p className="mt-2 text-base text-muted">{intro}</p>
          <nav aria-label="Interview prep" className="mt-5 flex gap-1.5">
            <a
              aria-current="page"
              className="flex h-10 items-center gap-2 rounded-full px-4 text-sm transition duration-200 bg-foreground/10 font-medium text-foreground"
              href="/interview"
            >
              Questions <span className="tabular-nums">{totalQuestions}</span>
            </a>
            <a
              className="flex h-10 items-center gap-2 rounded-full px-4 text-sm transition duration-200 text-muted hover:bg-foreground/5 hover:text-foreground"
              href="/interview/companies"
            >
              Companies <span className="tabular-nums">{companyCount}</span>
            </a>
          </nav>
        </header>
        <div className="sticky top-[4.25rem] z-20 -mx-2 mt-6 bg-surface-2 px-2 py-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
            <label className="relative w-full">
              <span className="sr-only">Search questions and answers</span>
              {searchIcon}
              <input
                type="search"
                placeholder="Search, e.g. KV cache"
                className="h-11 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-base outline-none transition duration-200 placeholder:text-muted focus:border-accent"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="order-last ml-auto h-9 xl:hidden shrink-0 rounded-full px-3 text-sm font-medium text-muted transition duration-200 hover:bg-foreground/5 hover:text-foreground disabled:opacity-50"
              onClick={randomQuestion}
            >
              Random question
            </button>
            <div className="flex w-full gap-1.5 overflow-x-auto sm:w-auto" role="group" aria-label="Level">
              {[
                { key: "all", label: "All levels", dot: null },
                { key: "junior", label: "Junior", dot: LEVEL_DOT.junior },
                { key: "mid", label: "Mid", dot: LEVEL_DOT["mid-level"] },
                { key: "senior", label: "Senior", dot: LEVEL_DOT.senior },
                { key: "candidates", label: "Asked by candidates", dot: null },
              ].map((l) => (
                <button
                  key={l.key}
                  type="button"
                  aria-pressed={level === l.key}
                  className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm transition duration-200 ${
                    level === l.key
                      ? "bg-foreground/10 font-medium text-foreground"
                      : "text-muted hover:bg-foreground/5 hover:text-foreground"
                  }`}
                  onClick={() => setLevel(l.key)}
                >
                  {l.dot && <span aria-hidden="true" className={`size-2 rounded-full ${l.dot}`}></span>}
                  {l.label}
                </button>
              ))}
            </div>
            <div className="relative text-sm min-w-0 flex-1 lg:hidden">
              <label className="sr-only" htmlFor="topic-select">
                Topic
              </label>
              <select
                id="topic-select"
                className="h-10 w-full appearance-none rounded-full border bg-surface pl-4 pr-8 text-left transition duration-200 border-border hover:border-foreground/30"
                value={active?.slug ?? ""}
                onChange={(e) => setTopic(e.target.value)}
              >
                {topics.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title} ({t.questions.length})
                  </option>
                ))}
              </select>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 8 4 4 4-4"></path>
              </svg>
            </div>
          </div>
          <p className="px-2 pt-2 text-xs text-muted sr-only" aria-live="polite">
            {visible.length} questions in {active?.title}
          </p>
        </div>
        <div id="iv">
          {topics.map((t) => {
            const selected = t.slug === active?.slug;
            const lesson = t.lessonPath;
            const art = INTERVIEW_ARTS[t.slug];
            return (
              <section
                key={t.slug}
                id={t.slug}
                data-topic-section="true"
                aria-labelledby={`${t.slug}-title`}
                className="mt-12 scroll-mt-52 first-of-type:mt-6"
                hidden={!selected}
              >
                <div className="flex items-center gap-4">
                  {art && (
                    <div
                      className="visual-grid hidden aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-xl border border-border px-1 sm:block"
                      aria-hidden="true"
                    >
                      <SvgHtml html={art} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 id={`${t.slug}-title`} className="text-xl font-semibold tracking-tight">
                      <a
                        className="underline-offset-4 transition duration-200 hover:underline"
                        href={`/interview/topic/${t.slug}`}
                      >
                        {t.title}
                      </a>
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {t.questions.length} questions
                      {lesson && (
                        <>
                          {" · "}
                          <a
                            className="font-medium text-foreground underline-offset-4 transition duration-200 hover:underline"
                            href={`/learn/${lesson}`}
                          >
                            Read the lesson
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  {t.questions
                    .filter((q) => {
                      if (level === "candidates" && q.source !== "candidates") return false;
                      if (level !== "all" && level !== "candidates" && q.level !== level) return false;
                      if (query) {
                        const ql = query.toLowerCase();
                        if (!q.title.toLowerCase().includes(ql) && !q.bodyMd.toLowerCase().includes(ql))
                          return false;
                      }
                      return true;
                    })
                    .map((q) => {
                      const qn = t.questions.indexOf(q) + 1;
                      const id = `${t.slug}-${qn}`;
                      const expanded = open.has(q.slug);
                      return (
                        <div key={q.slug} data-q="true" id={id} className="mt-3 scroll-mt-52">
                          <section
                            aria-label={`${levelLabel(q.level)} interview question`}
                            className="rounded-2xl border bg-surface transition duration-200 [contain-intrinsic-size:auto_8.5rem] [content-visibility:auto] border-border hover:border-foreground/20"
                          >
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={`${id}-answer`}
                              className="group flex w-full items-start gap-4 p-5 text-left"
                              onClick={() => toggle(q.slug)}
                            >
                              <span className="mt-0.5 w-7 shrink-0 font-mono text-sm text-muted">Q{qn}</span>
                              <span className="flex-1">
                                <span className="flex items-center gap-2 text-xs font-medium text-muted">
                                  <span
                                    aria-hidden="true"
                                    className={`size-2 rounded-full ${LEVEL_DOT[q.level] ?? ""}`}
                                  ></span>
                                  {levelLabel(q.level)}
                                </span>
                                <span className="mt-1.5 block text-base font-medium leading-7">{q.title}</span>
                              </span>
                              <span
                                aria-hidden="true"
                                className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground/5 text-muted transition duration-200 group-hover:text-foreground"
                              >
                                <svg
                                  viewBox="0 0 20 20"
                                  className={`size-4 transition duration-200 ${expanded ? "rotate-180" : ""}`}
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="m5 8 5 5 5-5"></path>
                                </svg>
                              </span>
                            </button>
                            <div
                              id={`${id}-answer`}
                              hidden={!expanded}
                              className="border-t border-border px-5 pb-5 pt-4 sm:pl-16"
                            >
                              <p className="text-xs font-medium uppercase tracking-wider text-muted">Model answer</p>
                              <div className="mt-2 text-[15px] leading-7 text-foreground/90 [&>p:first-child]:mt-0 [&>p]:mt-3 [&_strong]:rounded-sm [&_strong]:bg-[linear-gradient(transparent_55%,color-mix(in_oklab,var(--accent)_28%,transparent)_55%)] [&_strong]:font-semibold [&_strong]:text-foreground">
                                <Markdown md={q.bodyMd} />
                              </div>
                              <a
                                href={`/interview/q/${q.slug}`}
                                className="mt-4 inline-block text-xs font-medium text-muted underline-offset-4 transition duration-200 hover:text-foreground hover:underline"
                              >
                                Link to this question
                              </a>
                            </div>
                          </section>
                        </div>
                      );
                    })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      <aside aria-label="Practice" className="hidden xl:block">
        <div className="sticky top-[5.25rem] rounded-3xl bg-surface p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Practice</p>
          <p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">{visible.length}</p>
          <p className="text-sm text-muted">questions showing</p>
          <ul className="mt-5 space-y-2.5">
            {[
              { label: "Junior", count: counts.junior, color: "bg-[var(--ink-mint)]" },
              { label: "Mid", count: counts.mid, color: "bg-[var(--ink-amber)]" },
              { label: "Senior", count: counts.senior, color: "bg-[var(--ink-coral)]" },
            ].map((row) => (
              <li key={row.label} className="text-sm">
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className={`size-2 rounded-full ${row.color}`}></span>
                  <span className="flex-1">{row.label}</span>
                  <span className="tabular-nums text-muted">{row.count}</span>
                </div>
                <div aria-hidden="true" className="mt-1.5 h-1 overflow-hidden rounded-full bg-foreground/10">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{ width: `${total ? (row.count / total) * 100 : 0}%` }}
                  ></div>
                </div>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-6 flex h-11 w-full items-center justify-center rounded-full bg-foreground text-sm font-medium text-background transition duration-200 hover:opacity-90 disabled:opacity-50"
            onClick={randomQuestion}
          >
            Random question
          </button>
          <p className="mt-4 text-xs leading-5 text-muted">
            Answer out loud in a minute or two, then open the model answer and compare.
          </p>
        </div>
      </aside>
    </div>
  );
}
