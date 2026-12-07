// Runs before every Cloudflare deploy (see the deploy command in wrangler.jsonc). Writes:
//   cloudflare/media-sizes.json  byte size of every .mp4, keyed by URL path. The Worker needs it
//                                for Range responses: the static-assets binding sends no Content-Length.
//   sitemap.xml                  every public page: the portfolio (/developer/) under
//                                oskarpolster.montevier.com, everything else under montevier.com.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const APEX = "https://montevier.com";
const PORTFOLIO = "https://oskarpolster.montevier.com";
// Not committed, not public, or not a real page.
const SKIP_DIRS = new Set([".git", ".wrangler", "node_modules", ".claude", "cloudflare", "docs", "aula", "overa", "shottrace", "v2"]);
const SKIP_PAGES = new Set(["/404.html"]);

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
    // Redirect stubs (meta refresh) and noindex pages stay out of the sitemap.
    if (name.endsWith(".html") && !SKIP_PAGES.has(url) && !/http-equiv=["']refresh|name=["']robots["'][^>]*noindex/i.test(readFileSync(path, "utf8"))) pages.push(url);
  }
})(root);

const sortedSizes = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(root, "cloudflare", "media-sizes.json"), JSON.stringify(sortedSizes, null, 2) + "\n");

// Cloudflare serves /a/index.html as /a/ and /a/b.html as /a/b.
const toLoc = (p) => {
  const u = p.replace(/index\.html$/, "").replace(/\.html$/, "");
  if (u === "/developer/") return PORTFOLIO + "/";
  if (u.startsWith("/developer/")) return PORTFOLIO + u;
  return APEX + u;
};
// A page whose canonical link names another URL is a duplicate: only the canonical one is listed.
const locs = pages
  .filter((p) => {
    const c = /<link rel="canonical" href="([^"]+)"/.exec(readFileSync(join(root, p), "utf8"));
    return !c || c[1] === toLoc(p);
  })
  .map(toLoc)
  .sort((a, b) => (a.length - b.length) || a.localeCompare(b));

const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + locs.map((l) => `  <url><loc>${l}</loc></url>`).join("\n") + "\n</urlset>\n";
writeFileSync(join(root, "sitemap.xml"), xml);

console.log(`media-sizes.json: ${Object.keys(sortedSizes).length} videos; sitemap.xml: ${locs.length} pages`);
