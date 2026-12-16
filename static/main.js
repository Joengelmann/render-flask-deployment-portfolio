/* =====================================================================
   Jonah Engelmann — portfolio interactions (vanilla JS, no libraries)
   ===================================================================== */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ---------------- Things that change per visit ----------------
     The site is served as static files, so these run in the browser. */
  const year = String(new Date().getFullYear());
  $$('[data-year]').forEach((el) => { el.textContent = year; });

  // Photo spots with several options show one at random. The images are
  // lazy-loaded and below the fold, so the swap happens before any download.
  $$('img[data-options]').forEach((img) => {
    try {
      const opts = JSON.parse(img.dataset.options);
      const pick = opts[Math.floor(Math.random() * opts.length)];
      if (pick && pick.src) { img.src = pick.src; img.alt = pick.alt || ''; }
    } catch (e) { /* keep the default photo */ }
  });

  /* ---------------- Theme (with circular reveal) ---------------- */
  const themeBtn = $('#theme-toggle');
  const THEME_KEY = 'theme';

  function setTheme(mode, persist) {
    root.setAttribute('data-theme', mode);
    if (persist) { try { localStorage.setItem(THEME_KEY, mode); } catch (e) {} }
    if (themeBtn) themeBtn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  setTheme(root.getAttribute('data-theme') || 'light', false);

  try {
    if (!localStorage.getItem(THEME_KEY)) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem(THEME_KEY)) setTheme(e.matches ? 'dark' : 'light', false);
      });
    }
  } catch (e) {}

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      const apply = () => setTheme(next, true);

      if (!document.startViewTransition || reduceMotion) { apply(); return; }

      const r = themeBtn.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

      // Freeze CSS color transitions so the new snapshot is final
      const style = document.createElement('style');
      style.textContent = '*,*::before,*::after{transition:none!important}';
      document.head.appendChild(style);

      const t = document.startViewTransition(apply);
      t.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
        );
      });
      t.finished.finally(() => style.remove());
    });
  }

  /* ---------------- Split headings into words ---------------- */
  function splitWords(el) {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'word';
            const inner = document.createElement('span');
            inner.className = 'word-inner';
            inner.style.setProperty('--i', i++);
            inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    };
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim());
    walk(el);
    $$('.word', el).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  }
  $$('.split').forEach(splitWords);

  /* ---------------- Reveal on scroll ---------------- */
  const revealTargets = $$('.reveal, .reveal-clip, .split, .journey');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------------- Fan panel: which Minnesota teams are in season ---------------- */
  (function () {
    const teams = $$('.fan-team[data-season]');
    if (!teams.length) return;
    const now = new Date();
    const today = (now.getMonth() + 1) * 100 + now.getDate();
    const toNum = (md) => { const [m, d] = md.split('-').map(Number); return m * 100 + d; };
    const live = [];
    teams.forEach((el) => {
      const [a, b] = (el.dataset.season || '').split('..');
      if (!a || !b) return;
      const start = toNum(a);
      const end = toNum(b);
      const inSeason = start <= end ? (today >= start && today <= end) : (today >= start || today <= end);
      el.classList.toggle('is-live', inSeason);
      const status = $('.fan-status', el);
      if (status) status.textContent = inSeason ? 'In season' : 'Off-season';
      if (inSeason) live.push(el.dataset.name);
    });
    const line = $('[data-fan-line]');
    if (line && live.length) {
      const list = live.length === 1 ? live[0]
        : live.slice(0, -1).join(', ') + ' and ' + live[live.length - 1];
      const em = document.createElement('em');
      em.textContent = list;
      line.replaceChildren('Currently cheering for the ', em, '.');
    }
  })();

  /* ---------------- Nav: scrolled state, hide on scroll, active link ---------------- */
  const nav = $('#site-header');
  const progress = $('.progress');
  let lastY = window.scrollY;

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);

    if (nav) {
      nav.classList.toggle('is-scrolled', y > 20);
      const goingDown = y > lastY + 2;
      const goingUp = y < lastY - 2;
      if (!root.classList.contains('menu-open')) {
        if (goingDown && y > 160) nav.classList.add('is-hidden');
        else if (goingUp || y < 160) nav.classList.remove('is-hidden');
      }
    }
    lastY = y;
  }

  const navLinks = $$('.nav-links a[data-nav]');
  if ('IntersectionObserver' in window) {
    const sio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.dataset.section;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('[data-section]').forEach((s) => sio.observe(s));
  }

  /* ---------------- Mobile menu ---------------- */
  const menuBtn = $('.menu-btn');
  const mobileMenu = $('#mobile-menu');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    if (menuBtn) {
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (mobileMenu) mobileMenu.setAttribute('aria-hidden', String(!open));
    if (open && nav) nav.classList.remove('is-hidden');
  }
  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  if (mobileMenu) mobileMenu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

  /* ---------------- Parallax ---------------- */
  const parallaxEls = reduceMotion ? [] : $$('[data-speed]');
  function updateParallax() {
    const vh = innerHeight;
    parallaxEls.forEach((el) => {
      const box = (el.parentElement || el).getBoundingClientRect();
      if (box.bottom < -100 || box.top > vh + 100) return;
      const delta = box.top + box.height / 2 - vh / 2;
      const speed = parseFloat(el.dataset.speed) || 0;
      let shift = -delta * speed;
      // If the element is taller than its frame, never move it past the hidden
      // margin, or the frame's background shows at the edge (small frames).
      const slack = (el.offsetHeight - box.height) / 2;
      if (slack > 0) shift = Math.max(-slack, Math.min(slack, shift));
      el.style.translate = `0 ${shift.toFixed(1)}px`;
    });
  }

  let scrollQueued = false;
  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { onScroll(); updateParallax(); scrollQueued = false; });
  }, { passive: true });
  window.addEventListener('resize', () => { onScroll(); updateParallax(); });
  onScroll();
  updateParallax();

  /* ---------------- Custom cursor ---------------- */
  const cursor = $('.cursor');
  const cursorLabel = cursor ? $('.cursor-label', cursor) : null;
  const mouse = { x: -100, y: -100 };
  const cur = { x: -100, y: -100 };
  let cursorOn = false;

  if (cursor && finePointer && !reduceMotion) {
    cursorOn = true;
    root.classList.add('has-cursor');

    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      cursor.classList.remove('is-hidden');
    }, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));

    document.addEventListener('mouseover', (e) => {
      const labelled = e.target.closest('[data-cursor]');
      const interactive = e.target.closest('a, button, [role="button"]');
      if (labelled) {
        cursor.classList.add('is-label');
        cursor.classList.remove('is-hover');
        cursorLabel.textContent = labelled.dataset.cursor;
      } else {
        cursor.classList.remove('is-label');
        cursor.classList.toggle('is-hover', !!interactive);
      }
    });
  }

  /* ---------------- Magnetic buttons ---------------- */
  if (finePointer && !reduceMotion) {
    $$('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transition = 'translate .2s ease-out, background-color .35s, color .35s, border-color .35s';
        el.style.translate = `${(dx * 0.28).toFixed(1)}px ${(dy * 0.38).toFixed(1)}px`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transition = 'translate .8s cubic-bezier(.16,1,.3,1), background-color .35s, color .35s, border-color .35s';
        el.style.translate = '0 0';
      });
    });
  }

  /* ---------------- Project index: floating preview ---------------- */
  const preview = $('.preview');
  const previewInner = preview ? $('.preview-inner', preview) : null;
  const previewImg = preview ? $('img', preview) : null;
  const pv = { x: 0, y: 0, rot: 0, active: false };

  if (preview && finePointer && !reduceMotion) {
    $$('.index-row').forEach((row) => {
      row.addEventListener('mouseenter', (e) => {
        if (previewImg.getAttribute('src') !== row.dataset.preview) previewImg.src = row.dataset.preview;
        previewInner.classList.toggle('is-logo', row.dataset.previewLogo === 'true');
        if (!pv.active) { pv.x = e.clientX; pv.y = e.clientY; }
        pv.active = true;
        preview.classList.add('is-visible');
      });
      row.addEventListener('mouseleave', () => {
        pv.active = false;
        preview.classList.remove('is-visible');
      });
    });
    window.addEventListener('scroll', () => {
      if (pv.active && !document.elementFromPoint(mouse.x, mouse.y)?.closest('.index-row')) {
        pv.active = false;
        preview.classList.remove('is-visible');
      }
    }, { passive: true });
  }

  /* ---------------- Animation loop (cursor + preview) ---------------- */
  if (cursorOn || (preview && finePointer && !reduceMotion)) {
    if (!cursorOn) {
      window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    }
    const loop = () => {
      if (cursorOn) {
        cur.x = lerp(cur.x, mouse.x, 0.38);
        cur.y = lerp(cur.y, mouse.y, 0.38);
        cursor.style.setProperty('--cx', `${cur.x.toFixed(1)}px`);
        cursor.style.setProperty('--cy', `${cur.y.toFixed(1)}px`);
      }
      if (preview) {
        const w = preview.offsetWidth || 340;
        const h = preview.offsetHeight || 255;
        const prevX = pv.x;
        pv.x = lerp(pv.x, mouse.x, 0.12);
        pv.y = lerp(pv.y, mouse.y, 0.12);
        pv.rot = lerp(pv.rot, clamp((pv.x - prevX) * 0.6, -9, 9), 0.15);
        const tx = clamp(pv.x + 40, 12, innerWidth - w - 12);
        const ty = clamp(pv.y - h / 2, 12, innerHeight - h - 12);
        preview.style.setProperty('--px', `${tx.toFixed(1)}px`);
        preview.style.setProperty('--py', `${ty.toFixed(1)}px`);
        preview.style.setProperty('--pr', `${pv.rot.toFixed(2)}deg`);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ---------------- Expand / collapse (experience + publications) ---------------- */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.toggle');
    if (!btn) return;
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('is-open', open);
    const label = $('.toggle-text', btn);
    if (label) label.textContent = open ? 'Close' : 'Details';
  });

  /* ---------------- Toast + copy to clipboard ---------------- */
  const toast = $('.toast');
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2000);
  }
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) {}
      ta.remove();
      return ok;
    }
  }
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const ok = await copyText(btn.dataset.copy);
    showToast(ok ? (btn.dataset.copyMsg || 'Copied') : 'Could not copy');
  });

  /* ---------------- Project drawer ---------------- */
  const drawer = $('#drawer');
  if (drawer) {
    const panel = $('.drawer-panel', drawer);
    const host = $('.drawer-content', drawer);
    const count = $('.drawer-count', drawer);
    const nextBtn = $('.drawer-next', drawer);
    const nextTitle = $('.drawer-next-title', drawer);
    const order = $$('template[id^="tpl-"]').map((t) => t.id.slice(4));
    let current = -1;
    let lastFocus = null;
    let closeTimer;

    const pad = (n) => String(n).padStart(2, '0');

    function render(index) {
      const slug = order[index];
      const tpl = document.getElementById(`tpl-${slug}`);
      if (!tpl) return;
      host.replaceChildren(tpl.content.cloneNode(true));
      current = index;
      if (count) count.textContent = `${pad(index + 1)} / ${pad(order.length)}`;
      const next = document.getElementById(`tpl-${order[(index + 1) % order.length]}`);
      if (nextTitle && next) nextTitle.textContent = next.dataset.title;
      panel.setAttribute('aria-label', `${tpl.dataset.title} details`);
    }

    function open(slug) {
      const index = order.indexOf(slug);
      if (index < 0) return;
      clearTimeout(closeTimer);
      lastFocus = document.activeElement;
      render(index);
      panel.scrollTop = 0;
      drawer.setAttribute('aria-hidden', 'false');
      root.classList.add('drawer-lock');
      // next frame so the slide-in transition runs
      requestAnimationFrame(() => {
        drawer.classList.add('is-open');
        panel.focus({ preventScroll: true });
      });
      if (preview) { pv.active = false; preview.classList.remove('is-visible'); }
    }

    function close() {
      if (!drawer.classList.contains('is-open')) return;
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      root.classList.remove('drawer-lock');
      closeTimer = setTimeout(() => host.replaceChildren(), 900);
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
    }

    function goNext() {
      const index = (current + 1) % order.length;
      const swap = () => { render(index); panel.scrollTop = 0; };
      if (reduceMotion || !host.animate) { swap(); return; }
      host.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-16px)' }],
        { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
        swap();
        host.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
          { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
      });
    }

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open]');
      if (trigger) { e.preventDefault(); open(trigger.dataset.open); return; }
      if (e.target.closest('[data-close]') && drawer.contains(e.target)) close();
    });
    if (nextBtn) nextBtn.addEventListener('click', goNext);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (drawer.classList.contains('is-open')) close();
        else if (root.classList.contains('menu-open')) setMenu(false);
        return;
      }
      // keep keyboard focus inside the open drawer
      if (e.key === 'Tab' && drawer.classList.contains('is-open')) {
        const focusables = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', panel);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    });
  }
})();
