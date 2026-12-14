import type { MetadataRoute } from "next";
import {
  backendGet,
  type CourseModule,
  type GlossaryEntrySummary,
  type InterviewCompanySummary,
  type InterviewTopicDetail,
  type InterviewTopicSummary,
  type LessonDetail,
  type ModuleDetail,
} from "@/lib/backend";

const SITE = "https://llmdojo.dev";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [modules, topics, companies, glossary] = await Promise.all([
    backendGet<CourseModule[]>("/api/learn/modules"),
    backendGet<InterviewTopicSummary[]>("/api/interview/topics"),
    backendGet<InterviewCompanySummary[]>("/api/interview/companies"),
    backendGet<GlossaryEntrySummary[]>("/api/glossary"),
  ]);
  const sortedModules = [...modules].sort((a, b) => a.sortOrder - b.sortOrder);
  const moduleDetails = await Promise.all(
    sortedModules.map((m) => backendGet<ModuleDetail>(`/api/learn/modules/${m.slug}`)),
  );
  const lessonDetails = await Promise.all(
    moduleDetails.flatMap((d) =>
      d.lessons.map(async (l) => ({
        module: d.slug,
        lesson: l.slug,
        detail: await backendGet<LessonDetail>(`/api/learn/modules/${d.slug}/lessons/${l.slug}`),
      })),
    ),
  );
  const topicDetails = await Promise.all(
    topics.map((t) => backendGet<InterviewTopicDetail>(`/api/interview/topics/${t.slug}`)),
  );

  const lastModified = new Date().toISOString();
  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${SITE}${path}`,
    lastModified,
    priority,
  });

  const urls: MetadataRoute.Sitemap = [
    entry("/", 1),
    entry("/curriculum", 0.8),
    entry("/playground", 0.8),
    entry("/playground/gpt2", 0.8),
    entry("/interview", 0.9),
    entry("/interview/companies", 0.9),
  ];
  for (const c of companies) urls.push(entry(`/interview/companies/${c.slug}`, 0.9));
  for (const t of topics) urls.push(entry(`/interview/topic/${t.slug}`, 0.9));
  for (const td of topicDetails)
    for (const q of td.questions) urls.push(entry(`/interview/q/${q.slug}`, 0.8));
  for (const m of sortedModules) urls.push(entry(`/learn/${m.slug}`, 0.7));
  for (const d of moduleDetails)
    for (const l of d.lessons) urls.push(entry(`/learn/${d.slug}/${l.slug}`, 0.6));
  for (const ld of lessonDetails)
    for (const t of ld.detail.topics)
      urls.push(entry(`/learn/${ld.module}/${ld.lesson}/${t.slug}`, 0.6));
  urls.push(entry("/glossary", 0.5));
  for (const e of glossary) urls.push(entry(`/glossary/${e.slug}`, 0.5));

  return urls;
}
