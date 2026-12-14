"use client";

import { useEffect, useState } from "react";
import { apiFetch, MemberOnlyError } from "@/lib/api-client";
import SignInPrompt from "@/components/sign-in-prompt";

type ProgressRow = {
  id: number;
  entityType: string;
  entityId: number;
  status: string;
  updatedAt: string;
};

const TYPE_LABEL: Record<string, string> = {
  lesson_topic: "Topic",
  interview_question: "Interview question",
  glossary: "Term",
};

export default function ProgressView() {
  const [state, setState] = useState<"loading" | "locked" | "done">("loading");
  const [rows, setRows] = useState<ProgressRow[]>([]);

  useEffect(() => {
    apiFetch<ProgressRow[]>("/me/progress")
      .then((r) => {
        setRows(r);
        setState("done");
      })
      .catch((e) => {
        setState(e instanceof MemberOnlyError ? "locked" : "done");
      });
  }, []);

  if (state === "locked") {
    return (
      <SignInPrompt
        title="Sign in to view"
        text="Sign in and this page lists everything you've marked: topics finished, questions reviewed, terms learned."
        next="/progress"
      />
    );
  }
  if (state === "loading") {
    return <p className="mt-6 text-sm text-muted">Loading…</p>;
  }
  if (rows.length === 0) {
    return (
      <p className="mt-6 text-sm leading-6 text-muted">
        Nothing marked yet. As you finish topics and review questions, they&#39;ll show up here.
      </p>
    );
  }
  return (
    <ul className="mt-6 divide-y divide-border rounded-3xl bg-surface px-2">
      {rows.map((r) => (
        <li
          key={r.id}
          className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
        >
          <span className="min-w-0 truncate">
            {TYPE_LABEL[r.entityType] ?? r.entityType} #{r.entityId}
          </span>
          <span className="shrink-0 font-mono text-xs text-muted">
            {r.status.replace("_", " ")}
          </span>
        </li>
      ))}
    </ul>
  );
}
