(() => {
  const brand = document.querySelector('.brand');
  const header = document.querySelector('.site-header');
  if (!brand || !header) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(pointer: fine)');
  const controller = new AbortController();
  const { signal } = controller;
  const opts = { signal };

  const navToggle = header.querySelector('.nav-toggle');
  const menu = header.querySelector('nav');
  if (navToggle && menu) {
    const setNav = open => { header.classList.toggle('nav-open', open); navToggle.setAttribute('aria-expanded', String(open)); };
    navToggle.addEventListener('click', () => setNav(!header.classList.contains('nav-open')), opts);
    menu.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); }, opts);
    header.addEventListener('keydown', e => { if (e.key === 'Escape' && header.classList.contains('nav-open')) { setNav(false); navToggle.focus(); } }, opts);
    matchMedia('(min-width: 701px)').addEventListener('change', e => { if (e.matches) setNav(false); }, opts);
  }

  const pinBtn = header.querySelector('.nav-pin');
  const PIN_KEY = 'arlingkin-pin';
  let pinOn = false;
  try { pinOn = localStorage.getItem(PIN_KEY) === 'on'; } catch {}
  const applyPin = () => {
    document.documentElement.dataset.pin = pinOn ? 'on' : 'off';
    pinBtn?.setAttribute('aria-checked', String(pinOn));
    stick();
  };
  const stick = () => header.classList.toggle('is-stuck', pinOn && scrollY > 8);
  const setHeaderH = () => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
  new ResizeObserver(setHeaderH).observe(header);
  addEventListener('scroll', stick, { ...opts, passive: true });
  applyPin();
  setHeaderH();
  pinBtn?.addEventListener('click', () => {
    pinOn = !pinOn;
    applyPin();
    try { localStorage.setItem(PIN_KEY, pinOn ? 'on' : 'off'); } catch {}
  }, opts);

  let popTimeout = null;
  const pop = () => {
    brand.classList.remove('is-popping');
    void brand.offsetWidth;
    brand.classList.add('is-popping');
    clearTimeout(popTimeout);
    popTimeout = setTimeout(() => brand.classList.remove('is-popping'), 700);
  };

  brand.addEventListener('click', pop, opts);
  brand.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pop(); }, opts);

  if (finePointer.matches) {
    let glowFrame = null;
    let gx = 0, gy = 0;
    const paintGlow = () => {
      header.style.setProperty('--header-glow-x', `${gx}px`);
      header.style.setProperty('--header-glow-y', `${gy}px`);
      glowFrame = null;
    };
    header.addEventListener('pointermove', e => {
      const rect = header.getBoundingClientRect();
      gx = e.clientX - rect.left;
      gy = e.clientY - rect.top;
      header.classList.add('has-glow');
      if (glowFrame === null) glowFrame = requestAnimationFrame(paintGlow);
    }, { ...opts, passive: true });
    header.addEventListener('pointerleave', () => header.classList.remove('has-glow'), opts);
  }

  let popTimer = null;
  const startAmbient = () => {
    if (popTimer !== null || reduced.matches) return;
    popTimer = setInterval(() => { if (!brand.matches(':hover')) pop(); }, 12000);
  };
  const stopAmbient = () => { clearInterval(popTimer); popTimer = null; };
  document.addEventListener('visibilitychange', () => (document.hidden ? stopAmbient() : startAmbient()), opts);
  reduced.addEventListener('change', () => (reduced.matches ? stopAmbient() : startAmbient()), opts);
  startAmbient();

  const greeting = document.querySelector('[data-greeting]');
  const GREETINGS = {
    en: { late: 'Still awake?', morning: 'Good morning.', afternoon: 'Good afternoon.', evening: 'Good evening.', night: 'Good night.' },
    id: { late: 'Masih bangun?', morning: 'Selamat pagi.', afternoon: 'Selamat siang.', evening: 'Selamat malam.', night: 'Selamat malam.' }
  };
  const updateGreeting = () => {
    if (!greeting) return;
    const hour = new Date().getHours();
    const lang = document.documentElement.lang === 'id' ? 'id' : 'en';
    const key = hour < 5 ? 'late' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : hour < 22 ? 'evening' : 'night';
    greeting.textContent = GREETINGS[lang][key];
  };
  updateGreeting();

  const themeToggle = document.querySelector('.theme-toggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  const THEME_COLOR = { dark: '#071a3b', light: '#e8f0ff' };
  const applyTheme = theme => {
    const light = theme === 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('arlingkin-theme', theme); } catch {}
    metaTheme?.setAttribute('content', THEME_COLOR[theme]);
    metaScheme?.setAttribute('content', light ? 'light' : 'dark');
    if (!themeToggle) return;
    const label = light ? 'Switch to dark theme' : 'Switch to light theme';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
    themeToggle.querySelector('.theme-label').textContent = light ? 'LIGHT' : 'DARK';
    themeToggle.querySelector('.theme-icon').textContent = light ? '☀' : '◐';
  };
  let savedTheme = 'dark';
  try { savedTheme = localStorage.getItem('arlingkin-theme') || 'dark'; } catch {}
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');
  themeToggle?.addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'), opts);

  const progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);
  let progressFrame = null, maxScroll = 0;
  const paintProgress = () => {
    progress.style.transform = `scaleX(${maxScroll > 0 ? Math.min(scrollY / maxScroll, 1) : 0})`;
    progressFrame = null;
  };
  const scheduleProgress = () => { if (progressFrame === null) progressFrame = requestAnimationFrame(paintProgress); };
  const measureProgress = () => { maxScroll = document.documentElement.scrollHeight - innerHeight; scheduleProgress(); };
  const progressObserver = 'ResizeObserver' in window ? new ResizeObserver(measureProgress) : null;
  progressObserver?.observe(document.body);
  addEventListener('scroll', scheduleProgress, { ...opts, passive: true });
  addEventListener('resize', measureProgress, opts);
  measureProgress();

  const marqueeWrap = document.querySelector('[data-marquee]');
  const firstTrack = marqueeWrap?.querySelector('.tool-marquee-track');
  let marqueeObserver = null;
  if (firstTrack && !firstTrack.dataset.ready) {
    const softenClone = (node, isDuplicate) => {
      const clone = node.cloneNode(true);
      clone.tabIndex = -1;
      clone.setAttribute('aria-hidden', 'true');
      if (isDuplicate) clone.dataset.clone = '1';
      return clone;
    };
    const reverseTrack = firstTrack.cloneNode(false);
    reverseTrack.className = 'tool-marquee-track is-reverse';
    reverseTrack.setAttribute('aria-hidden', 'true');
    [...firstTrack.children].reverse().forEach(chip => reverseTrack.appendChild(softenClone(chip, false)));
    marqueeWrap.appendChild(reverseTrack);
    marqueeWrap.querySelectorAll('.tool-marquee-track').forEach(track => {
      track.dataset.ready = '1';
      [...track.children].forEach(chip => track.appendChild(softenClone(chip, true)));
    });

    let spotFrame = null;
    marqueeWrap.addEventListener('pointermove', e => {
      const chip = e.target.closest('.tool-chip');
      if (!chip || spotFrame !== null) return;
      const { clientX, clientY } = e;
      spotFrame = requestAnimationFrame(() => {
        const rect = chip.getBoundingClientRect();
        chip.style.setProperty('--px', `${clientX - rect.left}px`);
        chip.style.setProperty('--py', `${clientY - rect.top}px`);
        spotFrame = null;
      });
    }, { ...opts, passive: true });

    if ('IntersectionObserver' in window) {
      marqueeObserver = new IntersectionObserver(([entry]) => {
        marqueeWrap.classList.toggle('is-offscreen', !entry.isIntersecting);
      });
      marqueeObserver.observe(marqueeWrap);
    }
  }

  document.querySelectorAll('.cta, .read-link, .project-link').forEach(el => {
    el.addEventListener('pointerdown', () => {
      el.classList.remove('is-pressed');
      void el.offsetWidth;
      el.classList.add('is-pressed');
    }, opts);
  });

  document.querySelectorAll('[data-current-path]').forEach(el => {
    el.textContent = decodeURIComponent(location.pathname).slice(0, 48);
  });

  document.addEventListener('arlingkin:langchange', updateGreeting, opts);

  addEventListener('pagehide', e => {
    if (e.persisted) return;
    stopAmbient();
    clearTimeout(popTimeout);
    if (progressFrame !== null) cancelAnimationFrame(progressFrame);
    progressObserver?.disconnect();
    marqueeObserver?.disconnect();
    controller.abort();
  }, { once: true });
})();

