// ─── RB Theme — main.js ───────────────────────────────────────────────────────

// CSS hides controls that need JavaScript until this class is set.
document.documentElement.classList.add('js');

// A collapsed contents rail stays collapsed from page to page. Set before first paint so the
// page does not jump.
try {
  if (localStorage.getItem('sn-nav') === 'collapsed') document.documentElement.dataset.nav = 'collapsed';
  // The same goes for how a book's contents are shown (spines, or a route map).
  if (localStorage.getItem('sn-book-view') === 'route') document.documentElement.dataset.bookView = 'route';
} catch (e) { /* storage blocked: defaults */ }

// ─── Theme toggle (runs before DOMContentLoaded to prevent flash) ──────────────
(function () {
  var STORAGE_KEY = 'rb-theme';
  var html = document.documentElement;

  function getPreferred() {
    var stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  // Diagrams, widgets and Mermaid listen for `themechange` to redraw in the new colours.
  function applyTheme(theme) {
    html.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEY, theme);
    // A phone's browser tints its toolbar to match the page; follow the site's theme, not the
    // system's (the meta tags in head.html only know the system's).
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.setAttribute('content', theme === 'dark' ? '#1f1f1f' : '#f9f8f4');
    });
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: theme } }));
  }

  applyTheme(getPreferred());

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('themeToggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var current = html.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  });
})();

// ─── Sidebar: auto-minimize on narrow viewports, expand as an overlay ─────────
document.addEventListener('DOMContentLoaded', function () {
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('sidebarOverlay');
  var btn     = document.getElementById('sidebarToggle');
  if (!btn) return;

  // Layouts like home/taxonomy render no sidebar at all — nothing to toggle.
  if (!sidebar || !overlay) {
    btn.hidden = true;
    return;
  }

  // Keep in sync with $bp-sidebar in assets/scss/_variables.scss.
  var minimized = window.matchMedia('(max-width: 1180px)');

  function isOpen() { return sidebar.classList.contains('is-open'); }

  // Off-screen panels stay out of the tab order and the accessibility tree.
  function syncInert() {
    if (minimized.matches && !isOpen()) sidebar.setAttribute('inert', '');
    else sidebar.removeAttribute('inert');
  }

  // Everything the expanded panel covers is unreachable while it is open, so
  // keyboard focus should not wander back there either.
  var covered = document.querySelectorAll('.main-content, .toc-aside, .site-footer');

  function setCoveredInert(on) {
    covered.forEach(function (el) {
      if (on) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  function openSidebar() {
    sidebar.classList.add('is-open');
    overlay.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-sidebar-open');
    syncInert();
    setCoveredInert(true);
    sidebar.focus({ preventScroll: true });
  }

  function closeSidebar(returnFocus) {
    // Focus must never be left stranded inside the panel we are about to hide.
    var heldFocus = sidebar.contains(document.activeElement);
    sidebar.classList.remove('is-open');
    overlay.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-sidebar-open');
    syncInert();
    setCoveredInert(false);
    if (returnFocus || heldFocus) btn.focus({ preventScroll: true });
  }

  btn.addEventListener('click', function () {
    isOpen() ? closeSidebar(false) : openSidebar();
  });
  overlay.addEventListener('click', function () { closeSidebar(false); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) closeSidebar(true);
  });

  // Following a link hands the viewport back to the content.
  sidebar.addEventListener('click', function (e) {
    if (isOpen() && e.target.closest('a')) closeSidebar(false);
  });

  // Widening the window re-pins the sidebar — drop the overlay state with it.
  minimized.addEventListener('change', function () {
    if (!minimized.matches) closeSidebar(false);
    else syncInert();
  });

  syncInert();
});

// ─── TOC: active link + reading progress ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  var tocNav = document.getElementById('tocNav');
  var progressBar = document.getElementById('tocProgressBar');
  if (!tocNav) return;

  var tocLinks = Array.from(tocNav.querySelectorAll('a'));
  if (!tocLinks.length) return;

  var headings = tocLinks
    .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
    .filter(Boolean);

  function updateTOC() {
    var scrollY = window.scrollY;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? Math.min((scrollY / docH) * 100, 100) : 0;
    if (progressBar) progressBar.style.width = pct.toFixed(1) + '%';

    var current = headings[0];
    var offset = 80;
    for (var i = 0; i < headings.length; i++) {
      if (headings[i].getBoundingClientRect().top - offset < 0) current = headings[i];
    }
    tocLinks.forEach(function (link) {
      link.classList.toggle('active', !!(current && link.getAttribute('href') === '#' + current.id));
    });
  }

  window.addEventListener('scroll', updateTOC, { passive: true });
  updateTOC();
});

