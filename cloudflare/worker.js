// Picks the start page by host name. Every other path is served straight from the static files.
//   oskarpolster.<domain>/  -> /developer/ (personal portfolio)
//   any other host /        -> /index.html (apps home page)
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.startsWith("oskarpolster.")) {
      url.pathname = "/developer/";
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  },
};