(() => {
  const KEY = 'arlingkin-bg';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const opts = { signal: controller.signal };
  let channel = null;
  try { channel = new BroadcastChannel(KEY); } catch {}

  const rand = (min, max) => min + Math.random() * (max - min);
  const idle = cb => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 1000 }) : setTimeout(cb, 150));
  const isPalette = v => v && [v.a, v.b, v.c].every(Number.isFinite);
  let current = { a: 158, b: 196, c: 330 };
  let alt = false;

  const setVars = (prefix, palette) => {
    root.style.setProperty(`${prefix}a`, palette.a);
    root.style.setProperty(`${prefix}b`, palette.b);
    root.style.setProperty(`${prefix}c`, palette.c);
  };

  let swapping = false, swapTimer = null;
  const paint = palette => {
    if (swapping) return false;
    swapping = true;
    current = palette;
    alt = !alt;
    setVars(alt ? '--bg2-' : '--bg-', palette);
    root.classList.add('bg-swap');
    root.style.setProperty('--acc-h', palette.a);
    root.classList.toggle('bg-alt', alt);
    swapTimer = setTimeout(() => { root.classList.remove('bg-swap'); swapping = false; }, 1900);
    return true;
  };

  const paintInstant = palette => {
    root.classList.add('bg-instant');
    current = palette;
    root.style.setProperty('--acc-h', palette.a);
    alt = false;
    setVars('--bg-', palette);
    setVars('--bg2-', palette);
    root.classList.remove('bg-alt');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('bg-instant')));
  };

  const readStored = () => {
    try {
      const value = JSON.parse(localStorage.getItem(KEY));
      return isPalette(value) ? value : null;
    } catch { return null; }
  };

  const pickHue = () => {
    let hue = 0;
    for (let i = 0; i < 6; i++) {
      hue = rand(0, 305);
      if (hue > 195) hue += 60;
      const diff = Math.abs(hue - current.a) % 360;
      if (Math.min(diff, 360 - diff) >= 50) break;
    }
    return Math.round(hue);
  };

  const nextPalette = () => {
    const a = pickHue();
    return { a, b: Math.round(a + rand(28, 70)), c: Math.round(a + rand(150, 210)) };
  };

  const shuffle = () => {
    if (document.hidden) return;
    const palette = nextPalette();
    if (!paint(palette)) return;
    try { localStorage.setItem(KEY, JSON.stringify(palette)); } catch {}
    channel?.postMessage(palette);
  };

  const receive = palette => {
    if (isPalette(palette) && palette.a !== current.a) paint(palette);
  };

  const stored = readStored();
  paintInstant(stored || current);


  channel?.addEventListener('message', e => receive(e.data), opts);
  addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    try { receive(JSON.parse(e.newValue)); } catch {}
  }, opts);

  if (!reduced.matches) {
    let lastY = scrollY, dir = 0, travelled = 0, lastChange = 0, frame = null;
    const step = () => {
      frame = null;
      const y = scrollY;
      const delta = y - lastY;
      lastY = y;
      if (!delta) return;
      const nextDir = Math.sign(delta);
      if (nextDir !== dir) { dir = nextDir; travelled = 0; }
      travelled += Math.abs(delta);
      const now = performance.now();
      if (travelled >= Math.max(360, innerHeight * .6) && now - lastChange > 3000) {
        travelled = 0;
        lastChange = now;
        idle(shuffle);
      }
    };
    addEventListener('scroll', () => { if (frame === null) frame = requestAnimationFrame(step); }, { ...opts, passive: true });
  }

  addEventListener('pagehide', e => {
    if (e.persisted) return;
    clearTimeout(swapTimer);
    channel?.close();
    controller.abort();
  }, { once: true });
})();

