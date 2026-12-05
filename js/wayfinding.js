/* Wayfinding helpers
   1. Rooms already visited get a check mark in the Rooms menu and the Museum Directory.
      They come from the Museum Passport (localStorage "museum-passport", written by engage.js).
   2. In a long room, a "Back to the top" button appears after the visitor has scrolled well
      down; it returns to the room's chapter list or tabs when it has one, else to its heading. */
(function () {
  'use strict';

  /* ---------- 1. visited rooms ---------- */
  function stamps() {
    try { var p = JSON.parse(localStorage.getItem('museum-passport') || '{}'); return Array.isArray(p.stamps) ? p.stamps : []; }
    catch (e) { return []; }
  }
  function markVisited() {
    var seen = stamps();
    document.querySelectorAll('.nav-rooms-panel button[data-goto], .dir-item[data-goto], .drawn-card[data-goto]').forEach(function (b) {
      if (b.hasAttribute('data-avsub')) return;
      var on = seen.indexOf(b.getAttribute('data-goto')) >= 0;
      b.classList.toggle('visited', on);
      var tag = b.querySelector('.vis-tag');
      if (on && !tag) {
        tag = document.createElement('span');
        tag.className = 'vis-tag';
        tag.innerHTML = '<span aria-hidden="true">✓</span><span class="sr-only"> (visited)</span>';
        b.appendChild(tag);
      } else if (!on && tag) tag.remove();
      // Directory tiles carry an aria-label ("Go to …"), which hides the inner text from screen readers.
      var al = b.getAttribute('aria-label');
      if (al) {
        if (!b.hasAttribute('data-base-label')) b.setAttribute('data-base-label', al);
        b.setAttribute('aria-label', b.getAttribute('data-base-label') + (on ? ' (visited)' : ''));
      }
    });
  }
  // engage.js stamps the passport 50 ms after a room opens.
  document.addEventListener('click', function (e) { if (e.target.closest('[data-goto]')) setTimeout(markVisited, 120); });
  window.addEventListener('hashchange', function () { setTimeout(markVisited, 120); });
  setTimeout(markVisited, 400);

  /* ---------- 2. back to the top of a long room ---------- */
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'room-top';
  btn.hidden = true;
  document.body.appendChild(btn);

  function room() { return document.querySelector('.room.active'); }
  function anchorOf(r) {
    return r.querySelector('.av-chapters') || r.querySelector('.subnav') ||
      r.querySelector('h1.room-title') || r.querySelector('h1');
  }
  function update() {
    var r = room();
    var show = !!r && r.id !== 'room-lobby' && window.scrollY > window.innerHeight * 1.5;
    if (show) {
      var a = anchorOf(r);
      var label = a && a.classList.contains('av-chapters') ? 'Chapters' : a && a.classList.contains('subnav') ? 'Sections' : 'Top of room';
      btn.innerHTML = '<span aria-hidden="true">↑</span> ' + label;
      btn.setAttribute('aria-label', 'Back to the top of this room' + (label === 'Top of room' ? '' : ': ' + label.toLowerCase()));
    }
    btn.hidden = !show;
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }, { passive: true });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-goto]')) setTimeout(update, 60); });

  btn.addEventListener('click', function () {
    var r = room(); if (!r) return;
    var a = anchorOf(r); if (!a) return;
    var bar = document.querySelector('header.topbar');
    var y = a.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 0) - 12;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
    // Keyboard and screen-reader users land on the first chapter, or on the heading.
    var f = a.matches('h1') ? a : a.querySelector('button, a');
    if (f) {
      if (f.matches('h1') && !f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1');
      try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); }
    }
  });
})();
