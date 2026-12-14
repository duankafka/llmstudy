import { cookies } from "next/headers";
import { MemberOnlyError, unwrap } from "./api-client";

export * from "./api-client";

const BASE = process.env.BACKEND_URL ?? "http://localhost:8081";

export { MemberOnlyError };

/**
 * Server-side fetch against the backend.
 * revalidate: seconds for ISR, or false for dynamic (member content).
 */
export async function backendGet<T>(
  path: string,
  opts: { revalidate?: number | false; cookie?: string } = {},
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: opts.cookie ? { cookie: opts.cookie } : undefined,
    next: opts.revalidate === false ? undefined : { revalidate: opts.revalidate ?? 300 },
    cache: opts.revalidate === false ? "no-store" : undefined,
  });
  return unwrap<T>(res);
}

/** Server-side fetch that forwards the visitor's cookies (future member auth). */
export async function apiGet<T>(path: string, revalidate: number | false = 300): Promise<T> {
  const cookie = (await cookies()).toString();
  return backendGet<T>(path, { revalidate, cookie: cookie || undefined });
}
