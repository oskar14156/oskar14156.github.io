/* Site menu: a button at the top left of every page opens a panel with every app and section. */
(function () {
  const header = document.querySelector('.pf-header');
  if (!header || document.querySelector('.pf-menu-btn')) return;
  const apps = [['voyeva', 'Voyeva', 'Travel'], ['novus', 'Novus', 'Training'], ['stub', 'Stub', 'Receipts'],
    ['unscroll', 'Unscroll', 'Screen time'], ['riseproof', 'RiseProof', 'Alarm'], ['vbg', 'Video Background Remover', 'Video']];
  const here = location.pathname;
  // The portfolio (personal, for job applications) keeps its own menu; every other page is the
  // MONTEVIER company site, whose app links go to the product pages.
  const portfolio = here.startsWith('/developer/') || location.hostname.startsWith('oskarpolster.');
  const company = { voyeva: '/voyeva/', novus: '/novus/', stub: '/stub/', unscroll: '/unscroll/', riseproof: '/riseproof/', vbg: '/ai-video-background-remover/' };
  const appHref = (s) => portfolio ? `/developer/${s}/` : company[s];
  const founder = 'https://oskarpolster.montevier.com/';
  const btn = document.createElement('button');
  header.classList.add('has-menu');
  btn.type = 'button'; btn.className = 'pf-menu-btn'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'pf-menu'); btn.setAttribute('aria-label', 'Menu');
  btn.innerHTML = '<span class="pf-menu-icon" aria-hidden="true"><i></i><i></i></span><span class="pf-menu-label">Menu</span>';
  header.insertBefore(btn, header.firstChild);

  const menu = document.createElement('div');
  menu.className = 'pf-menu'; menu.id = 'pf-menu'; menu.hidden = true;
  menu.innerHTML = `<div class="pf-menu-backdrop" data-close></div>
  <nav class="pf-menu-panel" aria-label="Site menu" data-lenis-prevent>
    <button type="button" class="pf-menu-close" data-close aria-label="Close menu">Close</button>
    <p class="pf-menu-group">Apps</p>
    <ul class="pf-menu-apps">${apps.map(([s, n, k]) => `<li><a href="${appHref(s)}"${here.startsWith(appHref(s)) ? ' aria-current="page"' : ''}><img src="/developer/shots/icons/${s}.png" alt="" width="36" height="36" loading="lazy" decoding="async"><span>${n}</span><small>${k}</small></a></li>`).join('')}</ul>
    <p class="pf-menu-group">Tooling</p>
    <ul class="pf-menu-links"><li><a href="/developer/appreleaser/"${here.startsWith('/developer/appreleaser') ? ' aria-current="page"' : ''}>AppReleaser</a></li></ul>
    ${portfolio ? `<p class="pf-menu-group">Portfolio</p>
    <ul class="pf-menu-links">
      <li><a href="/developer/#work">All apps</a></li><li><a href="/developer/#path">How I got here</a></li>
      <li><a href="/developer/#practice">How I ship</a></li><li><a href="/developer/#tools">Side projects</a></li>
      <li><a href="/developer/#colophon">Built with</a></li><li><a href="/developer/#contact">Contact</a></li>
      <li><a href="https://montevier.com/">MONTEVIER</a></li>
    </ul>` : `<p class="pf-menu-group">MONTEVIER</p>
    <ul class="pf-menu-links">
      <li><a href="/#apps">All apps</a></li><li><a href="/#tools">Small tools</a></li>
      <li><a href="${founder}#work">Case studies</a></li><li><a href="${founder}">Founder</a></li>
      <li><a href="mailto:contact@montevier.com">Contact</a></li><li><a href="/impressum/">Impressum</a></li>
      <li><a href="/">Home</a></li>
    </ul>`}
    <p class="pf-menu-foot"><a href="https://play.google.com/store/apps/developer?id=Oskar+Polster" target="_blank" rel="noopener noreferrer">Google Play ↗</a>${portfolio ? ' · <a href="https://github.com/oskar14156" target="_blank" rel="noopener noreferrer">GitHub ↗</a>' : ''}</p>
  </nav>`;
  document.body.appendChild(menu);

  let lastFocus = null;
  const open = () => {
    lastFocus = document.activeElement; menu.hidden = false;
    if (window.pfLenis) window.pfLenis.stop();
    requestAnimationFrame(() => menu.classList.add('is-open'));
    btn.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('pf-menu-open');
    menu.querySelector('.pf-menu-close').focus();
  };
  const close = (skipFocus = false) => {
    menu.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('pf-menu-open');
    if (window.pfLenis) window.pfLenis.start();
    setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 450);
    if (!skipFocus && lastFocus) lastFocus.focus();
  };
  btn.addEventListener('click', () => (menu.classList.contains('is-open') ? close() : open()));
  menu.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (link) {
      if (link.hash && link.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) {
        const target = document.querySelector(link.hash);
        if (target) {
          e.preventDefault();
          close(true);
          if (window.pfScrollTo) window.pfScrollTo(target);
          else target.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      close(true);
      return;
    }
    if (e.target.closest('[data-close]')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (!menu.classList.contains('is-open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    const focusables = [...menu.querySelectorAll('button:not([disabled]), a[href]')];
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();
