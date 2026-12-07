// Writes cloudflare/media-sizes.json: the byte size of every .mp4 in the site, keyed by URL path.
// The Worker needs it for Range responses, because the static-assets binding does not report
// a Content-Length. Runs before every deploy (see the deploy command in wrangler.jsonc).
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const skip = new Set([".git", ".wrangler", "node_modules", ".claude"]);
const sizes = {};

(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path);
    else if (name.endsWith(".mp4")) sizes["/" + relative(root, path).split(sep).join("/")] = st.size;
  }
})(root);

const sorted = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(root, "cloudflare", "media-sizes.json"), JSON.stringify(sorted, null, 2) + "\n");
console.log(`media-sizes.json: ${Object.keys(sorted).length} videos`);