// ─── Code copy buttons ─────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.highlight').forEach(function (block) {
    var pre = block.querySelector('pre');
    if (!pre) return;

    // Try to detect language
    var lang = '';
    var codeEl = pre.querySelector('code');
    if (codeEl) {
      var m = codeEl.className.match(/language-(\w+)/);
      if (m) lang = m[1];
    }
    if (!lang) {
      var m2 = block.className.match(/language-(\w+)/);
      if (m2) lang = m2[1];
    }

    var wrapper = document.createElement('div');
    wrapper.className = 'code-wrapper';

    var header = document.createElement('div');
    header.className = 'code-header';

    var langLabel = document.createElement('span');
    langLabel.className = 'code-lang';
    langLabel.textContent = lang || 'code';

    var copyBtn = document.createElement('button');
    copyBtn.className = 'code-copy-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.setAttribute('aria-label', 'Copy code to clipboard');

    copyBtn.addEventListener('click', function () {
      var text = pre.innerText || pre.textContent || '';
      navigator.clipboard.writeText(text).then(function () {
        copyBtn.textContent = 'Copied!';
        copyBtn.classList.add('copied');
        setTimeout(function () {
          copyBtn.textContent = 'Copy';
          copyBtn.classList.remove('copied');
        }, 2000);
      }).catch(function () {
        copyBtn.textContent = 'Error';
        setTimeout(function () { copyBtn.textContent = 'Copy'; }, 2000);
      });
    });

    header.appendChild(langLabel);
    header.appendChild(copyBtn);
    wrapper.appendChild(header);

    block.parentNode.insertBefore(wrapper, block);
    wrapper.appendChild(block);
  });
});

// ─── Left rail: search this book / reading / glossary ──────────────────────────
// Typing narrows the contents list by title straight away. On the built site it also searches
// the text of every page in scope with Pagefind (pages carry a `scope` filter); under
// `hugo server` there is no index, so only the title filter works there.
document.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('.navsearch');
  if (!box) return;
  var input = box.querySelector('input');
  var tree = document.querySelector('.nav__tree');
  var out = document.querySelector('.navsearch__results');
  var scope = box.dataset.scope;
  var pagefind = null;     // promise of the Pagefind module, or null until first use
  box.hidden = false;

  function words(q) { return q.toLowerCase().split(/\s+/).filter(Boolean); }

  function filterTree(q) {
    var w = words(q);
    tree.querySelectorAll('li').forEach(function (li) {
      var t = li.textContent.toLowerCase();
      li.hidden = w.length > 0 && !w.every(function (x) { return t.indexOf(x) >= 0; });
    });
    tree.querySelectorAll('.tree__part').forEach(function (part) {
      var any = part.querySelector('li:not([hidden])');
      part.hidden = w.length > 0 && !any;
      if (w.length && any) part.open = true;
    });
  }

  function loadPagefind() {
    if (!pagefind) {
      var url = box.dataset.pagefind;
      // A variable specifier keeps the bundler from trying to resolve the file at build time.
      pagefind = import(url).then(function (pf) { return pf.init ? Promise.resolve(pf.init()).then(function () { return pf; }) : pf; })
        .catch(function () { return null; });
    }
    return pagefind;
  }

  function render(items, q) {
    if (!items.length) { out.innerHTML = '<p class="navsearch__none">No matches in the text for “' + q.replace(/[<&]/g, '') + '”.</p>'; out.hidden = false; return; }
    out.innerHTML = '<div class="navsearch__label">In the text</div>' + items.map(function (d) {
      var sub = (d.sub_results || [])[0];
      var url = sub ? sub.url : d.url;
      var where = sub && sub.title && sub.title !== d.meta.title ? '<span class="navsearch__where">' + sub.title + '</span>' : '';
      return '<a class="navsearch__hit" href="' + url + '"><span class="navsearch__page">' + d.meta.title + '</span>' + where +
             '<span class="navsearch__excerpt">' + (sub ? sub.excerpt : d.excerpt) + '</span></a>';
    }).join('');
    out.hidden = false;
  }

  var seq = 0;
  function searchText(q) {
    var mine = ++seq;
    if (q.trim().length < 2) { out.hidden = true; out.innerHTML = ''; return; }
    loadPagefind().then(function (pf) {
      if (!pf || mine !== seq) return;
      return pf.search(q, { filters: { scope: scope } }).then(function (res) {
        if (mine !== seq || !res) return;
        return Promise.all(res.results.slice(0, 6).map(function (r) { return r.data(); }));
      }).then(function (items) { if (items && mine === seq) render(items, q); });
    });
  }

  var t = null;
  input.addEventListener('input', function () {
    var q = input.value;
    filterTree(q);
    clearTimeout(t);
    t = setTimeout(function () { searchText(q); }, 220);
  });
  input.addEventListener('focus', loadPagefind, { once: true });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { input.value = ''; filterTree(''); searchText(''); }
    if (e.key === 'Enter') {
      var first = out.querySelector('a') || tree.querySelector('li:not([hidden]) a');
      if (first) window.location.href = first.href;
    }
  });
});

