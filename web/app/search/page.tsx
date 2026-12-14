"use client";

import { useEffect, useRef, useState } from "react";
import searchIndex from "@/lib/search-index.json";
import { IconSearch } from "@/components/icons";

type SearchEntry = { kind: string; title: string; context: string; href: string };

const SUGGESTIONS = ["KV cache", "temperature", "BPE", "attention head", "hallucination", "cosine similarity"];

export default function SearchPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const q = query.trim().toLowerCase();
  const results: SearchEntry[] = q
    ? (searchIndex as SearchEntry[])
        .filter(
          (e) =>
            e.title.toLowerCase().includes(q) || (e.context ?? "").toLowerCase().includes(q),
        )
        .slice(0, 60)
    : [];

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-3xl pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">Search</h1>
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border bg-surface px-5 shadow-sm">
          <IconSearch className="size-5 shrink-0 text-accent" strokeWidth={1.8} />
          <input
            ref={inputRef}
            placeholder="Search lessons and terms…"
            aria-label="Search"
            aria-controls="search-results"
            className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted focus-visible:outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Try</span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted transition-colors hover:border-accent hover:text-foreground"
              onClick={() => setQuery(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="mt-6">
          {q && (
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted">
              {results.length} result{results.length === 1 ? "" : "s"}
            </p>
          )}
          <ul id="search-results" aria-label="Results">
            {q && results.length === 0 && (
              <li className="rounded-3xl bg-surface px-5 py-8 text-center text-sm text-muted">
                No matches
              </li>
            )}
            {results.map((r) => (
              <li key={r.href + r.title} className="border-b border-border last:border-b-0">
                <a className="flex flex-col gap-0.5 rounded-xl px-3 py-3 transition hover:bg-surface" href={r.href}>
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className="shrink-0 rounded bg-foreground/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted">
                      {r.kind}
                    </span>
                    <span className="truncate">{r.title}</span>
                  </span>
                  {r.context && <span className="line-clamp-1 text-xs text-muted">{r.context}</span>}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