(() => {
  if (HTMLScriptElement.supports?.('speculationrules')) return;
  const controller = new AbortController();
  const seen = new Set();
  const prefetch = event => {
    const link = event.target.closest?.('a[href^="/"]');
    if (!link || link.target === '_blank' || seen.has(link.pathname)) return;
    seen.add(link.pathname);
    const tag = document.createElement('link');
    tag.rel = 'prefetch';
    tag.href = link.href;
    document.head.appendChild(tag);
  };
  const opts = { signal: controller.signal, passive: true, capture: true };
  document.addEventListener('pointerover', prefetch, opts);
  document.addEventListener('touchstart', prefetch, opts);
  document.addEventListener('focusin', prefetch, opts);
  addEventListener('pagehide', e => e.persisted || controller.abort(), { once: true });
})();

(() => {
  const finePointer = matchMedia('(pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const opts = { signal: controller.signal, passive: true };
  const SPOT = '.article, .skill, .icon-card, .auto-card, .contact-card, .project-row';
  const GLOW_CARD = '.skill, .icon-card, .contact-card';
  const MAGNET = '.cta, .read-link, .to-top, .footer-copy, .theme-toggle';
  let glow = null, frame = null, last = null, magnet = null, glowOn = false, live = 0;

  const resetMagnet = () => {
    if (!magnet) return;
    magnet.style.translate = '';
    magnet = null;
  };

  const render = () => {
    frame = null;
    if (!last) return;
    const { x, y, target } = last;
    if (glow) {
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!glowOn) { glowOn = true; glow.classList.add('on'); }
    }
    const card = target?.closest?.(SPOT);
    const cardRect = card ? card.getBoundingClientRect() : null;
    const el = !reduced.matches ? target?.closest?.(MAGNET) : null;
    const elRect = el ? el.getBoundingClientRect() : null;

    if (card && cardRect) {
      const px = `${x - cardRect.left}px`;
      const py = `${y - cardRect.top}px`;
      card.style.setProperty('--px', px);
      card.style.setProperty('--py', py);
      if (card.matches(GLOW_CARD)) {
        card.style.setProperty('--mx', px);
        card.style.setProperty('--my', py);
      }
    }
    if (reduced.matches) return;
    if (el !== magnet) resetMagnet();
    if (!el || !elRect) return;
    const dx = (x - elRect.left - elRect.width / 2) / elRect.width;
    const dy = (y - elRect.top - elRect.height / 2) / elRect.height;
    el.style.translate = `${(dx * 10).toFixed(1)}px ${(dy * 8).toFixed(1)}px`;
    magnet = el;
  };

  if (finePointer.matches) {
    if (!reduced.matches) {
      glow = document.createElement('div');
      glow.className = 'cursor-glow';
      glow.setAttribute('aria-hidden', 'true');
      document.body.appendChild(glow);
    }
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      last = { x: e.clientX, y: e.clientY, target: e.target };
      if (frame === null) frame = requestAnimationFrame(render);
    }, opts);
    document.documentElement.addEventListener('pointerleave', () => {
      resetMagnet();
      glowOn = false;
      glow?.classList.remove('on');
    }, opts);
  }

  const burst = (x, y) => {
    if (live >= 5) return;
    live += 1;
    const wrap = document.createElement('span');
    wrap.className = 'burst';
    wrap.style.left = `${x}px`;
    wrap.style.top = `${y}px`;
    const count = 8;
    const offset = Math.random() * 45;
    for (let i = 0; i < count; i++) {
      const spark = document.createElement('i');
      const angle = ((i * 360) / count + offset) * Math.PI / 180;
      const dist = 24 + Math.random() * 22;
      spark.style.setProperty('--x', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      spark.style.setProperty('--y', `${(Math.sin(angle) * dist).toFixed(1)}px`);
      wrap.appendChild(spark);
    }
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      wrap.remove();
      live -= 1;
    };
    wrap.addEventListener('animationend', e => { if (e.target === wrap) end(); });
    setTimeout(end, 1200);
    document.body.appendChild(wrap);
  };

  document.addEventListener('pointerdown', e => {
    if (reduced.matches || e.button > 0) return;
    if (e.target.closest?.('a, button')) burst(e.clientX, e.clientY);
  }, opts);

  addEventListener('pagehide', e => {
    if (e.persisted) return;
    if (frame !== null) cancelAnimationFrame(frame);
    glow?.remove();
    controller.abort();
  }, { once: true });
})();

