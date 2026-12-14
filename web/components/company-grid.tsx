"use client";

import { useState } from "react";
import type { InterviewCompanySummary } from "@/lib/backend";

export type CompanyGridItem = InterviewCompanySummary & {
  type: string;
  chips: string[];
};

export default function CompanyGrid({ companies }: { companies: CompanyGridItem[] }) {
  const [type, setType] = useState("all");
  const visible = companies.filter((c) => type === "all" || c.type === type);
  const typeCounts: Record<string, number> = { "AI lab": 0, "Big tech": 0, "AI startup": 0 };
  for (const c of companies) typeCounts[c.type]++;

  return (
    <>
      <div className="mt-6 flex gap-1.5 overflow-x-auto" role="group" aria-label="Company type">
        {[
          { key: "all", label: "All", count: companies.length },
          { key: "AI lab", label: "AI lab", count: typeCounts["AI lab"] },
          { key: "Big tech", label: "Big tech", count: typeCounts["Big tech"] },
          { key: "AI startup", label: "AI startup", count: typeCounts["AI startup"] },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={type === f.key}
            className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm transition duration-200 ${
              type === f.key
                ? "bg-foreground/10 font-medium text-foreground"
                : "text-muted hover:bg-foreground/5 hover:text-foreground"
            }`}
            onClick={() => setType(f.key)}
          >
            {f.label}
            <span className="tabular-nums">{f.count}</span>
          </button>
        ))}
      </div>
      <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        {visible.map((c) => (
          <li key={c.slug}>
            <a
              className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-5 transition duration-200 hover:border-foreground/20"
              href={`/interview/companies/${c.slug}`}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid shrink-0 place-items-center rounded-xl bg-white ring-1 ring-border size-10"
                >
                  <img src={c.logoUrl} alt="" className="size-3/5 object-contain" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold">{c.name}</p>
                  <p className="truncate text-xs text-muted">
                    {c.type} · {c.questionCount} {c.questionCount === 1 ? "question" : "questions"}
                  </p>
                </div>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="ml-auto size-4 shrink-0 text-muted transition duration-200 group-hover:translate-x-0.5 group-hover:text-foreground"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 10h12M11 5l5 5-5 5"></path>
                </svg>
              </div>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                {c.chips.map((ch) => (
                  <span
                    key={ch}
                    className="rounded-full bg-foreground/5 px-2.5 py-1 text-xs text-muted"
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
