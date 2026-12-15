#!/usr/bin/env node
/**
 * GitHub Pages has no rewrite rules. A missing path such as /theory must
 * still boot the app, so the SPA shell is published as both index.html and
 * 404.html. The address bar keeps the real path and the router reads it.
 * .nojekyll stops Jekyll from dropping files that start with an underscore.
 */
import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const candidates = ["dist/client", "dist", ".output/public"];
const out = candidates.find((dir) => existsSync(join(dir, "index.html")) || existsSync(join(dir, "_shell.html")));
if (!out) {
  console.error("pages-fallback: no shell in dist/client, dist, or .output/public");
  process.exit(1);
}
const shell = existsSync(join(out, "index.html")) ? join(out, "index.html") : join(out, "_shell.html");
copyFileSync(shell, join(out, "index.html"));
copyFileSync(shell, join(out, "404.html"));
writeFileSync(join(out, ".nojekyll"), "");
console.log(`pages-fallback: ${out}`);
