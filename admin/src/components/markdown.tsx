import type { ComponentPropsWithoutRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** 后台预览用的 Markdown 渲染,样式对齐 shadcn 设计 token */
export function Markdown({ md }: { md: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
      {md}
    </ReactMarkdown>
  )
}

const mdComponents = {
  h1: (p: ComponentPropsWithoutRef<'h1'>) => (
    <h1 className='mt-1 text-2xl font-semibold tracking-tight' {...p} />
  ),
  h2: (p: ComponentPropsWithoutRef<'h2'>) => (
    <h2 className='mt-5 text-xl font-semibold tracking-tight' {...p} />
  ),
  h3: (p: ComponentPropsWithoutRef<'h3'>) => (
    <h3 className='mt-4 text-lg font-semibold tracking-tight' {...p} />
  ),
  p: (p: ComponentPropsWithoutRef<'p'>) => <p className='mt-3 leading-7' {...p} />,
  ul: (p: ComponentPropsWithoutRef<'ul'>) => (
    <ul className='mt-3 list-disc space-y-1 pl-6' {...p} />
  ),
  ol: (p: ComponentPropsWithoutRef<'ol'>) => (
    <ol className='mt-3 list-decimal space-y-1 pl-6' {...p} />
  ),
  li: (p: ComponentPropsWithoutRef<'li'>) => <li className='leading-7' {...p} />,
  a: (p: ComponentPropsWithoutRef<'a'>) => (
    <a
      className='text-primary underline underline-offset-4 hover:opacity-80'
      target='_blank'
      rel='noreferrer'
      {...p}
    />
  ),
  pre: (p: ComponentPropsWithoutRef<'pre'>) => (
    <pre
      className='mt-3 overflow-x-auto rounded-md border border-border bg-muted p-4 font-mono text-sm leading-6 [&>code]:bg-transparent [&>code]:p-0'
      {...p}
    />
  ),
  code: (p: ComponentPropsWithoutRef<'code'>) => (
    <code className='rounded bg-muted px-1.5 py-0.5 font-mono text-sm' {...p} />
  ),
  blockquote: (p: ComponentPropsWithoutRef<'blockquote'>) => (
    <blockquote className='mt-3 border-l-2 border-border pl-4 text-muted-foreground' {...p} />
  ),
  table: (p: ComponentPropsWithoutRef<'table'>) => (
    <table className='mt-3 w-full border-collapse text-sm' {...p} />
  ),
  th: (p: ComponentPropsWithoutRef<'th'>) => (
    <th className='border-b border-border px-3 py-2 text-left font-semibold' {...p} />
  ),
  td: (p: ComponentPropsWithoutRef<'td'>) => (
    <td className='border-b border-border px-3 py-2 align-top' {...p} />
  ),
  hr: () => <hr className='my-6 border-border' />,
  img: (p: ComponentPropsWithoutRef<'img'>) => (
    <img className='my-3 rounded-lg border border-border' {...p} />
  ),
}