// ─── Left rail: collapse and expand ───────────────────────────────────────────
// Clicking « collapses the rail to a thin bar; clicking the bar (or » in the slid-out panel)
// brings it back. Hovering the bar only slides the contents out for a look (pure CSS).
document.addEventListener('DOMContentLoaded', function () {
  var toggles = document.querySelectorAll('[data-nav-toggle]');
  if (!toggles.length) return;
  var html = document.documentElement;
  var collapseBtn = document.querySelector('.nav__collapse');
  var rail = document.querySelector('.nav__rail');

  function sync() {
    var collapsed = html.dataset.nav === 'collapsed';
    toggles.forEach(function (b) { b.setAttribute('aria-expanded', String(!collapsed)); });
    var label = collapsed ? 'Keep the contents open' : 'Collapse the contents';
    collapseBtn.setAttribute('aria-label', label);
    collapseBtn.title = label;
  }

  var sidebar = document.getElementById('sidebar');
  // After a click on «, hovering must not reopen the panel until the pointer has left the rail.
  sidebar.addEventListener('mouseleave', function () { sidebar.classList.remove('no-peek'); });

  function set(collapsed) {
    if (collapsed) sidebar.classList.add('no-peek');
    if (collapsed) html.dataset.nav = 'collapsed'; else delete html.dataset.nav;
    try { localStorage.setItem('sn-nav', collapsed ? 'collapsed' : 'open'); } catch (e) {}
    sync();
    // Keep keyboard focus on a control that is still on screen.
    if (collapsed && document.activeElement === collapseBtn) rail.focus({ preventScroll: true });
    if (!collapsed && document.activeElement === rail) collapseBtn.focus({ preventScroll: true });
  }

  toggles.forEach(function (b) {
    b.addEventListener('click', function () { set(html.dataset.nav !== 'collapsed'); });
  });
  sync();
});

// ─── A book's contents as spines ──────────────────────────────────────────────
// One spine stands open. Clicking or focusing another opens it; so does resting the pointer
// on it for a moment (only while the spines stand side by side, not stacked).
document.addEventListener('DOMContentLoaded', function () {
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  document.querySelectorAll('[data-spines]').forEach(function (row) {
    var spines = Array.prototype.slice.call(row.querySelectorAll('.spine'));
    var timer;
    function open(s) {
      spines.forEach(function (o) {
        var on = o === s;
        o.classList.toggle('is-open', on);
        o.querySelector('.spine__edge').setAttribute('aria-expanded', String(on));
      });
      // Stacked (a phone), the part that just closed above can pull this one up past the
      // header: bring its top back into view.
      if (getComputedStyle(row).flexDirection === 'column') {
        var top = s.getBoundingClientRect().top;
        if (top < 64) window.scrollBy({ top: top - 72, behavior: 'smooth' });
      }
    }
    spines.forEach(function (s) {
      var edge = s.querySelector('.spine__edge');
      edge.addEventListener('click', function () { open(s); });
      edge.addEventListener('focus', function () { open(s); });
      s.addEventListener('mouseenter', function () {
        if (!canHover.matches || getComputedStyle(row).flexDirection !== 'row') return;
        clearTimeout(timer);
        timer = setTimeout(function () { open(s); }, 140);
      });
      s.addEventListener('mouseleave', function () { clearTimeout(timer); });
    });
  });
});

