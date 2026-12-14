import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  backendGet,
  type CourseModule,
  type LessonDetail,
  type ModuleDetail,
} from "@/lib/backend";
import { LESSON_ARTS } from "@/lib/lesson-arts";
import { ART_MOD1, ART_MOD2, ART_MOD3, ART_MOD4, ART_MOD5, ART_MOD6, ART_MOD7, SvgHtml } from "@/components/art";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string; lesson: string }>;
}): Promise<Metadata> {
  const { module, lesson } = await params;
  const detail = await backendGet<LessonDetail>(
    `/api/learn/modules/${module}/lessons/${lesson}`,
  ).catch(() => null);
  if (!detail) return {};
  return {
    title: `${detail.title} · LLM Dojo`,
    description: detail.abilities[0] ?? detail.blurb,
  };
}

const MODULE_ARTS = [ART_MOD1, ART_MOD2, ART_MOD3, ART_MOD4, ART_MOD5, ART_MOD6, ART_MOD7];
const SITE_URL = "https://llmdojo.dev";

type ParsedSource = {
  cite: string;
  citeUrl?: string;
  meta: string;
  body: string;
};

function parseSource(line: string): ParsedSource | null {
  const s = line.replace(/^-\s+/, "").trim();
  if (!s) return null;

  let cite = s;
  let citeUrl: string | undefined;
  let rest = "";
  const citeLink = s.match(/^\[(.+?)\]\((.+?)\)\.\s(.*)$/);
  if (citeLink) {
    cite = citeLink[1];
    citeUrl = citeLink[2];
    rest = citeLink[3];
  } else {
    const dot = s.indexOf(". ");
    if (dot !== -1) {
      cite = s.slice(0, dot);
      rest = s.slice(dot + 2);
    }
  }

  let metaRaw = "";
  let note = "";
  if (rest) {
    const dot = rest.indexOf(". ");
    if (dot !== -1) {
      metaRaw = rest.slice(0, dot);
      note = rest.slice(dot + 2);
    } else {
      metaRaw = rest.replace(/\.$/, "");
    }
  }

  const yearMatch = metaRaw.match(/,\s*(\d{4})$/);
  const year = yearMatch ? yearMatch[1] : null;
  const authors = year ? metaRaw.slice(0, yearMatch!.index) : metaRaw;

  let meta = authors;
  if (authors.includes(", ")) meta = authors.split(", ")[0] + " et al.";
  if (year) meta += `, ${year}`;

  let body = authors;
  body += note ? `. ${note}` : ".";
  if (citeUrl) body += ` [open-source](${citeUrl})`;

  return { cite, citeUrl, meta, body };
}

function splitLines(sourcesMd: string): string[] {
  return sourcesMd
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("- "));
}

