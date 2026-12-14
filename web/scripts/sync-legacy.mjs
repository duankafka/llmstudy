/** Legacy playground assets live at /_next/static/* URLs, but public/_next breaks `next build`. */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "legacy-next", "static");
const mode = process.argv[2] ?? "dev";

if (mode === "clean") {
  rmSync(path.join(root, "public", "_next"), { recursive: true, force: true });
} else {
  const dest =
    mode === "prod"
      ? path.join(root, ".next", "static")
      : path.join(root, "public", "_next", "static");
  for (const sub of ["chunks", "media"]) {
    const from = path.join(src, sub);
    if (!existsSync(from)) continue;
    const to = path.join(dest, sub);
    mkdirSync(to, { recursive: true });
    for (const f of readdirSync(from)) cpSync(path.join(from, f), path.join(to, f));
  }
}
