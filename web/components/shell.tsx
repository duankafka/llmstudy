"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import searchIndex from "@/lib/search-index.json";
import {
  IconBook,
  IconChart,
  IconChat,
  IconGrid,
  IconHome,
  IconMoon,
  IconPlay,
  IconSearch,
  IconSun,
  IconUser,
  Logo,
} from "@/components/icons";

type SearchEntry = { kind: string; title: string; context: string; href: string };

const RAIL_ITEMS = [
  { href: "/", label: "Home", Icon: IconHome },
  { href: "/curriculum", label: "Curriculum", Icon: IconGrid },
  { href: "/interview", label: "Interview prep", Icon: IconChat },
  { href: "/playground", label: "Playground", Icon: IconPlay },
  { href: "/progress", label: "Your progress", Icon: IconChart },
  { href: "/glossary", label: "Glossary", Icon: IconBook },
  { href: "/account", label: "Profile", Icon: IconUser },
];

const MOBILE_ITEMS: { href?: string; label: string; Icon: typeof IconHome }[] = [
  { href: "/", label: "Home", Icon: IconHome },
  { href: "/curriculum", label: "Learn", Icon: IconGrid },
  { href: "/interview", label: "Interview", Icon: IconChat },
  { href: "/playground", label: "Playground", Icon: IconPlay },
  { label: "Search", Icon: IconSearch },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    if (t === "light" || t === "dark") setTheme(t);
  }, []);

  function toggle() {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
    setTheme(next);
  }

  return (
    <button
      type="button"
      aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      className="theme-toggle grid size-9 place-items-center rounded-full text-muted transition duration-200 hover:bg-surface-2 hover:text-foreground"
      onClick={toggle}
    >
      <IconMoon className="theme-icon-moon size-5" />
      <IconSun className="theme-icon-sun size-5" />
    </button>
  );
}

const SUGGESTIONS = ["KV cache", "temperature", "BPE", "attention head", "hallucination", "cosine similarity"];

