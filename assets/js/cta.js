// Home CTA behaviour: scroll-and-press hand-off to /projects, and star sparks on both boxes.
// Needs [data-cta-projects], #home-projects-card, [data-cta-sparkle]. Without JS both stay plain links.
(() => {
  const SCROLL_MS = 220;
  const NAVIGATE_MS = 350;
  const IDLE_SPARKS = 16;
  const BURST_SPARKS = 14;
  const COLORS = ['#fff', '#67e8f9', '#a78bfa', '#60a5fa', '#fde68a'];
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
  document.querySelectorAll('[data-cta-sparkle]').forEach((box) => {
    for (let i = 0; i < IDLE_SPARKS; i++) spark(box, false);
    const burst = () => {
      if (box.querySelector('.spark-burst')) return;
      for (let i = 0; i < BURST_SPARKS; i++) spark(box, true);
    };
    ['pointerenter', 'pointerdown', 'focus'].forEach((type) => box.addEventListener(type, burst));
  });
})();
