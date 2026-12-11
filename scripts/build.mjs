/**
 * Build this plugin: `src/main.ts` -> the manifest's `main` (default
 * `main.js`) at the project root, one self-contained ES module.
 *
 *   bun scripts/build.mjs           rebuild main.js
 *   bun scripts/build.mjs --check   fail if the committed main.js differs
 *
 * Builds from the project root so the output does not depend on the cwd
 * (mirrors the registry build in ahpxex/readaware-plugins).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
process.chdir(ROOT);
const check = process.argv.includes("--check");

const manifest = JSON.parse(readFileSync(join(ROOT, "manifest.json"), "utf8"));
const outPath = join(ROOT, typeof manifest.main === "string" ? manifest.main : "main.js");
const result = await Bun.build({
  entrypoints: [join(ROOT, "src/main.ts")],
  format: "esm",
  target: "browser",
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
const text = await result.outputs[0].text();
if (text.includes("sourceMappingURL=")) {
  console.error("bundle carries a source-map reference; refusing to ship it");
  process.exit(1);
}
if (check) {
  if (!existsSync(outPath) || readFileSync(outPath, "utf8") !== text) {
    console.error("stale: main.js does not match src/main.ts — run `bun run build` and commit it");
    process.exit(1);
  }
  console.log(`OK — main.js matches its source (${text.length} bytes).`);
} else {
  writeFileSync(outPath, text);
  console.log(`built main.js (${text.length} bytes)`);
}
