import type { Metadata } from "next";
import {
  backendGet,
  type InterviewCompanySummary,
  type InterviewStats,
  type PageData,
} from "@/lib/backend";
import CompanyGrid, { type CompanyGridItem } from "@/components/company-grid";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const companies = await backendGet<InterviewCompanySummary[]>("/api/interview/companies");
  const sorted = [...companies].sort((a, b) => a.sortOrder - b.sortOrder);
  const top5 = sorted.slice(0, 5).map((c) => c.name);
  const top6 = sorted.slice(0, 6).map((c) => c.name);
  return {
    title: `AI & ML Engineer Interview Questions by Company: ${top5.join(", ")} · LLM Dojo`,
    description: `AI and ML engineer interview questions candidates reported at ${top6.join(
      ", ",
    )} and more, each with a model answer.`,
  };
}

const SITE_URL = "https://llmdojo.dev";

function capLabel(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default async function Companies() {
  const [companies, page, stats] = await Promise.all([
    backendGet<InterviewCompanySummary[]>("/api/interview/companies"),
    backendGet<PageData>("/api/pages/interview-companies"),
    backendGet<InterviewStats>("/api/interview/stats"),
  ]);

  const items: CompanyGridItem[] = companies.map((c) => ({
    ...c,
    type: c.category ?? "",
    chips: c.topics.slice(0, 4).map((t) => capLabel(t.shortLabel ?? t.slug)),
  }));

  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-5xl pb-16">
        <header>
          <h1 className="text-3xl font-semibold tracking-tight">
            AI and ML engineer interview questions by company
          </h1>
          <p className="mt-2 text-base text-muted">{page.bodyMd}</p>
          <nav aria-label="Interview prep" className="mt-5 flex gap-1.5">
            <a
              className="flex h-10 items-center gap-2 rounded-full px-4 text-sm transition duration-200 text-muted hover:bg-foreground/5 hover:text-foreground"
              href="/interview"
            >
              Questions <span className="tabular-nums">{stats.questionCount}</span>
            </a>
            <a
              aria-current="page"
              className="flex h-10 items-center gap-2 rounded-full px-4 text-sm transition duration-200 bg-foreground/10 font-medium text-foreground"
              href="/interview/companies"
            >
              Companies <span className="tabular-nums">{companies.length}</span>
            </a>
          </nav>
        </header>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ItemList",
              name: "AI and ML engineer interview questions by company",
              itemListElement: items.map((c, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: `${c.name} interview questions`,
                url: `${SITE_URL}/interview/companies/${c.slug}`,
              })),
            }),
          }}
        />
        <CompanyGrid companies={items} />
      </div>
    </main>
  );
}