export async function generateStaticParams() {
  const modules = await backendGet<CourseModule[]>("/api/learn/modules");
  const details = await Promise.all(
    modules.map((m) => backendGet<ModuleDetail>(`/api/learn/modules/${m.slug}`)),
  );
  return details.flatMap((d) => d.lessons.map((l) => ({ module: d.slug, lesson: l.slug })));
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ module: string; lesson: string }>;
}) {
  const { module, lesson } = await params;
  const [modules, mDetail] = await Promise.all([
    backendGet<CourseModule[]>("/api/learn/modules"),
    backendGet<ModuleDetail>(`/api/learn/modules/${module}`).catch(() => null),
  ]);
  if (!mDetail) notFound();
  const sorted = [...modules].sort((a, b) => a.sortOrder - b.sortOrder);
  const mIndex = sorted.findIndex((m) => m.slug === module);
  const lIndex = mDetail.lessons.findIndex((l) => l.slug === lesson);
  if (lIndex === -1) notFound();

  const detail = await backendGet<LessonDetail>(
    `/api/learn/modules/${module}/lessons/${lesson}`,
  ).catch(() => null);
  if (!detail) notFound();

  const prev = mDetail.lessons[lIndex - 1];
  const next = mDetail.lessons[lIndex + 1];
  const firstTopic = detail.topics[0];
  const sources = splitLines(detail.sourcesMd ?? "").map(parseSource).filter((x) => x !== null);
  const art = (LESSON_ARTS[module] ?? [])[lIndex] ?? MODULE_ARTS[mIndex % MODULE_ARTS.length];
  const url = `${SITE_URL}/learn/${module}/${lesson}`;
  const signInNext = encodeURIComponent(`/learn/${module}/${lesson}`);

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-5xl pb-16">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "LearningResource",
                  name: detail.title,
                  description: detail.abilities[0] ?? detail.blurb,
                  url,
                  learningResourceType: "Lesson",
                  educationalLevel: detail.level,
                  timeRequired: `PT${detail.durationMin}M`,
                  teaches: detail.abilities,
                  isPartOf: { "@id": `${SITE_URL}/learn/${module}#course` },
                  provider: { "@id": `${SITE_URL}/#org` },
                  inLanguage: "en",
                  isAccessibleForFree: true,
                  hasPart: detail.topics.map((t) => ({
                    "@type": "LearningResource",
                    name: t.title,
                    url: `${url}/${t.slug}`,
                  })),
                },
              ],
            }),
          }}
        />
        <nav aria-label="Breadcrumb">
          <a
            className="text-sm text-muted transition duration-200 hover:text-foreground"
            href={`/learn/${module}`}
          >
            Module {String(mIndex + 1).padStart(2, "0")} · {mDetail.title}
          </a>
        </nav>
        <header className="mt-4 grid gap-6 rounded-3xl bg-surface p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">
              Lesson {lIndex + 1} · {detail.topics.length} topics · {detail.durationMin} min ·{" "}
              <span className="capitalize">{detail.level}</span>
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {detail.title}
            </h1>
            <a
              className="mt-6 inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition duration-200 hover:opacity-90"
              href={`/learn/${module}/${lesson}/${firstTopic.slug}`}
            >
              Start lesson
            </a>
          </div>
          <div aria-hidden="true" className="aspect-[16/10] overflow-hidden rounded-2xl bg-background">
            <div className="h-full w-full px-3 py-2">
              <SvgHtml html={art} />
            </div>
          </div>
        </header>
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-labelledby="objectives" className="rounded-3xl bg-surface p-6">
            <h2 id="objectives" className="text-base font-semibold tracking-tight">
              You will be able to
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-6">
              {detail.abilities.map((a) => (
                <li key={a} className="flex gap-3">
                  <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-foreground/40"></span>
                  {a}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="topics" className="rounded-3xl bg-surface p-6">
            <h2 id="topics" className="text-base font-semibold tracking-tight">
              Topics
            </h2>
            <ol className="mt-3 -mx-2">
              {detail.topics.map((t, i) => (
                <li key={t.slug}>
                  <a
                    className="flex items-center gap-3 rounded-2xl px-2 py-2.5 text-sm transition duration-200 hover:bg-foreground/5"
                    href={`/learn/${module}/${lesson}/${t.slug}`}
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground/10 font-mono text-xs">
                      {i + 1}
                    </span>
                    <span className="flex-1 font-medium">{t.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <section className="mt-4 rounded-3xl bg-surface p-6">
          <div>
            <p className="flex items-center gap-2 text-base font-semibold tracking-tight">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-4 text-muted"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              >
                <rect x="4" y="9" width="12" height="8" rx="1.5"></rect>
                <path d="M7 9V6.5a3 3 0 0 1 6 0V9"></path>
              </svg>
              Your review
            </p>
            <p className="mt-2 text-sm leading-6 text-muted">
              Sign in to keep your quick-check answers. The ones you miss come back for review after 1, 3 and 7 days,
              until they stick.
            </p>
            <a
              className="mt-4 flex h-10 w-fit items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition duration-200 hover:opacity-90"
              href={`/sign-in?next=${signInNext}`}
            >
              Sign in free
            </a>
          </div>
        </section>
        {sources.length > 0 && (
          <section aria-labelledby="references" className="mt-4 rounded-3xl bg-surface p-6">
            <h2 id="references" className="text-base font-semibold tracking-tight">
              Sources
            </h2>
            <ol className="mt-3 list-decimal space-y-1.5 pl-6 text-sm leading-6">
              {sources.map((s, i) => (
                <li key={i}>
                  <details>
                    <summary className="cursor-pointer truncate">
                      <cite className="not-italic font-medium">{s.cite}</cite>
                      {s.meta && <span className="text-muted"> · {s.meta}</span>}
                    </summary>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      {s.body.split("[open-source](")[0]}
                      {s.citeUrl && (
                        <a
                          href={s.citeUrl}
                          className="text-foreground underline underline-offset-2"
                        >
                          Open source
                        </a>
                      )}
                    </p>
                  </details>
                </li>
              ))}
            </ol>
          </section>
        )}
        <nav aria-label="Lesson navigation" className="mt-10 grid gap-4 sm:grid-cols-2">
          {prev ? (
            <a
              className="rounded-3xl bg-surface p-5 transition duration-200 hover:bg-foreground/10"
              href={`/learn/${module}/${prev.slug}`}
            >
              <span className="text-xs text-muted">Previous lesson</span>
              <span className="mt-1 block font-medium">{prev.title}</span>
            </a>
          ) : (
            <span></span>
          )}
          {next && (
            <a
              className="rounded-3xl bg-surface p-5 text-right transition duration-200 hover:bg-foreground/10"
              href={`/learn/${module}/${next.slug}`}
            >
              <span className="text-xs text-muted">Next lesson</span>
              <span className="mt-1 block font-medium">{next.title}</span>
            </a>
          )}
        </nav>
      </div>
    </main>
  );
}
