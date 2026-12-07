/* Home page: the phone beside the app list shows the app under the pointer or keyboard focus,
   and the header turns ink while it sits over an ink section (or over the finished intro). */
(() => {
  const rows = document.querySelectorAll(".mv-app");
  const shots = document.querySelectorAll(".mv-shot");
  const show = (i) => shots.forEach((s) => s.classList.toggle("is-active", s.dataset.shot === i));
  rows.forEach((row) => {
    row.addEventListener("pointerenter", () => show(row.dataset.shot));
    row.addEventListener("focusin", () => show(row.dataset.shot));
  });

  // Dark screenshots where the app has them, following the page theme (product.js sets it).
  shots.forEach((s) => { if (s.dataset.dark) s.dataset.light = s.getAttribute("srcset"); });
  const syncShots = () => {
    const dark = document.body.dataset.themeResolved === "dark";
    shots.forEach((s) => { if (s.dataset.dark) s.setAttribute("srcset", dark ? s.dataset.dark : s.dataset.light); });
  };
  syncShots();
  new MutationObserver(syncShots).observe(document.body, { attributes: true, attributeFilter: ["data-theme-resolved"] });

  const header = document.querySelector("#pf-header");
  const inks = [...document.querySelectorAll("[data-ink]")];
  const intro = document.querySelector("#experience");
  if (!header) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const y = header.getBoundingClientRect().bottom - 1;
    const over = (el) => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom > y; };
    const onInk = inks.some(over) || (intro && header.classList.contains("home-header-scrolled") && over(intro));
    header.classList.toggle("on-dark", onInk);
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule, { passive: true });
  new MutationObserver(schedule).observe(header, { attributes: true, attributeFilter: ["class"] });
  update();
})();
