/* Site search: one box that finds rooms, sections, people, calendar entries and passages anywhere in the museum.
   Opens from the Search button in the top bar, or with the "/" key. The index is built from the page itself
   the first time the box opens, so new content is found without any extra step. A result opens its room
   through the museum's own deep-link handler (museum.js gotoHash), which also opens the right tab, month or fold. */
(function () {
  'use strict';
  var bar = document.querySelector('.topbar-inner');
  if (!bar || !document.querySelector('.room')) return;

  /* ---------- the button and the dialog ---------- */
  var open = document.createElement('button');
  open.type = 'button';
  open.className = 'site-search-btn';
  open.setAttribute('aria-haspopup', 'dialog');
  open.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><span>Search</span>';
  var toggle = bar.querySelector('.nav-menu-toggle');
  bar.insertBefore(open, toggle || null);

  var dlg = document.createElement('dialog');
  dlg.className = 'site-search';
  dlg.setAttribute('aria-labelledby', 'site-search-h');
  dlg.innerHTML =
    '<form method="dialog" class="ss-head" role="search">' +
      '<h2 id="site-search-h" class="ss-h">Search the museum</h2>' +
      '<button type="submit" class="ss-close" aria-label="Close search">×</button>' +
      '<input type="search" id="ss-q" class="ss-q" autocomplete="off" spellcheck="false" placeholder="A person, place, unit, year or subject" aria-describedby="ss-count" aria-controls="ss-list">' +
    '</form>' +
    '<p class="ss-count" id="ss-count" role="status" aria-live="polite"></p>' +
    '<ul class="ss-list" id="ss-list"></ul>' +
    '<p class="ss-tip">Try <button type="button" data-q="Myer">Myer</button> <button type="button" data-q="pigeon">pigeon</button> <button type="button" data-q="Hello Girls">Hello Girls</button> <button type="button" data-q="1991">1991</button></p>';
  document.body.appendChild(dlg);
  var q = dlg.querySelector('#ss-q'), list = dlg.querySelector('#ss-list'), count = dlg.querySelector('#ss-count');
  var canModal = typeof dlg.showModal === 'function';

  function show() {
    build();
    if (canModal) dlg.showModal(); else { dlg.setAttribute('open', ''); dlg.classList.add('no-modal'); }
    q.focus(); q.select();
    if (q.value) run();
  }
  function hide() { if (canModal) { if (dlg.open) dlg.close(); } else { dlg.removeAttribute('open'); open.focus(); } }
  open.addEventListener('click', show);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) hide(); });   // the backdrop
  dlg.querySelector('.ss-close').addEventListener('click', function (e) { e.preventDefault(); hide(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      e.preventDefault(); show();
    } else if (e.key === 'Escape' && !canModal && dlg.hasAttribute('open')) hide();
  });
  dlg.querySelector('.ss-tip').addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]'); if (!b) return;
    q.value = b.getAttribute('data-q'); run(); q.focus();
  });

  /* ---------- the index ---------- */
  var INDEX = null;
  function norm(s) { return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim(); }
  function text(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }
  function roomName(room) {
    var id = room.id.replace(/^room-/, '');
    var dir = (window.MUSEUM_DIRECTORY || []).filter(function (d) { return d.go === id && !d.sub; })[0];
    var h = room.querySelector('h1');
    return dir ? dir.t : h ? text(h) : id;
  }
  function build() {
    if (INDEX) return;
    INDEX = [];
    document.querySelectorAll('section.room').forEach(function (room) {
      var rname = roomName(room), rid = room.id.replace(/^room-/, '');
      var lede = room.querySelector('.room-lede, .lede, .wrap > p');
      INDEX.push({ kind: 'Room', title: rname, body: lede ? text(lede) : '', room: rname, el: null, go: rid, w: 100 });
      // Headings, names on profile cards, calendar entries
      room.querySelectorAll('h2, h3, h4, .name, .vt').forEach(function (h) {
        if (h.closest('[aria-hidden="true"], script, .tg-panel, svg')) return;
        var t = text(h); if (t.length < 3 || t.length > 160) return;
        var card = h.closest('article.co, .profile, .dmr-profile, .card, .figure') || h;
        var p = card !== h ? card.querySelector('p') : (h.nextElementSibling && /^P$/.test(h.nextElementSibling.tagName) ? h.nextElementSibling : null);
        var kind = h.closest('article.co') ? 'Calendar' : h.closest('.profile, .dmr-profile') ? 'Person' : 'Section';
        INDEX.push({ kind: kind, title: t, body: p ? text(p) : '', room: rname, el: card, w: kind === 'Person' ? 70 : kind === 'Calendar' ? 22 : 40 });
      });
      // Passages
      room.querySelectorAll('p, li, figcaption, blockquote').forEach(function (p) {
        if (p.closest('[aria-hidden="true"], nav, .room-foot, .subnav, article.co, .tg-panel')) return;
        var t = text(p); if (t.length < 40) return;
        var sec = p.closest('.section, section, .subpanel');
        var h = sec && sec.querySelector('h2, h3, h4');
        INDEX.push({ kind: 'Passage', title: h ? text(h) : rname, body: t, room: rname, el: p, w: 8 });
      });
    });
    INDEX.forEach(function (it) { it.nt = norm(it.title); it.nb = norm(it.body); });
  }

  /* ---------- searching ---------- */
  function score(it, words, phrase) {
    var s = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i], inT = it.nt.indexOf(w), inB = it.nb.indexOf(w);
      if (inT < 0 && inB < 0) return 0;
      if (inT >= 0) s += inT === 0 || /\W/.test(it.nt.charAt(inT - 1)) ? 6 : 3;
      else s += 1;
    }
    if (it.nt.indexOf(phrase) >= 0) s += 8;
    else if (it.nb.indexOf(phrase) >= 0) s += 3;
    return s * it.w;
  }
  function snippet(body, words) {
    if (!body) return '';
    var nb = norm(body), at = -1;
    for (var i = 0; i < words.length && at < 0; i++) at = nb.indexOf(words[i]);
    if (at < 0 || body.length <= 180) return body.length > 180 ? body.slice(0, 177) + '…' : body;
    var start = Math.max(0, at - 60);
    if (start) { var sp = body.indexOf(" ", start); if (sp > 0 && sp < at) start = sp + 1; }
    return (start ? '…' : '') + body.slice(start, start + 170) + (start + 170 < body.length ? '…' : '');
  }
  // Highlight matches without inserting any page text as HTML
  function marked(str, words) {
    var frag = document.createDocumentFragment(), low = norm(str), i = 0;
    // norm() keeps length except for removed accents; fall back to plain text if lengths differ
    if (low.length !== str.length) { frag.appendChild(document.createTextNode(str)); return frag; }
    while (i < str.length) {
      var best = -1, len = 0;
      words.forEach(function (w) { var k = low.indexOf(w, i); if (k >= 0 && (best < 0 || k < best)) { best = k; len = w.length; } });
      if (best < 0) { frag.appendChild(document.createTextNode(str.slice(i))); break; }
      if (best > i) frag.appendChild(document.createTextNode(str.slice(i, best)));
      var m = document.createElement('mark'); m.textContent = str.slice(best, best + len); frag.appendChild(m);
      i = best + len;
    }
    return frag;
  }

  var tmr = null, LIMIT = 40;
  q.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(run, 120); });
  function run() {
    var phrase = norm(q.value);
    list.textContent = '';
    dlg.classList.toggle('has-q', !!phrase);
    if (phrase.length < 2) { count.textContent = ''; return; }
    var words = phrase.split(' ').filter(Boolean);
    var hits = [];
    INDEX.forEach(function (it) { var s = score(it, words, phrase); if (s) hits.push({ it: it, s: s }); });
    hits.sort(function (a, b) { return b.s - a.s; });
    // One passage per section is enough
    var seen = {}, out = [];
    hits.forEach(function (h) {
      var k = h.it.kind === 'Passage' ? h.it.room + '|' + h.it.title : h.it.kind + '|' + h.it.room + '|' + h.it.title;
      if (seen[k]) return; seen[k] = 1; out.push(h.it);
    });
    count.textContent = out.length ? (out.length > LIMIT ? 'Showing the first ' + LIMIT + ' of ' + out.length + ' results' : out.length + (out.length === 1 ? ' result' : ' results'))
      : 'Nothing found for “' + q.value.trim() + '”. Try a shorter word or another spelling.';
    out.slice(0, LIMIT).forEach(function (it) {
      var li = document.createElement('li');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ss-hit';
      var k = document.createElement('span'); k.className = 'ss-k'; k.textContent = it.kind === 'Room' ? 'Room' : it.kind + ' · ' + it.room;
      var t = document.createElement('span'); t.className = 'ss-t'; t.appendChild(marked(it.title, words));
      b.appendChild(k); b.appendChild(t);
      var sn = snippet(it.body, words);
      if (sn) { var d = document.createElement('span'); d.className = 'ss-d'; d.appendChild(marked(sn, words)); b.appendChild(d); }
      b.addEventListener('click', function () { go(it); });
      li.appendChild(b); list.appendChild(li);
    });
  }
  // Arrow keys move between the box and the results
  dlg.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    var hits = [].slice.call(list.querySelectorAll('.ss-hit')); if (!hits.length) return;
    var i = hits.indexOf(document.activeElement);
    e.preventDefault();
    if (e.key === 'ArrowDown') (i < 0 ? hits[0] : hits[Math.min(hits.length - 1, i + 1)]).focus();
    else if (i <= 0) q.focus(); else hits[i - 1].focus();
  });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); var f = list.querySelector('.ss-hit'); if (f) f.click(); }
  });

  var n = 0;
  function go(it) {
    hide();
    var id;
    if (!it.el) id = it.go;
    else { if (!it.el.id) it.el.id = 'find-' + (++n); id = it.el.id; }
    if (location.hash === '#' + id) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = id;
    if (it.el) {
      it.el.classList.remove('ss-found'); void it.el.offsetWidth; it.el.classList.add('ss-found');
      setTimeout(function () { it.el.classList.remove('ss-found'); }, 2600);
    }
  }
})();
