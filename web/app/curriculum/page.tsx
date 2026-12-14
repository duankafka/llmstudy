import type { Metadata } from "next";
import {
  backendGet,
  type CourseModule,
  type LessonDetail,
  type ModuleDetail,
} from "@/lib/backend";
import {
  ART_MOD1,
  ART_MOD2,
  ART_MOD3,
  ART_MOD4,
  ART_MOD5,
  ART_MOD6,
  ART_MOD7,
  SvgHtml,
} from "@/components/art";

export const instant = false;

export const metadata: Metadata = {
  title: "Curriculum · LLM Dojo",
  description: "Seven modules, from tokens and sampling to production AI systems.",
};

const MODULE_ARTS = [ART_MOD1, ART_MOD2, ART_MOD3, ART_MOD4, ART_MOD5, ART_MOD6, ART_MOD7];

export default async function Curriculum() {
  const modules = await backendGet<CourseModule[]>("/api/learn/modules");
  const sorted = [...modules].sort((a, b) => a.sortOrder - b.sortOrder);
  const details = await Promise.all(
    sorted.map((m) => backendGet<ModuleDetail>(`/api/learn/modules/${m.slug}`)),
  );
  const stats = await Promise.all(
    details.map(async (d) => {
      const lds = await Promise.all(
        d.lessons.map((l) =>
          backendGet<LessonDetail>(`/api/learn/modules/${d.slug}/lessons/${l.slug}`),
        ),
      );
      return {
        topics: lds.reduce((n, x) => n + x.topics.length, 0),
        minutes: lds.reduce((n, x) => n + x.durationMin, 0),
      };
    }),
  );

  const open = details.filter((d) => d.status === "published").length;
  const inDev = details.length - open;
  const totalLessons = details.reduce((n, d) => n + d.lessons.length, 0);

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-6xl pb-16">
        <header>
          <h1 className="text-3xl font-semibold tracking-tight">Curriculum</h1>
          <p className="mt-2 text-base text-muted">
            7 modules, from tokens and sampling to production AI systems. {open} are open with {totalLessons} lessons;{" "}
            {inDev} are in development.
          </p>
          <a
            className="mt-3 inline-block text-sm font-medium text-foreground underline underline-offset-4"
            href="/glossary"
          >
            Glossary of every term
          </a>
        </header>
        <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {details.map((m, i) => (
            <li key={m.slug} className="flex">
              <a
                className="group flex w-full flex-col rounded-3xl bg-surface p-3 transition duration-200 hover:bg-foreground/[0.07]"
                href={`/learn/${m.slug}`}
              >
                <div aria-hidden="true" className="aspect-[16/9] overflow-hidden rounded-2xl bg-background">
                  <div className="h-full w-full">
                    <SvgHtml html={MODULE_ARTS[i % MODULE_ARTS.length]} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
                  <p className="flex items-center gap-2 text-xs font-medium text-muted">
                    Module {String(i + 1).padStart(2, "0")}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold leading-snug tracking-tight">{m.title}</h2>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted">{m.description}</p>
                  <p className="mt-auto flex items-center justify-between pt-4 text-sm text-muted">
                    <span>
                      {m.lessons.length} lessons · {stats[i].topics} topics · about {Math.round(stats[i].minutes / 60)} h
                    </span>
                  </p>
                </div>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