function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);

  const results: SearchEntry[] = query.trim()
    ? (searchIndex as SearchEntry[])
        .filter(
          (e) =>
            e.title.toLowerCase().includes(query.toLowerCase()) ||
            (e.context ?? "").toLowerCase().includes(query.toLowerCase()),
        )
        .slice(0, 40)
    : [];

  useEffect(() => setActive(0), [query]);

  function openResult(href: string) {
    onClose();
    window.location.href = href;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      openResult(results[active].href);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-label="Search"
      className="pop mx-auto mt-[10vh] w-[min(42rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-[0_24px_80px_-16px_rgba(0,0,0,0.3)] backdrop:bg-[color-mix(in_oklab,var(--background)_55%,transparent)] backdrop:backdrop-blur-md"
      onClose={onClose}
    >
      <div className="flex items-center gap-3 border-b border-border px-5">
        <IconSearch className="size-5 shrink-0 text-accent" strokeWidth={1.8} />
        <input
          placeholder="Search lessons and terms…"
          aria-label="Search"
          aria-controls="search-results"
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none sm:h-16 sm:text-lg placeholder:text-muted focus-visible:outline-none"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className="-mr-2 rounded-md px-2 py-2 text-sm font-medium text-foreground sm:hidden"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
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
      <div className="max-h-[65vh] overflow-y-auto p-2 sm:max-h-[55vh]">
        <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-muted">
          Jump to a lesson
        </p>
        <ul id="search-results" role="listbox" aria-label="Results">
          {results.length === 0 && query.trim() && (
            <li className="px-5 py-6 text-center text-sm text-muted">No matches</li>
          )}
          {results.map((r, i) => (
            <li key={r.href + r.title} role="option" aria-selected={i === active}>
              <a
                className={`flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition ${
                  i === active ? "bg-surface-2" : ""
                }`}
                href={r.href}
                onClick={(e) => {
                  e.preventDefault();
                  openResult(r.href);
                }}
                onMouseEnter={() => setActive(i)}
              >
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
      <div className="hidden items-center gap-4 border-t border-border bg-background/50 px-5 py-2.5 text-[11px] text-muted sm:flex">
        <span>
          <kbd className="rounded border border-border px-1 font-mono">↑</kbd>{" "}
          <kbd className="rounded border border-border px-1 font-mono">↓</kbd> move
        </span>
        <span>
          <kbd className="rounded border border-border px-1 font-mono">↵</kbd> open
        </span>
        <span>
          <kbd className="rounded border border-border px-1 font-mono">esc</kbd> close
        </span>
      </div>
    </dialog>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-dvh bg-background lg:p-6">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      <div className="grid min-h-dvh content-start gap-x-6 gap-y-4 bg-surface-2 p-4 sm:p-6 grid-cols-[auto_minmax(0,1fr)] lg:min-h-[calc(100dvh-3rem)] lg:grid-cols-[3.5rem_minmax(0,1fr)] lg:rounded-[2.5rem] lg:transition-[grid-template-columns] lg:duration-200 lg:ease-out lg:has-[[data-rail]:not([data-closed]):hover]:grid-cols-[13rem_minmax(0,1fr)] lg:has-[[data-rail]:not([data-closed]):hover]:delay-150 lg:has-[[data-rail]_:focus-visible]:grid-cols-[13rem_minmax(0,1fr)]">
        <a
          className="sticky top-0 z-40 -my-3 flex items-center gap-2 self-start bg-surface-2 py-3 font-semibold lg:pl-1.5"
          href="/"
        >
          <span aria-hidden="true" className="grid size-11 place-items-center">
            <Logo className="size-9" />
          </span>
          <span className="max-sm:sr-only lg:sr-only">LLM Dojo</span>
        </a>
        <header className="sticky top-0 z-40 -my-3 -ml-6 flex min-w-0 items-center gap-3 bg-surface-2 py-3 pl-6">
          <button
            type="button"
            className="transition duration-200 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-muted hover:text-foreground flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm shadow-sm hidden w-full min-w-0 max-w-md shrink! rounded-full! border-0 bg-surface sm:flex"
            onClick={() => setSearchOpen(true)}
          >
            <IconSearch className="size-4" />
            <span className="flex-1 text-left">Search</span>
            <kbd className="hidden rounded border border-border px-1 font-mono text-[10px] sm:inline">
              ⌘K
            </kbd>
          </button>
          <span className="flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm shadow-sm ml-auto gap-0 bg-surface px-1.5">
            <ThemeToggle />
            <a
              className="flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-foreground px-4 text-sm font-medium text-background transition duration-200 hover:opacity-90"
              href={`/sign-in?next=${encodeURIComponent(pathname)}`}
            >
              Sign in
            </a>
          </span>
        </header>
        <nav
          aria-label="Main"
          data-rail="true"
          className="max-lg:hidden lg:sticky lg:top-[5.25rem] lg:col-span-1 lg:self-start"
        >
          <ul className="group/rail flex justify-between gap-1 rounded-full sm:justify-start sm:gap-2 bg-surface p-1.5 shadow-sm lg:flex-col lg:overflow-hidden lg:rounded-[1.75rem]">
            {RAIL_ITEMS.map(({ href, label, Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <a
                    aria-label={label}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex size-9 items-center min-[360px]:size-10 sm:size-11 justify-center gap-3 rounded-full transition lg:w-full lg:justify-start lg:px-3 ${
                      active
                        ? "bg-foreground text-background"
                        : "text-muted hover:bg-surface-2 hover:text-foreground"
                    }`}
                  >
                    <Icon className="size-5 shrink-0" />
                    <span
                      aria-hidden="true"
                      className="hidden whitespace-nowrap text-sm font-medium opacity-0 transition-opacity duration-200 lg:inline lg:group-hover/rail:opacity-100 lg:group-hover/rail:delay-150 lg:in-data-closed:opacity-0! lg:group-has-[:focus-visible]/rail:opacity-100"
                    >
                      {label}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
        {children}
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          <ul className="mx-auto flex h-16 max-w-xl items-stretch px-2">
            {MOBILE_ITEMS.map(({ href, label, Icon }) => {
              const active = href ? isActive(pathname, href) : false;
              const cls = `flex h-full flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-200 ${
                active ? "text-foreground" : "text-muted hover:text-foreground"
              }`;
              const icon = <Icon className={`size-[22px] ${active ? "text-accent" : ""}`} />;
              return (
                <li key={label} className="flex flex-1">
                  {href ? (
                    <a aria-current={active ? "page" : undefined} className={cls} href={href}>
                      {icon}
                      {label}
                    </a>
                  ) : (
                    <button type="button" className={cls} onClick={() => setSearchOpen(true)}>
                      {icon}
                      {label}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </div>
  );
}
