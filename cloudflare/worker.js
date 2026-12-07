// Cloudflare Worker in front of the static files of this repo.
//   www.<domain>/*          -> 301 to the bare domain
//   oskarpolster.<domain>/  -> /developer/ (personal portfolio)
//   any other host /        -> /index.html (apps home page)
//   /developer/media/*.mp4  -> served here with HTTP Range support (Workers static assets
//                              answer a Range request with the whole file; Safari needs 206
//                              Partial Content to play and seek video)
// Every other path never reaches this code: it is served straight from the static files,
// with the headers in /_headers.

import MEDIA_SIZES from "./media-sizes.json";

const MEDIA_CACHE = "public, max-age=604800, stale-while-revalidate=86400";

const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname.startsWith("www.")) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname.endsWith(".mp4")) {
      return serveMedia(request, env);
    }

    if (url.hostname.startsWith("oskarpolster.")) {
      url.pathname = "/developer/";
    }
    const res = await env.ASSETS.fetch(new Request(url, request));
    return withHeaders(res, { "Cache-Control": "public, max-age=0, must-revalidate" });
  },
};

async function serveMedia(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  // Ask for the whole file; the binding ignores Range anyway.
  const plain = new Request(request.url, { method: "GET" });
  const res = await env.ASSETS.fetch(plain);
  if (!res.ok || !res.body) return res;

  // The binding sends no Content-Length; the sizes come from media-sizes.json (made at deploy).
  const size = MEDIA_SIZES[new URL(request.url).pathname] ?? Number(res.headers.get("Content-Length"));
  const base = {
    "Content-Type": res.headers.get("Content-Type") || "application/octet-stream",
    "Accept-Ranges": "bytes",
    "Cache-Control": MEDIA_CACHE,
    ETag: res.headers.get("ETag") || "",
    ...SECURITY_HEADERS,
  };

  const range = parseRange(request.headers.get("Range"), size);
  if (range === "invalid") {
    res.body.cancel();
    return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${size}` } });
  }
  if (!range || request.method === "HEAD") {
    if (request.method === "HEAD") res.body.cancel();
    return new Response(request.method === "HEAD" ? null : res.body, {
      status: 200,
      headers: { ...base, "Content-Length": String(size) },
    });
  }

  const { start, end } = range;
  const length = end - start + 1;
  return new Response(slice(res.body, start, length), {
    status: 206,
    headers: { ...base, "Content-Length": String(length), "Content-Range": `bytes ${start}-${end}/${size}` },
  });
}

// "bytes=a-b", "bytes=a-" or "bytes=-n" (one range only; multiple ranges get the whole file).
function parseRange(header, size) {
  if (!header || !Number.isFinite(size) || size <= 0) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start, end;
  if (m[1] === "") {
    const n = Number(m[2]);
    if (n === 0) return "invalid";
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return "invalid";
  return { start, end };
}

// Skips `start` bytes of the stream, then passes `length` bytes through and stops reading.
function slice(body, start, length) {
  const reader = body.getReader();
  let skip = start;
  let left = length;
  return new ReadableStream({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) return controller.close();
        let chunk = value;
        if (skip > 0) {
          if (chunk.byteLength <= skip) { skip -= chunk.byteLength; continue; }
          chunk = chunk.subarray(skip);
          skip = 0;
        }
        if (chunk.byteLength >= left) {
          controller.enqueue(chunk.subarray(0, left));
          left = 0;
          reader.cancel();
          return controller.close();
        }
        left -= chunk.byteLength;
        controller.enqueue(chunk);
        return;
      }
    },
    cancel(reason) { reader.cancel(reason); },
  });
}

function withHeaders(res, extra) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries({ ...SECURITY_HEADERS, ...extra })) out.headers.set(k, v);
  return out;
}
