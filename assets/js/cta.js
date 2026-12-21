// Home CTA behaviour: scroll-and-press hand-off to /projects, and animated backgrounds (rockets and bulbs, shooting stars).
// Needs [data-cta-projects], #home-projects-card, [data-cta-fx]. Without JS both stay plain links.
(() => {
  const SCROLL_MS = 300;
  const NAVIGATE_MS = 440;
  const IDLE_SPARKS = 16;
  const BURST_SPARKS = 14;
  const COLORS = ['#fff', '#67e8f9', '#a78bfa', '#60a5fa', '#fde68a'];
  const METEORS = 7;
  const svg = (...paths) => `<svg viewBox="0 0 24 24" fill="currentColor">${paths.map((d) => `<path fill-rule="evenodd" d="${d}"/>`).join('')}</svg>`;
  const ROCKET = svg('M9.315 7.584C12.195 3.883 16.695 1.5 21.75 1.5a.75.75 0 0 1 .75.75c0 5.056-2.383 9.555-6.084 12.436A6.75 6.75 0 0 1 9.75 22.5a.75.75 0 0 1-.75-.75v-4.131A15.838 15.838 0 0 1 6.382 15H2.25a.75.75 0 0 1-.75-.75 6.75 6.75 0 0 1 7.815-6.666ZM15 6.75a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5Z','M5.26 17.242a.75.75 0 1 0-.897-1.203 5.243 5.243 0 0 0-2.05 5.022.75.75 0 0 0 .625.627 5.243 5.243 0 0 0 5.022-2.051.75.75 0 1 0-1.202-.897 3.744 3.744 0 0 1-3.008 1.51c0-1.23.592-2.323 1.51-3.008Z');
  const BULB = svg('M12 .75a8.25 8.25 0 0 0-4.135 15.39c.686.398 1.115 1.008 1.134 1.623a.75.75 0 0 0 .577.706c.352.083.71.148 1.074.195.323.041.6-.218.6-.544v-4.661a6.714 6.714 0 0 1-.937-.171.75.75 0 1 1 .374-1.453 5.261 5.261 0 0 0 2.626 0 .75.75 0 1 1 .374 1.452 6.712 6.712 0 0 1-.937.172v4.66c0 .327.277.586.6.545.364-.047.722-.112 1.074-.195a.75.75 0 0 0 .577-.706c.02-.615.448-1.225 1.134-1.623A8.25 8.25 0 0 0 12 .75Z','M9.013 19.9a.75.75 0 0 1 .877-.597 11.319 11.319 0 0 0 4.22 0 .75.75 0 1 1 .28 1.473 12.819 12.819 0 0 1-4.78 0 .75.75 0 0 1-.597-.876ZM9.754 22.344a.75.75 0 0 1 .824-.668 13.682 13.682 0 0 0 2.844 0 .75.75 0 1 1 .156 1.492 15.156 15.156 0 0 1-3.156 0 .75.75 0 0 1-.668-.824Z');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const link = document.querySelector('[data-cta-projects]');
  const card = document.getElementById('home-projects-card');
  if (link && card) {
    let frame = 0;
    let timer = 0;
    let busy = false;
    addEventListener('pageshow', () => { // back/forward cache restore
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      busy = false;
      card.classList.remove('is-pressed');
      link.classList.remove('is-launch');
    });
    link.addEventListener('click', (e) => {
      if (reduced.matches || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); // also tells main.js's page transition to skip this click
      if (busy) return;
      busy = true;
      link.classList.add('is-launch');
      card.classList.add('in', 'reveal-instant');
      const from = scrollY;
      const box = card.getBoundingClientRect();
      const to = Math.max(0, from + box.top - (innerHeight - box.height) / 2);
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, Math.max(0, (now - start) / SCROLL_MS));
        scrollTo({ top: from + (to - from) * (1 - (1 - p) ** 3), behavior: 'instant' });
        if (p < 1) frame = requestAnimationFrame(step);
        else card.classList.add('is-pressed');
      };
      frame = requestAnimationFrame(step);
      timer = setTimeout(() => { location.href = link.href; }, NAVIGATE_MS);
    });
  }

  if (reduced.matches) return;
  const rand = (min, max) => min + Math.random() * (max - min);
  const spark = (box, burst) => {
    const el = document.createElement('i');
    el.className = burst ? 'spark spark-burst' : 'spark';
    el.setAttribute('aria-hidden', 'true');
    const angle = rand(0, Math.PI * 2);
    const reach = burst ? rand(70, 180) : rand(14, 44);
    const vars = {
      '--x': burst ? '50%' : `${rand(4, 94)}%`,
      '--y': burst ? '50%' : `${rand(6, 90)}%`,
      '--s': `${rand(6, 15)}px`,
      '--c': COLORS[Math.floor(rand(0, COLORS.length))],
      '--dx': `${Math.cos(angle) * reach}px`,
      '--dy': `${Math.sin(angle) * reach}px`,
      '--t': `${burst ? rand(.45, .8) : rand(1.6, 3)}s`,
      '--w': `${burst ? 0 : rand(0, 2)}s`,
    };
    Object.entries(vars).forEach(([name, value]) => el.style.setProperty(name, value));
    if (burst) el.addEventListener('animationend', () => el.remove(), { once: true });
    box.append(el);
  };
  const setVars = (el, vars) => Object.entries(vars).forEach(([name, value]) => el.style.setProperty(name, value));
  const node = (parent, className, vars = {}, html = '') => {
    const el = document.createElement('span');
    el.className = className;
    el.innerHTML = html; // constant markup from this file only
    setVars(el, vars);
    parent.append(el);
    return el;
  };
  const space = (layer) => {
    [[2, 26, 3.2, 0], [34, 18, 4.4, 1.1], [62, 34, 2.6, .5]].forEach(([x, size, time, wait]) => {
      const rocket = node(layer, 'rocket', { '--x': `${x}%`, '--s': `${size}px`, '--t': `${time}s`, '--w': `${wait}s` });
      [0, .3, .6].forEach((lag) => node(rocket, 'fog', { '--w': `${lag}s` }));
      rocket.insertAdjacentHTML('beforeend', ROCKET);
    });
    [[72, 8, 30, 2.2, 0], [86, 46, 22, 3, .8], [52, 6, 18, 2.6, 1.6]].forEach(([x, y, size, time, wait]) => {
      node(layer, 'bulb', { '--x': `${x}%`, '--y': `${y}%`, '--s': `${size}px`, '--t': `${time}s`, '--w': `${wait}s` }, BULB);
    });
  };
  const aim = () => ({ '--x': `${rand(0, 90)}%`, '--y': `${rand(0, 80)}%`, '--a': `${rand(0, 360)}deg` });
  const meteor = (layer) => {
    const path = node(layer, 'meteor', aim());
    const tail = document.createElement('i');
    setVars(tail, {
      '--s': `${rand(24, 60)}px`, '--d': `${rand(70, 190)}px`, '--t': `${rand(1.1, 2.6)}s`, '--w': `${rand(0, 2.5)}s`,
      '--c': COLORS[Math.floor(rand(0, COLORS.length))],
    });
    tail.addEventListener('animationiteration', () => setVars(path, aim())); // new direction each fall
    path.append(tail);
  };
  document.querySelectorAll('[data-cta-fx]').forEach((box) => {
    const layer = document.createElement('span');
    layer.className = 'cta-fx';
    layer.setAttribute('aria-hidden', 'true');
    box.prepend(layer);
    if (box.dataset.ctaFx === 'space') {
      space(layer);
      for (let i = 0; i < IDLE_SPARKS; i++) spark(box, false);
    } else {
      for (let i = 0; i < METEORS; i++) meteor(layer);
    }
    const burst = () => {
      if (box.querySelector('.spark-burst')) return;
      for (let i = 0; i < BURST_SPARKS; i++) spark(box, true);
    };
    ['pointerenter', 'pointerdown', 'focus'].forEach((type) => box.addEventListener(type, burst));
  });
})();
