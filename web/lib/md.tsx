import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ComponentPropsWithoutRef } from "react";

/** Render body_md with the classes the original site uses for article bodies. */
export function Markdown({ md }: { md: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
      {md}
    </ReactMarkdown>
  );
}

const mdComponents = {
  h1: (p: ComponentPropsWithoutRef<"h1">) => (
    <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance" {...p} />
  ),
  h2: (p: ComponentPropsWithoutRef<"h2">) => (
    <h2 className="mt-6 text-xl font-semibold tracking-tight" {...p} />
  ),
  h3: (p: ComponentPropsWithoutRef<"h3">) => (
    <h3 className="mt-4 text-lg font-semibold tracking-tight" {...p} />
  ),
  p: (p: ComponentPropsWithoutRef<"p">) => <p className="mt-4 leading-7" {...p} />,
  ul: (p: ComponentPropsWithoutRef<"ul">) => (
    <ul className="mt-4 list-disc space-y-1 pl-6 leading-7" {...p} />
  ),
  ol: (p: ComponentPropsWithoutRef<"ol">) => (
    <ol className="mt-2 list-decimal space-y-1 pl-5" {...p} />
  ),
  li: (p: ComponentPropsWithoutRef<"li">) => <li className="leading-7" {...p} />,
  a: (p: ComponentPropsWithoutRef<"a">) => (
    <a className="underline underline-offset-4 transition duration-200 hover:text-foreground" {...p} />
  ),
  pre: (p: ComponentPropsWithoutRef<"pre">) => (
    <pre
      className="mt-4 overflow-x-auto rounded-md border border-border bg-surface-2 p-4 font-mono text-sm leading-6 [&>code]:bg-transparent [&>code]:p-0"
      {...p}
    />
  ),
  blockquote: (p: ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote className="mt-4 border-l-2 border-border pl-4 text-muted" {...p} />
  ),
  table: (p: ComponentPropsWithoutRef<"table">) => (
    <table className="mt-4 w-full border-collapse text-sm" {...p} />
  ),
  th: (p: ComponentPropsWithoutRef<"th">) => (
    <th className="border-b border-border px-3 py-2 text-left font-semibold" {...p} />
  ),
  td: (p: ComponentPropsWithoutRef<"td">) => (
    <td className="border-b border-border px-3 py-2 align-top" {...p} />
  ),
  hr: () => <hr className="my-8 border-border" />,
  img: (p: ComponentPropsWithoutRef<"img">) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="my-4 rounded-lg border border-border" {...p} />
  ),
};
