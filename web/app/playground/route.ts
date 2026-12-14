import { readFile } from "node:fs/promises";
import path from "node:path";

/** Legacy playground page served verbatim (self-contained Next.js flight payload + chunks). */
export async function GET() {
  const html = await readFile(
    path.join(process.cwd(), "legacy", "playground", "index.html"),
    "utf-8",
  );
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
