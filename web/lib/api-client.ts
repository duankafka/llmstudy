/** Client-safe API layer: no next/headers imports, usable in "use client" components. */

/** 401 → member-only content (backend message: "请登录后查看") */
export class MemberOnlyError extends Error {
  constructor() {
    super("请登录后查看");
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: number,
    message: string,
  ) {
    super(message);
  }
}

type ApiEnvelope<T> = { code: number; message: string; data: T };

export async function unwrap<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (res.status === 401) throw new MemberOnlyError();
  if (!res.ok || !json || json.code !== 0) {
    throw new ApiError(res.status, json?.code ?? 0, json?.message ?? `HTTP ${res.status}`);
  }
  return json.data;
}

/** Client-side request through the same-origin rewrite (/api → backend). */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
  });
  return unwrap<T>(res);
}

// ---------- API shapes ----------

export type CourseModule = {
  id: number;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  status: string;
};

export type LessonSummary = {
  id: number;
  slug: string;
  title: string;
  blurb: string;
  level: string;
  durationMin: number;
  sortOrder: number;
};

export type ModuleDetail = {
  id: number;
  slug: string;
  title: string;
  description: string;
  status: string;
  lessons: LessonSummary[];
};

export type TopicSummary = { id: number; slug: string; title: string; sortOrder: number };

export type LessonDetail = {
  id: number;
  slug: string;
  title: string;
  blurb: string;
  abilities: string[];
  sourcesMd: string | null;
  level: string;
  durationMin: number;
  topics: TopicSummary[];
};

export type LessonTopicDetail = {
  id: number;
  lessonId: number;
  slug: string;
  title: string;
  bodyMd: string;
  sortOrder: number;
  status: string;
  visibility: string;
};

export type InterviewTopicSummary = {
  id: number;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  lessonId: number | null;
  lessonSlug: string | null;
  moduleSlug: string | null;
  shortLabel: string | null;
  companyPhrase: string | null;
};

export type InterviewQuestionSummary = {
  id: number;
  slug: string;
  title: string;
  level: string;
  source: string | null;
  sortOrder: number;
  topicId: number;
};

export type InterviewTopicDetail = {
  id: number;
  slug: string;
  title: string;
  description: string;
  lessonId: number | null;
  lessonSlug: string | null;
  moduleSlug: string | null;
  shortLabel: string | null;
  companyPhrase: string | null;
  questions: InterviewQuestionSummary[];
};

export type InterviewQuestionDetail = {
  id: number;
  slug: string;
  title: string;
  blurb: string;
  bodyMd: string;
  topicId: number;
  level: string;
  source: string | null;
  sortOrder: number;
  metaJson: { updated_at?: string; collected?: string } | null;
  related: { kind: string; slug: string }[];
};

export type InterviewCompanyTopicChip = {
  slug: string;
  shortLabel: string | null;
};

export type InterviewCompanySummary = {
  id: number;
  slug: string;
  name: string;
  description: string;
  logoUrl: string;
  questionCount: number;
  sortOrder: number;
  category: string | null;
  topics: InterviewCompanyTopicChip[];
};

export type InterviewCompanyTopicDetail = {
  id: number;
  slug: string;
  title: string;
  shortLabel: string | null;
  companyPhrase: string | null;
  sortOrder: number;
  questions: InterviewQuestionSummary[];
};

export type InterviewCompanyDetail = {
  id: number;
  slug: string;
  name: string;
  description: string;
  logoUrl: string;
  questionCount: number;
  category: string | null;
  topics: InterviewCompanyTopicDetail[];
};

export type InterviewStats = {
  questionCount: number;
};

export type LearnStats = {
  lessonCount: number;
  topicCount: number;
};

export type GlossaryTaughtAt = {
  module: string;
  lesson: string;
  topic: string;
};

export type GlossaryEntrySummary = {
  id: number;
  slug: string;
  term: string;
  blurb: string;
  tags: string[];
  sortOrder: number;
  taughtAt: GlossaryTaughtAt | null;
};

export type GlossaryQuestionSummary = {
  id: number;
  slug: string;
  title: string;
  level: string;
  blurb: string;
  sortOrder: number;
};

export type GlossaryRelatedTerm = { slug: string; term: string };

export type GlossaryEntryDetail = {
  id: number;
  slug: string;
  term: string;
  blurb: string;
  tags: string[];
  sortOrder: number;
  taughtAt: GlossaryTaughtAt | null;
  alias: string | null;
  moduleTitle: string | null;
  lessonTitle: string | null;
  topicTitle: string | null;
  questions: GlossaryQuestionSummary[];
  relatedTerms: GlossaryRelatedTerm[];
};

export type PageData = {
  id: number;
  slug: string;
  title: string;
  bodyMd: string;
};

export type MeView = {
  id: number;
  email: string;
  displayName: string;
  avatarUrl: string | null;
};
