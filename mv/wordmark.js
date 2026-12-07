/* MONTEVIER wordmark: ported from cloudflare-web/src/scripts/home-motion.ts (transpiled with esbuild).
   The big wordmark leaves the intro and comes to rest in the header, measured from real DOM elements. */
var _a;
const mark = document.querySelector("#montevier-wordmark");
const measure = document.querySelector("#wordmark-measure");
const destination = document.querySelector("#header-wordmark-target");
const scene = document.querySelector("#experience");
const homeHeader = document.querySelector("#pf-header");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (mark && measure && destination && scene && homeHeader) {
  const nearZero = 2e-4;
  const clamp = (value) => Math.min(1, Math.max(0, value));
  let scrollProgress = 0;
  let targetProgress = 0;
  let animationFrame = 0;
  let enabled = false;
  const readProgress = () => {
    const range = Math.max(1, scene.offsetHeight - window.innerHeight);
    const scrollIntoScene = -scene.getBoundingClientRect().top;
    return Math.min(1, Math.max(0, scrollIntoScene / range));
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const interpolate = (a, b, t) => a + (b - a) * t;
  const geometry = () => {
    const start2 = measure.getBoundingClientRect();
    const end = destination.getBoundingClientRect();
    return {
      x: start2.left,
      y: start2.top,
      endX: end.left,
      endY: end.top,
      scale: end.width / Math.max(1, start2.width)
    };
  };
  let g = geometry();
  const render = (value) => {
    if (!enabled) return;
    const position = clamp(value);
    const move = smooth(clamp((position - 0.56) / 0.39));
    const x = interpolate(g.x, g.endX, move);
    const y = interpolate(g.y, g.endY, move);
    const scale = interpolate(1, g.scale, move);
    mark.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${scale.toFixed(6)})`;
    const dock = smooth(clamp((position - 0.945) / 0.055));
    mark.style.opacity = String(1 - dock);
    destination.style.opacity = String(dock);
    homeHeader.classList.toggle("home-header-scrolled", position >= 0.945);
  };
  const paint = () => {
    animationFrame = 0;
    const distance = targetProgress - scrollProgress;
    scrollProgress = Math.abs(distance) < nearZero ? targetProgress : scrollProgress + distance * 0.29;
    render(scrollProgress);
    if (scrollProgress !== targetProgress) animationFrame = requestAnimationFrame(paint);
  };
  const onScroll = () => {
    targetProgress = readProgress();
    if (!animationFrame) animationFrame = requestAnimationFrame(paint);
  };
  const onResize = () => {
    g = geometry();
    targetProgress = readProgress();
    scrollProgress = targetProgress;
    render(scrollProgress);
  };
  const mount = () => {
    if (enabled || reduceMotion.matches) return;
    g = geometry();
    document.body.appendChild(mark);
    mark.classList.add("wordmark-in-flight");
    mark.style.visibility = "visible";
    enabled = true;
    scrollProgress = readProgress();
    targetProgress = scrollProgress;
    render(scrollProgress);
  };
  const onMotionChange = () => {
    var _a2;
    if (reduceMotion.matches) {
      if (!enabled) return;
      enabled = false;
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      mark.classList.remove("wordmark-in-flight");
      mark.style.removeProperty("transform");
      mark.style.removeProperty("opacity");
      mark.style.removeProperty("visibility");
      destination.style.removeProperty("opacity");
      (_a2 = document.querySelector(".fluid-brand")) == null ? void 0 : _a2.appendChild(mark);
      homeHeader.classList.remove("home-header-scrolled");
    } else {
      mount();
      onResize();
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  const observer = new ResizeObserver(() => {
    if (enabled) onResize();
  });
  observer.observe(measure);
  observer.observe(destination);
  reduceMotion.addEventListener("change", onMotionChange);
  const start = () => {
    if (reduceMotion.matches) return;
    mount();
    onResize();
  };
  if ((_a = document.fonts) == null ? void 0 : _a.ready) {
    void document.fonts.ready.then(start);
  } else {
    start();
  }
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      if (!enabled) mount();
      onResize();
    }
  });
}
