// Runs before every Cloudflare deploy (see the deploy command in wrangler.jsonc). Writes:
//   cloudflare/media-sizes.json  byte size of every .mp4, keyed by URL path. The Worker needs it
//                                for Range responses: the static-assets binding sends no Content-Length.
//   sitemap.xml                  every public page: the portfolio (/developer/) under
//                                oskarpolster.montevier.com, everything else under montevier.com.
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const APEX = "https://montevier.com";
const PORTFOLIO = "https://oskarpolster.montevier.com";
// Not committed, not public, or not a real page.
const SKIP_DIRS = new Set([".git", ".wrangler", "node_modules", ".claude", "cloudflare", "docs", "aula", "overa", "shottrace", "v2"]);
const SKIP_PAGES = new Set(["/404.html", "/hello-world.html"]);

const root = fileURLToPath(new URL("..", import.meta.url));
const sizes = {};
const pages = [];

(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) { walk(path); continue; }
    const url = "/" + relative(root, path).split(sep).join("/");
    if (name.endsWith(".mp4")) sizes[url] = st.size;
    if (name.endsWith(".html") && !SKIP_PAGES.has(url)) pages.push(url);
  }
})(root);

const sortedSizes = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(root, "cloudflare", "media-sizes.json"), JSON.stringify(sortedSizes, null, 2) + "\n");

// Cloudflare serves /a/index.html as /a/ and /a/b.html as /a/b.
const locs = pages
  .map((p) => p.replace(/index\.html$/, "").replace(/\.html$/, ""))
  .map((p) => {
    if (p === "/developer/") return PORTFOLIO + "/";
    if (p.startsWith("/developer/")) return PORTFOLIO + p;
    return APEX + p;
  })
  .sort((a, b) => (a.length - b.length) || a.localeCompare(b));

const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + locs.map((l) => `  <url><loc>${l}</loc></url>`).join("\n") + "\n</urlset>\n";
writeFileSync(join(root, "sitemap.xml"), xml);

console.log(`media-sizes.json: ${Object.keys(sortedSizes).length} videos; sitemap.xml: ${locs.length} pages`);
