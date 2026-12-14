"use client";

import { useState } from "react";
import type { InterviewQuestionDetail } from "@/lib/backend";
import { Markdown } from "@/lib/md";

const LEVEL_DOT: Record<string, string> = {
  junior: "bg-[var(--ink-mint)]",
  "mid-level": "bg-[var(--ink-amber)]",
  senior: "bg-[var(--ink-coral)]",
};

function levelLabel(level: string) {
  return level === "mid-level" ? "Mid" : level[0].toUpperCase() + level.slice(1);
}

export default function QuestionCard({
  q,
  qn,
  sourceLine,
}: {
  q: InterviewQuestionDetail;
  qn: number;
  sourceLine?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const id = `qa-${q.slug}`;

  return (
    <div className="mt-3">
      <section
        aria-label={`${levelLabel(q.level)} interview question`}
        className="rounded-2xl border bg-surface transition duration-200 [contain-intrinsic-size:auto_8.5rem] [content-visibility:auto] border-border hover:border-foreground/20"
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          className="group flex w-full items-start gap-4 p-5 text-left"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="mt-0.5 w-7 shrink-0 font-mono text-sm text-muted">Q{qn}</span>
          <span className="flex-1">
            <span className="flex items-center gap-2 text-xs font-medium text-muted">
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${LEVEL_DOT[q.level] ?? ""}`}
              ></span>
              {levelLabel(q.level)}
              {sourceLine && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{sourceLine}</span>
                </>
              )}
            </span>
            <span className="mt-1.5 block text-base font-medium leading-7">{q.title}</span>
          </span>
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground/5 text-muted transition duration-200 group-hover:text-foreground"
          >
            <svg
              viewBox="0 0 20 20"
              className={`size-4 transition duration-200 ${open ? "rotate-180" : ""}`}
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
          id={id}
          hidden={!open}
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
}