(() => {
  const footer = document.querySelector('.site-footer');
  if (!footer) return;
  const origin = document.currentScript?.src || `${location.origin}/assets/js/interactive.js`;
  const asset = rel => new URL(rel, origin).href;
  let started = false;
  const load = () => {
    if (started) return;
    started = true;
    const run = () => {
      const script = document.createElement('script');
      script.src = asset('footer-fx.min.js');
      script.async = true;
      document.body.append(script);
    };
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = asset('../css/footer-fx.min.css');
    css.onload = css.onerror = run;
    document.head.append(css);
  };
  if (!('IntersectionObserver' in window)) { load(); return; }
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); load(); }
  }, { rootMargin: '0px 0px 800px 0px' });
  io.observe(footer);
  addEventListener('pagehide', e => e.persisted || io.disconnect(), { once: true });
})();

(() => {
  const header = document.querySelector('.site-header');
  if (!header || document.querySelector('.nf')) return;
  let segs;
  try { segs = decodeURIComponent(location.pathname).replace(/\.html$/, '').split('/').filter(Boolean); } catch { return; }
  if (segs[segs.length - 1] === 'index') segs.pop();
  if (!segs.length) return;
  const trail = document.createElement('nav');
  trail.className = 'crumbs';
  trail.setAttribute('aria-label', 'Breadcrumb');
  const ol = document.createElement('ol');
  const add = (label, href, key) => {
    const li = document.createElement('li');
    const el = document.createElement(href ? 'a' : 'span');
    if (href) el.href = href; else el.setAttribute('aria-current', 'page');
    if (key && typeof T !== 'undefined' && T[key]) el.setAttribute('data-i18n', key);
    el.textContent = label;
    li.appendChild(el);
    ol.appendChild(li);
  };
  add('home', '/', 'nav.home');
  segs.forEach((seg, i) => {
    const key = `nav.${seg}`;
    const known = typeof T !== 'undefined' && T[key] && i === 0;
    add(known ? T[key].en : seg, i < segs.length - 1 ? `/${segs.slice(0, i + 1).join('/')}` : null, known ? key : null);
  });
  trail.appendChild(ol);
  header.insertAdjacentElement('afterend', trail);
})();

(() => {
  const controller = new AbortController();
  const { signal } = controller;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'back-top-fab';
  btn.textContent = '↑';
  const syncLabel = () => {
    const label = document.documentElement.lang === 'id' ? 'Kembali ke atas' : 'Back to top';
    btn.setAttribute('aria-label', label);
    btn.title = label;
  };
  syncLabel();
  document.body.appendChild(btn);

  let ticking = false;
  const update = () => {
    btn.classList.toggle('is-visible', scrollY > 420);
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { signal, passive: true });
  btn.addEventListener('click', () => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }, { signal });
  document.addEventListener('arlingkin:langchange', syncLabel, { signal });
  addEventListener('pagehide', e => {
    if (e.persisted) return;
    btn.remove();
    controller.abort();
  }, { once: true });
  update();
})();

(() => {
  if (!('IntersectionObserver' in window)) return;
  // The margin restarts a block just before it scrolls into view.
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => e.target.classList.toggle('anim-off', !e.isIntersecting));
  }, { rootMargin: '120px 0px' });
  document.querySelectorAll('main > *, .site-footer').forEach(el => io.observe(el));
})();
