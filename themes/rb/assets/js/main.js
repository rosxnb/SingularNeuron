// ─── RB Theme — main.js ───────────────────────────────────────────────────────

// CSS hides controls that need JavaScript until this class is set.
document.documentElement.classList.add('js');

// A collapsed contents rail stays collapsed from page to page. Set before first paint so the
// page does not jump.
try {
  if (localStorage.getItem('sn-nav') === 'collapsed') document.documentElement.dataset.nav = 'collapsed';
} catch (e) { /* storage blocked: start expanded */ }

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

// ─── Search overlay ────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  var overlay   = document.getElementById('searchOverlay');
  var trigger   = document.getElementById('searchTrigger');
  if (!overlay) return;

  var pagefindInitialised = false;

  function openSearch() {
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Initialise Pagefind UI once
    if (!pagefindInitialised && window.PagefindUI) {
      new PagefindUI({
        element: '#search',
        showSubResults: true,
        showImages: false,
        resetStyles: false,
      });
      pagefindInitialised = true;
    }

    // Auto-focus the input after short delay (lets animation settle)
    setTimeout(function () {
      var input = overlay.querySelector('.pagefind-ui__search-input');
      if (input) input.focus();
    }, 50);
  }

  function closeSearch() {
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // Open on "/" keypress (unless user is typing in an input)
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      e.preventDefault();
      openSearch();
    }
    if (e.key === 'Escape') {
      closeSearch();
    }
  });

  if (trigger) trigger.addEventListener('click', openSearch);
  document.querySelectorAll('[data-open-search]').forEach(function (b) {
    b.addEventListener('click', openSearch);
  });

  // Click outside modal to close
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeSearch();
  });
});

// ─── Left rail: search this book / series / glossary ──────────────────────────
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

  function set(collapsed) {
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
