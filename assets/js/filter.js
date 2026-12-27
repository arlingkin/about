(() => {
  const root = document.querySelector('[data-filter]');
  if (!root) return;

  const input = root.querySelector('[data-filter-q]');
  const chips = [...root.querySelectorAll('[data-filter-tag]')];
  const groups = [...root.querySelectorAll('[data-filter-group]')];
  const idle = [...root.querySelectorAll('[data-filter-idle]')];
  const countEl = root.querySelector('[data-filter-count]');
  const emptyEl = root.querySelector('[data-filter-empty]');
  const moreBtn = root.querySelector('[data-filter-more]');
  const moreWrap = moreBtn?.closest('.filter-more') || root.querySelector('.filter-more');
  const clearBtn = root.querySelector('[data-filter-clear]');
  const searchWrap = root.querySelector('[data-filter-search]');
  const searchBtn = root.querySelector('[data-filter-search-toggle]');
  const searchClear = root.querySelector('[data-filter-search-clear]');
  const panel = root.querySelector('[data-filter-panel]');
  const panelBtn = root.querySelector('[data-filter-panel-toggle]');
  const PAGE = Math.max(1, Number(root.dataset.page) || 8);
  const noun = root.dataset.noun || 'items';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const opts = { signal: controller.signal };

  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const lang = () => (document.documentElement.lang === 'id' ? 'id' : 'en');
  const tr = (key, fallback) => {
    const entry = typeof T !== 'undefined' ? T[key] : null;
    return (entry && (entry[lang()] || entry.en)) || fallback;
  };
  const rows = [...root.querySelectorAll('[data-item]')].map(el => ({
    el,
    q: norm(el.dataset.q),
    tags: (el.dataset.tags || '').split(/\s+/).filter(Boolean),
    group: el.closest('[data-filter-group]')
  }));

  const params = new URLSearchParams(location.search);
  let tag = params.get('tag') || '';
  if (!chips.some(c => c.dataset.filterTag === tag)) tag = '';
  if (input) input.value = params.get('q') || '';
  let page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  let showAll = false;
  let first = true;

  let pagNav = null;
  if (moreWrap) {
    if (moreBtn) moreBtn.hidden = true;
    pagNav = document.createElement('nav');
    pagNav.className = 'pagination';
    pagNav.hidden = true;
    moreWrap.appendChild(pagNav);
  }

  chips.forEach(chip => {
    const id = chip.dataset.filterTag;
    chip.dataset.n = id ? rows.filter(r => r.tags.includes(id)).length : rows.length;
  });

  chips.forEach((chip, i) => chip.style.setProperty('--i', i));

  let ignoreBlur = false;
  const setSearch = (open, focus) => {
    if (!searchWrap || !input) return;
    searchWrap.classList.toggle('open', open);
    searchBtn.setAttribute('aria-expanded', String(open));
    input.inert = !open;
    if (open && focus) input.focus();
  };
  const setPanel = open => {
    if (!panel || !panelBtn) return;
    panel.classList.toggle('open', open);
    panel.inert = !open;
    panelBtn.setAttribute('aria-expanded', String(open));
  };

  const pop = (el, idx = 0) => {
    el.classList.remove('filter-pop');
    el.style.setProperty('--pop-i', Math.min(idx, 6));
    requestAnimationFrame(() => {
      if (controller.signal.aborted || el.hidden) return;
      el.classList.add('filter-pop');
      const done = () => {
        el.classList.remove('filter-pop');
        el.style.removeProperty('--pop-i');
      };
      el.addEventListener('animationend', done, { once: true, signal: controller.signal });
    });
  };

  const syncUrl = q => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (tag) next.set('tag', tag);
    if (page > 1 && !showAll) next.set('page', String(page));
    const keepLang = new URLSearchParams(location.search).get('lang');
    if (keepLang) next.set('lang', keepLang);
    const qs = next.toString();
    history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  };

  const texts = () => {
    if (input) {
      input.placeholder = tr(input.dataset.ph, input.placeholder);
      input.setAttribute('aria-label', tr('filter.label', 'Search'));
    }
    if (searchBtn) { const l = tr('filter.label', 'Search'); searchBtn.setAttribute('aria-label', l); searchBtn.title = `${l} (/)`; }
    if (searchClear) { const l = tr('filter.clearq', 'Clear search'); searchClear.setAttribute('aria-label', l); searchClear.title = l; }
  };

  const renderPagination = (totalPages, pagedTotal) => {
    if (!pagNav) return;
    pagNav.setAttribute('aria-label', tr('filter.pagelabel', 'Pagination'));
    if (pagedTotal <= PAGE) {
      pagNav.hidden = true;
      pagNav.innerHTML = '';
      return;
    }
    pagNav.hidden = false;
    if (showAll) {
      pagNav.innerHTML = `<button class="page-btn page-toggle" type="button" data-page-toggle>${tr('filter.paged', 'Show pages')}</button>`;
      return;
    }
    const nums = [];
    for (let i = 1; i <= totalPages; i++) {
      if (totalPages <= 7 || i === 1 || i === totalPages || Math.abs(i - page) <= 1) nums.push(i);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    const pageButtons = nums.map(n => n === '…'
      ? '<span class="page-ellipsis" aria-hidden="true">…</span>'
      : `<button class="page-btn${n === page ? ' is-active' : ''}" type="button" data-page-num="${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`
    ).join('');
    pagNav.innerHTML = [
      `<button class="page-btn page-prev" type="button" data-page-nav="prev"${page <= 1 ? ' disabled' : ''}>${tr('filter.prev', '← Prev')}</button>`,
      `<div class="page-nums">${pageButtons}</div>`,
      `<button class="page-btn page-next" type="button" data-page-nav="next"${page >= totalPages ? ' disabled' : ''}>${tr('filter.next', 'Next →')}</button>`,
      `<button class="page-btn page-toggle" type="button" data-page-toggle>${tr('filter.showall', 'Show all')} (${pagedTotal})</button>`
    ].join('');
  };

  const render = (scrollToPaged = false) => {
    const raw = input ? input.value.trim() : '';
    const terms = norm(raw).split(/\s+/).filter(Boolean);
    const active = terms.length > 0 || tag !== '';
    const matched = rows.filter(r => (!tag || r.tags.includes(tag)) && terms.every(t => r.q.includes(t)));
    const shown = new Set(matched);
    const pagedGroups = groups.filter(g => g.hasAttribute('data-paged'));
    const pagedRows = matched.filter(r => pagedGroups.includes(r.group));
    const totalPages = Math.max(1, Math.ceil(pagedRows.length / PAGE));
    if (page > totalPages) page = totalPages;

    if (!showAll && pagedRows.length > PAGE) {
      const start = (page - 1) * PAGE;
      const end = start + PAGE;
      pagedRows.forEach((r, idx) => {
        if (idx < start || idx >= end) shown.delete(r);
      });
    }

    let popIdx = 0;
    const toPop = [];
    rows.forEach(r => {
      const visible = shown.has(r);
      const wasHidden = r.el.hidden;
      r.el.hidden = !visible;
      if (visible) {
        r.el.classList.add('in');
        if (wasHidden && !first) toPop.push([r.el, popIdx++]);
      }
    });
    toPop.forEach(([el, idx]) => pop(el, idx));
    groups.forEach(g => { g.hidden = !rows.some(r => r.group === g && shown.has(r)); });
    idle.forEach(el => { el.hidden = active; });
    renderPagination(totalPages, pagedRows.length);
    if (emptyEl) emptyEl.hidden = shown.size > 0;
    if (countEl) {
      let text = tr(`filter.count.${noun}`, 'Showing {n} of {t}').replace('{n}', shown.size).replace('{t}', rows.length);
      if (!showAll && totalPages > 1) {
        text += ` · ${tr('filter.page', 'Page {p} of {n}').replace('{p}', page).replace('{n}', totalPages)}`;
      }
      if (countEl.textContent !== text) {
        countEl.textContent = text;
        if (!first && !reduce.matches) countEl.animate([{ opacity: .35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      }
    }
    chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.filterTag === tag)));
    syncUrl(raw);
    if (searchClear) searchClear.hidden = raw === '';
    if (panelBtn) panelBtn.dataset.active = tag ? '1' : '';
    if (scrollToPaged && pagedGroups[0]) {
      pagedGroups[0].scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'nearest' });
    }
    first = false;
  };

  let inputFrame = null;
  const scheduleRender = () => {
    if (inputFrame !== null) return;
    inputFrame = requestAnimationFrame(() => {
      inputFrame = null;
      render();
    });
  };

  pagNav?.addEventListener('click', e => {
    const numBtn = e.target.closest('[data-page-num]');
    const navBtn = e.target.closest('[data-page-nav]');
    const toggleBtn = e.target.closest('[data-page-toggle]');
    const viaKey = e.detail === 0;
    if (numBtn) {
      const next = Number(numBtn.dataset.pageNum);
      if (next !== page) {
        page = next;
        render(true);
        if (viaKey) pagNav.querySelector(`[data-page-num="${page}"]`)?.focus();
      }
    } else if (navBtn) {
      const dir = navBtn.dataset.pageNav;
      page += dir === 'next' ? 1 : -1;
      render(true);
      if (viaKey) {
        const btn = pagNav.querySelector(`[data-page-nav="${dir}"]`);
        (btn && !btn.disabled ? btn : pagNav.querySelector(`[data-page-num="${page}"]`))?.focus();
      }
    } else if (toggleBtn) {
      showAll = !showAll;
      render(false);
      if (viaKey) pagNav.querySelector('[data-page-toggle]')?.focus();
    }
  }, opts);

  pagNav?.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const btns = [...pagNav.querySelectorAll('button:not(:disabled)')];
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = btns[e.key === 'ArrowRight' ? Math.min(i + 1, btns.length - 1) : Math.max(i - 1, 0)];
    next?.focus();
  }, opts);

  input?.addEventListener('input', () => { page = 1; scheduleRender(); }, opts);
  input?.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (input.value) { input.value = ''; page = 1; render(); }
    else { setSearch(false); searchBtn?.focus(); }
  }, opts);
  searchBtn?.addEventListener('pointerdown', () => { ignoreBlur = true; setTimeout(() => { ignoreBlur = false; }, 300); }, opts);
  searchBtn?.addEventListener('click', () => {
    if (searchWrap.classList.contains('open') && !input.value) setSearch(false);
    else setSearch(true, true);
  }, opts);
  searchWrap?.addEventListener('focusout', e => {
    if (ignoreBlur || searchWrap.contains(e.relatedTarget)) return;
    setTimeout(() => { if (!searchWrap.contains(document.activeElement) && !input.value) setSearch(false); }, 0);
  }, opts);
  searchClear?.addEventListener('click', () => { input.value = ''; page = 1; render(); input.focus(); }, opts);
  panelBtn?.addEventListener('click', () => setPanel(!panel.classList.contains('open')), opts);
  chips.forEach(chip => chip.addEventListener('click', () => {
    const id = chip.dataset.filterTag;
    tag = id === tag ? '' : id;
    page = 1;
    render();
  }, opts));
  clearBtn?.addEventListener('click', () => {
    if (input) input.value = '';
    setSearch(true, true);
    tag = '';
    page = 1;
    showAll = false;
    render();
  }, opts);
  root.addEventListener('click', e => {
    const chip = e.target.closest('[data-item] .chip[data-tag]');
    if (!chip || !chips.some(c => c.dataset.filterTag === chip.dataset.tag)) return;
    e.preventDefault();
    tag = chip.dataset.tag;
    page = 1;
    setPanel(true);
    render();
    root.querySelector('.filter-bar')?.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
  }, opts);

  const links = () => rows.filter(r => !r.el.hidden).map(r => (r.el.matches('a') ? r.el : r.el.querySelector('a')));
  root.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const list = links();
    const onInput = e.target === input;
    const i = list.indexOf(e.target);
    if ((!onInput && i < 0) || (onInput && e.key === 'ArrowUp')) return;
    e.preventDefault();
    if (e.key === 'ArrowDown') list[onInput ? 0 : Math.min(i + 1, list.length - 1)]?.focus();
    else if (i > 0) list[i - 1].focus();
    else setSearch(true, true);
  }, opts);
  document.addEventListener('keydown', e => {
    const el = document.activeElement;
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable))) return;
    e.preventDefault();
    setSearch(true, true);
  }, opts);

  document.addEventListener('arlingkin:langchange', () => { texts(); render(); }, opts);
  document.addEventListener('DOMContentLoaded', () => { texts(); render(); }, { once: true });
  addEventListener('pagehide', e => {
    if (e.persisted) return;
    if (inputFrame !== null) cancelAnimationFrame(inputFrame);
    controller.abort();
  }, { once: true });

  setSearch(Boolean(input && input.value), false);
  setPanel(tag !== '');
  texts();
  render();
})();