// ─── Shelves (books and readings) ─────────────────────────────────────────────
// A shelf shows at most `data-shelf` rows. While its cards fit, they wrap (plain CSS grid); when
// they don't, it turns into a sliding row (or two) that shows exactly as many columns as fit.
// Runs before the slider code below, so the arrows see the shelf's final shape.
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('[data-shelf]').forEach(function (track) {
    var rows = +track.dataset.shelf || 1;
    var n = track.children.length;
    var last = '';
    function shape() {
      var cs = getComputedStyle(track);
      var cw = parseFloat(cs.getPropertyValue('--cw')) || 200;
      var gap = parseFloat(cs.columnGap) || 0;
      var w = track.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var fit = Math.max(1, Math.floor((w + gap) / (cw + gap)));
      var key = fit + ':' + (n > fit * rows);
      if (key === last) return;
      last = key;
      track.style.setProperty('--fit', fit);
      track.style.setProperty('--rows', rows);
      track.classList.toggle('is-scroll', n > fit * rows);
      track.dispatchEvent(new Event('scroll'));   // let the slider re-check its ends
    }
    shape();
    if ('ResizeObserver' in window) new ResizeObserver(shape).observe(track);
    else window.addEventListener('resize', shape);
  });

  // Pointing at a name in the side list lights its card and brings it into view.
  document.querySelectorAll('.shelf-index a[data-key]').forEach(function (a) {
    var item = document.querySelector('.shelf__item[data-key="' + a.dataset.key + '"]');
    if (!item) return;
    var track = item.parentElement;
    function on() {
      item.classList.add('is-lit');
      var pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      var x = item.offsetLeft;   // the track is positioned, so this is within its scrolling content
      if (x - pad < track.scrollLeft || x + item.offsetWidth + pad > track.scrollLeft + track.clientWidth) {
        track.scrollTo({ left: x - pad });
      }
    }
    function off() { item.classList.remove('is-lit'); }
    a.addEventListener('mouseenter', on);
    a.addEventListener('focus', on);
    a.addEventListener('mouseleave', off);
    a.addEventListener('blur', off);
  });
});

// ─── Sliders (a reading's timeline, shelves) ─────────────────────────────────────────────
// Arrow buttons page through; the mouse can drag; trackpads and touch scroll natively.
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('[data-slider]').forEach(function (track) {
    var box = track.closest('.shelf, .tlx') || track.parentElement;   // holds the arrows
    var prev = box.querySelector('[data-dir="-1"]');
    var next = box.querySelector('[data-dir="1"]');
    function ends() {
      var atStart = track.scrollLeft < 8;
      var atEnd = track.scrollLeft + track.clientWidth > track.scrollWidth - 8;
      track.classList.toggle('at-start', atStart);
      track.classList.toggle('at-end', atEnd);
      box.classList.toggle('is-static', atStart && atEnd);   // everything fits: no arrows
      if (prev) prev.disabled = atStart;
      if (next) next.disabled = atEnd;
    }
    [prev, next].forEach(function (b) {
      if (b) b.addEventListener('click', function () { track.scrollBy({ left: +b.dataset.dir * track.clientWidth * 0.75 }); });
    });
    track.addEventListener('scroll', ends, { passive: true });
    window.addEventListener('resize', ends);
    ends();

    var x0 = 0, s0 = 0, down = false, moved = false;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; x0 = e.clientX; s0 = track.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      if (!moved && Math.abs(e.clientX - x0) > 5) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = s0 - (e.clientX - x0);
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      if (!moved) return;
      track.classList.remove('is-dragging');
      // A drag that ends on a card is not a click on it.
      track.addEventListener('click', function swallow(e) {
        e.preventDefault();
        track.removeEventListener('click', swallow, true);
      }, true);
      setTimeout(function () { track.scrollBy({ left: 0 }); }, 0);   // let snapping settle
    });
  });
});

// ─── Reveal on scroll ─────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  var els = document.querySelectorAll('[data-reveal]');
  if (!els.length) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.2 });
  els.forEach(function (el) { io.observe(el); });
});

// ─── A book's contents: spines or route map ──────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  var buttons = document.querySelectorAll('[data-book-view-set]');
  if (!buttons.length) return;
  var html = document.documentElement;
  function sync() {
    var view = html.dataset.bookView || 'spines';
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.bookViewSet === view)); });
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var view = b.dataset.bookViewSet;
      if (view === 'route') html.dataset.bookView = 'route'; else delete html.dataset.bookView;
      try { localStorage.setItem('sn-book-view', view); } catch (e) {}
      sync();
    });
  });
  sync();
});
