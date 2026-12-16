// ─── Glossary previews, Wikipedia-style ──────────────────────────────────────
// Rest the pointer on a dotted glossary term and a small card with its definition opens beside
// it; move away and it closes. The pointer can travel into the card to read it or follow its
// links, and resting on a term inside the card replaces the card with that term (Back returns).
// Clicking a term opens the full entry, as any link does. Keyboard focus on a term shows the
// card too, and Esc closes it.
//
// Touch screens have no hover, so there a term is simply a link. Without JavaScript, too.
(function () {
  'use strict';

  var HOVER = window.matchMedia('(hover: hover) and (pointer: fine)');
  var SHOW_MS = 300;   // a pause before opening, so sweeping across a paragraph opens nothing
  var HIDE_MS = 250;   // a grace period to move from the term into the card
  var GAP = 8;

  var cache = new Map();
  var card = null;
  var link = null;          // the term in the page the card is anchored to
  var anchor = { x: null, y: null };
  var stack = [];           // cards replaced by terms inside the card: { url, title }
  var showTimer = null;
  var hideTimer = null;

  function termFrom(node) {
    return node && node.closest ? node.closest('a.xref--term[data-card]') : null;
  }

  function fetchCard(url) {
    if (!cache.has(url)) {
      cache.set(url, fetch(url, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error(r.status + ' ' + url);
        return r.text();
      }).catch(function (err) { cache.delete(url); throw err; }));
    }
    return cache.get(url);
  }

  function ensureCard() {
    if (card) return card;
    card = document.createElement('div');
    card.className = 'gpop';
    card.id = 'gpop';
    card.setAttribute('role', 'tooltip');
    card.hidden = true;
    card.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
    card.addEventListener('mouseleave', function () { scheduleHide(); });
    card.addEventListener('click', function (e) {
      if (!e.target.closest('.gpop__back')) return;
      var prev = stack.pop();
      if (prev) fill(prev.url).then(function () {
        place(link, anchor.x, anchor.y);
        card.focus({ preventScroll: true });   // the Back button that had focus is gone
      });
    });
    card.setAttribute('tabindex', '-1');
    // Focus can also leave because the focused element was replaced (Back, a swapped card), so
    // decide once things settle: stay open while the pointer or focus is still on the card.
    card.addEventListener('focusout', function () {
      setTimeout(function () {
        if (card.hidden) return;
        var a = document.activeElement;
        if (!card.contains(a) && a !== link && !card.matches(':hover')) hide();
      }, 0);
    });
    document.body.appendChild(card);
    return card;
  }

  // Beside the line of the term the pointer is on: below it when there is room, else above.
  function place(target, x, y) {
    var rects = Array.prototype.slice.call(target.getClientRects());
    var r = rects[0];
    if (y != null) {
      rects.forEach(function (c) { if (y >= c.top - 2 && y <= c.bottom + 2 && x >= c.left - 2 && x <= c.right + 2) r = c; });
    }
    var w = card.offsetWidth, h = card.offsetHeight;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var left = Math.min(Math.max(12, r.left), vw - w - 12);
    var below = r.bottom + GAP + h <= vh - 8 || r.top - GAP - h < 8;
    var top = below ? r.bottom + GAP : r.top - GAP - h;
    card.dataset.side = below ? 'below' : 'above';
    card.style.left = (left + window.scrollX) + 'px';
    card.style.top = (top + window.scrollY) + 'px';
  }

  function escapeHTML(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // A card carries the entry's context notes, one per page; only the note for this page shows.
  function here(root) {
    root.querySelectorAll('[data-for]').forEach(function (el) { el.hidden = el.dataset.for !== location.pathname; });
  }

  // Put a card's content in the box, with a Back link when it replaced another card.
  function fill(url) {
    return fetchCard(url).then(function (html) {
      var back = stack.length
        ? '<button type="button" class="gpop__back"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m10 3-5 5 5 5"/></svg>' +
          escapeHTML(stack[stack.length - 1].title) + '</button>'
        : '';
      card.innerHTML = back + html;
      here(card);
      card.dataset.url = url;
      card.scrollTop = 0;
    });
  }

  // A term inside the card: its entry takes the card's place, anchored to the same page term.
  function swap(target) {
    var url = target.dataset.card;
    if (url === card.dataset.url) return;
    fetchCard(url).then(function () {
      if (card.hidden) return;
      var title = card.querySelector('.peekcard__title');
      stack.push({ url: card.dataset.url, title: title ? title.textContent.trim() : 'Back' });
      return fill(url).then(function () { place(link, anchor.x, anchor.y); });
    }).catch(function () {});
  }

  function show(target, x, y) {
    var url = target.dataset.card;
    fetchCard(url).then(function (html) {
      ensureCard();
      if (link && link !== target) link.classList.remove('is-peeked'), link.removeAttribute('aria-describedby');
      if (link !== target || card.hidden) stack = [];
      link = target;
      anchor = { x: x, y: y };
      if (card.dataset.url !== url || stack.length) { stack = []; card.innerHTML = html; here(card); card.dataset.url = url; }
      card.hidden = false;
      place(target, x, y);
      target.classList.add('is-peeked');
      target.setAttribute('aria-describedby', 'gpop');
    }).catch(function () { /* the term still works as a link */ });
  }

  function hide() {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    if (card) card.hidden = true;
    stack = [];
    if (link) { link.classList.remove('is-peeked'); link.removeAttribute('aria-describedby'); }
    link = null;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, HIDE_MS);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.querySelector('a.xref--term[data-card]')) return;

    document.addEventListener('mouseover', function (e) {
      if (!HOVER.matches) return;
      var t = termFrom(e.target);
      if (!t) return;
      clearTimeout(hideTimer);
      if (card && card.contains(t)) {                   // a term inside the card replaces it
        fetchCard(t.dataset.card).catch(function () {});
        clearTimeout(showTimer);
        showTimer = setTimeout(function () { swap(t); }, SHOW_MS);
        return;
      }
      if (t === link && !card.hidden) return;
      fetchCard(t.dataset.card).catch(function () {}); // fetch during the pause
      clearTimeout(showTimer);
      var x = e.clientX, y = e.clientY;
      showTimer = setTimeout(function () { show(t, x, y); }, SHOW_MS);
    });
    document.addEventListener('mouseout', function (e) {
      var t = termFrom(e.target);
      if (!t || t.contains(e.relatedTarget)) return;
      clearTimeout(showTimer);
      if (card && card.contains(t)) return;
      if (t === link && !(card && card.contains(e.relatedTarget))) scheduleHide();
    });

    document.addEventListener('focusin', function (e) {
      var t = termFrom(e.target);
      if (t && !(card && card.contains(t)) && t.matches(':focus-visible')) show(t);
    });
    document.addEventListener('focusout', function (e) {
      var t = termFrom(e.target);
      if (t && t === link && !(card && card.contains(e.relatedTarget))) hide();
    });

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && link) hide(); });
    window.addEventListener('resize', hide);
  });
})();
