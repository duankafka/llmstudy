import type { Metadata } from "next";
import {
  backendGet,
  type CourseModule,
  type InterviewCompanySummary,
  type InterviewQuestionDetail,
  type InterviewTopicDetail,
  type InterviewTopicSummary,
  type PageData,
} from "@/lib/backend";
import { buildInterviewModules, topicLessonPath } from "@/lib/interview-modules";
import InterviewIndex, { type InterviewIndexTopic } from "@/components/interview-index";

export const instant = false;

export const metadata: Metadata = {
  title: "AI Engineer & ML Engineer Interview Questions with Answers · LLM Dojo",
  description:
    "AI and ML engineer interview questions with model answers: transformers, KV cache, sampling, RAG, fine-tuning, agents, inference and evals.",
};

export default async function Interview() {
  const [topics, page, companies, modules] = await Promise.all([
    backendGet<InterviewTopicSummary[]>("/api/interview/topics"),
    backendGet<PageData>("/api/pages/interview"),
    backendGet<InterviewCompanySummary[]>("/api/interview/companies"),
    backendGet<CourseModule[]>("/api/learn/modules"),
  ]);
  const sortedTopics = [...topics].sort((a, b) => a.sortOrder - b.sortOrder);
  const topicDetails = await Promise.all(
    sortedTopics.map((t) => backendGet<InterviewTopicDetail>(`/api/interview/topics/${t.slug}`)),
  );
  const questionDetails = await Promise.all(
    topicDetails.flatMap((td) =>
      td.questions.map((q) => backendGet<InterviewQuestionDetail>(`/api/interview/questions/${q.slug}`)),
    ),
  );

  const groups = buildInterviewModules(
    topics,
    Object.fromEntries(modules.map((m) => [m.slug, m.title])),
  );

  const data: InterviewIndexTopic[] = topicDetails.map((td) => ({
    slug: td.slug,
    title: td.title,
    lessonPath: topicLessonPath(td),
    questions: td.questions
      .map((q) => questionDetails.find((qd) => qd.slug === q.slug)!)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((qd) => ({
        slug: qd.slug,
        title: qd.title,
        level: qd.level,
        source: qd.source,
        bodyMd: qd.bodyMd,
        sortOrder: qd.sortOrder,
      })),
  }));

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <InterviewIndex topics={data} groups={groups} intro={page.bodyMd} companyCount={companies.length} />
    </main>
  );
}
