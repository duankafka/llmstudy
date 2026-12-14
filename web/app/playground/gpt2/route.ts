import { readFile } from "node:fs/promises";
import path from "node:path";

/** Legacy GPT-2 playground page served verbatim (model loads from /hf, wasm from /ort). */
export async function GET() {
  const html = await readFile(
    path.join(process.cwd(), "legacy", "playground", "gpt2", "index.html"),
    "utf-8",
  );
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
