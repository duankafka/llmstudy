import type { InterviewTopicSummary } from "@/lib/backend";

export type InterviewModuleGroup = {
  name: string;
  anchor: string;
  moduleSlug: string | null;
  topicSlugs: string[];
};

export const AHEAD_OF_COURSE = "Ahead of the course";

/**
 * Curriculum groups derived from the API: topics carry moduleSlug/lessonSlug,
 * the list is already in curriculum order. Topics without a lesson go last
 * under "Ahead of the course".
 */
export function buildInterviewModules(
  topics: Pick<InterviewTopicSummary, "slug" | "moduleSlug">[],
  moduleTitles: Record<string, string>,
): InterviewModuleGroup[] {
  const groups: InterviewModuleGroup[] = [];
  for (const t of topics) {
    const ms = t.moduleSlug;
    let g = groups.find((x) => x.moduleSlug === ms);
    if (!g) {
      g = {
        name: ms ? (moduleTitles[ms] ?? ms) : AHEAD_OF_COURSE,
        anchor: t.slug,
        moduleSlug: ms,
        topicSlugs: [],
      };
      groups.push(g);
    }
    g.topicSlugs.push(t.slug);
  }
  return groups;
}

/** "/learn/{module}/{lesson}" path for a topic, or null for "Ahead of the course". */
export function topicLessonPath(t: {
  lessonSlug: string | null;
  moduleSlug: string | null;
}): string | null {
  return t.lessonSlug && t.moduleSlug ? `${t.moduleSlug}/${t.lessonSlug}` : null;
}
