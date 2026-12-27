window.SKILL_VALUES = {
  javascript:  64,
  python:      36,
  java:        40,
  html5:       87,

  tailwindcss: 53,
  nextjs:      42,
  css3:        67,
  vscode:      68,

  claude:      84,
  gemini:      85,
  antigravity: 82,
  opencode:    80,
  termux:      84,
  github:      89,
  git:         66,

  firebase:    57,
  supabase:    26,
  vercel:      87,
  netlify:     76,
  onesignal:   69,
  devops:      90,
};

(() => {
  const cards = document.querySelectorAll('.skill[data-skill]');
  if (!cards.length) return;
  const controller = new AbortController();
  const { signal } = controller;

  const setAria = (card, base, value) => {
    const unit = document.documentElement.lang === 'id' ? 'dari 100' : 'of 100';
    card.setAttribute('aria-label', `${base}, ${value} ${unit}`);
  };

  const items = [];
  cards.forEach((card) => {
    const raw = Number(window.SKILL_VALUES[card.dataset.skill]);
    if (!Number.isFinite(raw)) return;
    const value = Math.min(100, Math.max(0, Math.round(raw)));
    const base = card.getAttribute('aria-label') || card.dataset.skill;
    const fill = card.querySelector('.bar i');
    if (fill) fill.style.width = `${value}%`;
    const label = document.createElement('span');
    label.className = 'skill-val';
    label.textContent = value;
    card.style.setProperty('--v', value);
    setAria(card, base, value);
    card.appendChild(label);
    items.push([card, base, value]);

    let t;
    const on = () => card.classList.add('lit');
    const off = () => card.classList.remove('lit');
    card.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') on(); }, { signal });
    card.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') off(); }, { signal });
    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      clearTimeout(t); on();
      t = setTimeout(off, 2200);
    }, { signal });
    card.addEventListener('focus', on, { signal });
    card.addEventListener('blur', off, { signal });
  });

  document.addEventListener('arlingkin:langchange', () => {
    items.forEach(([card, base, value]) => setAria(card, base, value));
  }, { signal });
  addEventListener('pagehide', e => e.persisted || controller.abort(), { once: true });
})();
