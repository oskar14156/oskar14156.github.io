/* AppReleaser: a cursor clicks through the real app, one screen per step, and the flow ends
 * on a store listing. Positions are fractions of the 1440x900 screenshots. */
(function () {
  const host = document.getElementById('ar-flow');
  if (!host || !window.gsap || !window.ScrollTrigger) return;
  const STEPS = [
    ['overview', null, 'Every app at a glance'],
    ['launch', [.045, .365], 'Open the launch plan'],
    ['listing', [.045, .478], 'Store text in every language'],
    ['publish', [.35, .098], 'Submit and roll out'],
    ['pricing-strategy', [.045, .515], 'Prices per country'],
    ['revenuecat', [.31, .11], 'Products in RevenueCat'],
  ];
  const shot = (n) => `<img class="pf-light-only" src="/developer/shots/arx/${n}-light.jpg" alt="" width="2000" height="1250" loading="lazy" decoding="async"><img class="pf-dark-only" src="/developer/shots/arx/${n}-dark.jpg" alt="" width="2000" height="1250" loading="lazy" decoding="async">`;
  host.innerHTML = `
  <div class="af-stage">
    <div class="af-copy"><p class="af-meta">From workspace to store</p><h2 class="af-title">One flow, both stores.</h2><p class="af-step"></p></div>
    <div class="af-browser browser"><div class="browser-bar"><span></span><span></span><span></span><p>appreleaser.local</p></div>
      <div class="af-screens">${STEPS.map(([n], i) => `<div class="af-screen" data-i="${i}">${shot(n)}</div>`).join('')}
        <div class="af-toast"><b>Released</b><span>Rolled out to 100% on Google Play</span></div>
        <svg class="af-cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l17 9-7.5 2L9 20z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
        <span class="af-ripple"></span>
      </div>
    </div>
    <div class="af-store">
      <div class="af-store-head"><img src="/developer/shots/icons/riseproof.png" alt="" width="256" height="256" loading="lazy" decoding="async"><div><strong>RiseProof</strong><span>Oskar Polster</span><em>Live on Google Play · Alarm clock</em></div></div>
      <button type="button" tabindex="-1">Install</button>
      <div class="af-store-shots">${[1, 2, 3].map((k) => `<img src="/developer/shots/riseproof-${k}.jpg" srcset="/developer/shots/w480/riseproof-${k}.jpg 480w, /developer/shots/riseproof-${k}.jpg 900w" sizes="110px" alt="" width="900" height="1955" loading="lazy" decoding="async">`).join('')}</div>
      <p class="af-store-note">The end of the flow: a live listing. Shown here: RiseProof on Google Play.</p>
    </div>
  </div>`;
  const q = (s) => host.querySelector(s), screens = [...host.querySelectorAll('.af-screen')];
  const cursor = q('.af-cursor'), ripple = q('.af-ripple'), stepLabel = q('.af-step'), toast = q('.af-toast');
  const screensBox = q('.af-screens'), browserEl = q('.af-browser'), storeEl = q('.af-store');
  const AUTOPILOT = [.93, .028];
  const N = STEPS.length, clamp = (v) => Math.min(1, Math.max(0, v)), sm = (t) => t * t * (3 - 2 * t);
  let progress = 0, lastP = -1, lastShown = -1, lastToast = null, lastStore = '', lastLabel = '', lastRip = '', dirty = true;
  let sw = screensBox.clientWidth || 1, sh = screensBox.clientHeight || 1;
  const measure = () => { sw = screensBox.clientWidth || 1; sh = screensBox.clientHeight || 1; dirty = true; };
  if (window.ResizeObserver) new ResizeObserver(measure).observe(screensBox);
  addEventListener('resize', measure, { passive: true });
  function frame(p) {
    // steps occupy 0 .. .72, the release click .72 .. .8, the store .8 .. 1
    const s = clamp(p / .72) * (N - 1), i = Math.min(N - 2, Math.floor(s)), f = s - i;
    const target = p < .72 ? (STEPS[i + 1][1]) : AUTOPILOT;
    const from = p < .72 ? (STEPS[i][1] || [.5, .55]) : STEPS[N - 1][1];
    const mv = p < .72 ? sm(clamp(f / .6)) : sm(clamp((p - .72) / .05));
    const cx = from[0] + (target[0] - from[0]) * mv, cy = from[1] + (target[1] - from[1]) * mv;
    const clickT = p < .72 ? clamp((f - .6) / .15) : clamp((p - .77) / .03);
    cursor.style.transform = `translate3d(${(cx * sw).toFixed(1)}px, ${(cy * sh).toFixed(1)}px, 0) scale(${clickT > 0 && clickT < .4 ? .85 : 1})`;
    const ro = clickT > 0 && clickT < 1 ? (1 - clickT).toFixed(3) : '0';
    if (ro !== lastRip) { lastRip = ro; ripple.style.opacity = ro; }
    if (ro !== '0') ripple.style.transform = `translate3d(${(target[0] * sw).toFixed(1)}px, ${(target[1] * sh).toFixed(1)}px, 0) translate(-50%, -50%) scale(${(.3 + clickT * 1.6).toFixed(3)})`;
    const shown = p < .72 ? (f > .7 ? i + 1 : i) : N - 1;
    if (shown !== lastShown) { lastShown = shown; screens.forEach((el, k) => el.classList.toggle('is-on', k === shown)); }
    const lbl = p < .72 ? STEPS[shown][2] : 'Release on autopilot';
    if (lbl !== lastLabel) { lastLabel = lbl; stepLabel.textContent = lbl; }
    const tOn = p > .79;
    if (tOn !== lastToast) { lastToast = tOn; toast.classList.toggle('is-on', tOn); }
    const st = sm(clamp((p - .82) / .12)).toFixed(4);
    if (st !== lastStore) { lastStore = st; browserEl.style.setProperty('--store', st); storeEl.style.setProperty('--store', st); }
  }
  let inView = false; new IntersectionObserver((es) => { inView = es[0].isIntersecting; if (inView) measure(); }, { rootMargin: '20% 0px' }).observe(host);
  gsap.ticker.add(() => { if (inView && (dirty || progress !== lastP)) { dirty = false; lastP = progress; frame(progress); } });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { progress = 1; dirty = true; return; }
  ScrollTrigger.create({ trigger: host, start: 'top top', end: 'bottom bottom', onUpdate: (st) => { progress = st.progress; } });
})();
