// ─── The search window ─────────────────────────────────────────────────────────
// Spotlight-like: a query box, a row of categories (All · Books · Readings · Glossary), and the
// results. With All, results come grouped by category, the most relevant group first; a group
// shows its best few and a "Show all" that switches to its category. Before anything is typed, the
// window lists what is in the category (search-browse.html). Full-text search is Pagefind's
// (pages carry a `section` filter, see scope-filter.html); under `hugo server` there is no index,
// so only the lists work there.
//
// Keys: / or ⌘K / Ctrl+K open; ↑ ↓ move; ↵ opens; ← → and Tab / ⇧Tab change category; Esc closes.

const overlay = document.getElementById('searchOverlay');
if (overlay) {
  const input = overlay.querySelector('.spot__input');
  const list = overlay.querySelector('.spot__list');
  const chips = Array.from(overlay.querySelectorAll('.spot__cats [data-cat]'));
  const ORDER = ['books', 'readings', 'glossary'];
  const NAME = { books: 'Books', readings: 'Readings', glossary: 'Glossary' };
  const KIND = { books: 'Chapter', readings: 'Paper', glossary: 'Term' };
  const PER_GROUP = 5;     // hits a group shows under All
  const MAX = 40;          // hits a category shows

  let cat = overlay.dataset.cat || '';
  let seq = 0;             // drops answers to queries that have since changed
  let active = -1;
  let opener = null;
  let pagefind = null;
  let browse = null;
  let timer = 0;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const GLYPH = {
    books: '<svg viewBox="0 0 24 24"><path d="M6 3.5h10.5a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6a1.5 1.5 0 0 1-1.5-1.5v-14A1.5 1.5 0 0 1 6 3.5Z"/><path d="M8 3.5v17"/></svg>',
    readings: '<svg viewBox="0 0 24 24"><path d="M6.5 3.5h8l4 4v12a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z"/><path d="M14.5 3.5v4h4M8.5 12h7M8.5 15h7M8.5 18h4"/></svg>',
    glossary: '<svg viewBox="0 0 24 24"><text x="12" y="16.5" text-anchor="middle">Aa</text></svg>',
  };

  function loadPagefind() {
    if (!pagefind) {
      // A variable specifier keeps the bundler from trying to resolve the file at build time.
      pagefind = import(overlay.dataset.pagefind)
        .then(async (pf) => { if (pf.options) await pf.options({ excerptLength: 22 }); if (pf.init) await pf.init(); return pf; })
        .catch(() => null);
    }
    return pagefind;
  }

  function loadBrowse() {
    if (!browse) browse = fetch(overlay.dataset.browse).then((r) => r.json()).catch(() => ({}));
    return browse;
  }

  // ── Open and close ──
  function open() {
    if (overlay.classList.contains('is-open')) return;
    opener = document.activeElement;
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setCat(cat);
    input.focus();
    input.select();
    loadPagefind();
    run();
  }
  function close() {
    if (!overlay.classList.contains('is-open')) return;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (opener && opener.focus) opener.focus();
  }

  // ── Categories ──
  function setCat(c) {
    cat = c;
    chips.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === c)));
    overlay.dataset.current = c;
  }
  function setCounts(counts) {
    chips.forEach((b) => {
      const n = b.querySelector('.spot__n');
      if (n) n.textContent = counts && counts[b.dataset.cat] ? counts[b.dataset.cat] : '';
      b.classList.toggle('is-empty', !!counts && !counts[b.dataset.cat] && b.dataset.cat !== '');
    });
  }
  function step(dir) {
    const i = chips.findIndex((b) => b.dataset.cat === cat);
    setCat(chips[(i + dir + chips.length) % chips.length].dataset.cat);
    run();
  }

  // ── Rendering ──
  function hit(c, h) {
    const sub = h.heading ? `<span class="spot__sep">›</span><span class="spot__sub">${esc(h.heading)}</span>` : '';
    const ex = h.excerpt ? `<span class="spot__ex">${h.excerpt}</span>` : '';
    return `<a class="spot__hit spot__hit--${c}" role="option" aria-selected="false" href="${esc(h.url)}">` +
      `<span class="spot__glyph" aria-hidden="true">${GLYPH[c]}</span>` +
      `<span class="spot__body"><span class="spot__line"><span class="spot__title">${esc(h.title)}</span>${sub}</span>${ex}</span>` +
      `<span class="spot__where">${esc(h.where)}</span></a>`;
  }
  function group(c, hits, total, showHead) {
    const more = showHead && total > hits.length
      ? `<button type="button" class="spot__more" data-cat="${c}">Show all ${total}</button>` : '';
    const head = showHead ? `<div class="spot__gh"><span>${NAME[c]}</span>${more}</div>` : '';
    return `<section class="spot__group spot__group--${c}" aria-label="${NAME[c]}">${head}${hits.map((h) => hit(c, h)).join('')}</section>`;
  }
  function show(html) {
    list.innerHTML = html;
    list.scrollTop = 0;
    activate(list.querySelector('.spot__hit') ? 0 : -1);
  }
  function message(text, extra) {
    show(`<p class="spot__msg">${text}</p>${extra || ''}`);
  }

  // A Pagefind result as a hit: its best-matching section, if not the page's top.
  function fromPagefind(c, d) {
    let sub = null;
    (d.sub_results || []).forEach((s) => { if (!sub || (s.locations || []).length > (sub.locations || []).length) sub = s; });
    const top = !sub || sub.url === d.url || sub.title === d.meta.title;
    const type = d.filters && d.filters.type ? d.filters.type[0] : '';
    return {
      url: sub ? sub.url : d.url,
      title: d.meta.title,
      heading: top ? '' : sub.title,
      excerpt: sub ? sub.excerpt : d.excerpt,
      where: d.meta.book || d.meta.reading || (type === 'Reading' ? 'Reading' : KIND[c]),
    };
  }

  // ── Queries ──
  async function run() {
    const my = ++seq;
    const q = input.value.trim();
    if (!q) return listAll(my);

    const pf = await loadPagefind();
    if (my !== seq) return;
    if (!pf) { setCounts(null); return message('Full-text search works on the built site; this preview has no search index.'); }

    // One search per category: each loads the filter data it needs, so the counts are right
    // even on the very first query, and it is what both views need anyway.
    const per = await Promise.all(ORDER.map(async (c) => {
      const r = await pf.search(q, { filters: { section: c } });
      const take = cat === c ? MAX : cat ? 0 : PER_GROUP;
      const data = await Promise.all(r.results.slice(0, take).map((x) => x.data()));
      return { c, best: r.results.length ? r.results[0].score : 0, total: r.results.length, hits: data.map((d) => fromPagefind(c, d)) };
    }));
    if (my !== seq) return;
    const counts = {};
    per.forEach((g) => { counts[g.c] = g.total; });
    setCounts(counts);

    if (cat) {
      const g = per.find((x) => x.c === cat);
      if (g.total) return show(group(cat, g.hits, g.total, false));
      const elsewhere = per.filter((x) => x.total).map((x) => `<button type="button" class="spot__more" data-cat="${x.c}">${x.total} in ${NAME[x.c]}</button>`).join('');
      return message(`Nothing in ${NAME[cat]} matches “${esc(q)}”.`, elsewhere ? `<p class="spot__alt">${elsewhere}</p>` : '');
    }
    const groups = per.filter((g) => g.total).sort((a, b) => b.best - a.best);
    if (!groups.length) return message(`Nothing matches “${esc(q)}”.`);
    show(groups.map((g) => group(g.c, g.hits, g.total, true)).join(''));
  }

  async function listAll(my) {
    const data = await loadBrowse();
    if (my !== seq) return;
    const counts = {};
    ORDER.forEach((c) => { counts[c] = (data[c] || []).length; });
    setCounts(counts);
    const toHit = (c) => (x) => ({ url: x.u, title: x.t, where: x.m, heading: '', excerpt: '' });
    if (cat) {
      const items = data[cat] || [];
      if (!items.length) return message(`There is nothing in ${NAME[cat]} yet.`);
      return show(group(cat, items.map(toHit(cat)), items.length, false));
    }
    show(ORDER.filter((c) => counts[c]).map((c) => {
      const items = data[c].slice(0, c === 'glossary' ? 6 : 8);
      return group(c, items.map(toHit(c)), counts[c], true);
    }).join(''));
  }

  // ── The active row ──
  function rows() { return Array.from(list.querySelectorAll('.spot__hit')); }
  function activate(i) {
    const all = rows();
    active = all.length ? Math.max(0, Math.min(i, all.length - 1)) : -1;
    all.forEach((a, j) => {
      a.id = 'spot-hit-' + j;
      a.classList.toggle('is-active', j === active);
      a.setAttribute('aria-selected', String(j === active));
    });
    if (active >= 0) {
      input.setAttribute('aria-activedescendant', all[active].id);
      all[active].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  // ── Events ──
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 110); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); activate(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); activate(active - 1); }
    else if (e.key === 'Enter') {
      const a = rows()[active];
      if (a) { e.preventDefault(); if (e.metaKey || e.ctrlKey) window.open(a.href, '_blank'); else location.href = a.href; }
    }
    else if (e.key === 'Tab') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
    // Plain ← → change category too; with Shift, ⌥ or ⌘ they still move or select in the text.
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('.spot__close')) return close();
    const b = e.target.closest('[data-cat]');
    if (b) { setCat(b.dataset.cat); run(); input.focus(); }
  });
  list.addEventListener('mousemove', (e) => {
    const a = e.target.closest('.spot__hit');
    if (a) { const i = rows().indexOf(a); if (i !== active) activate(i); }
  });
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); overlay.classList.contains('is-open') ? close() : open(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); open(); }
    else if (e.key === 'Escape' && overlay.classList.contains('is-open')) { e.preventDefault(); close(); }
  });
  document.querySelectorAll('#searchTrigger, [data-open-search]').forEach((b) => b.addEventListener('click', open));
}
