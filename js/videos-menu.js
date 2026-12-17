/* Videos drop-down in the top menu (owner's request, 17 Dec 2026): every museum film in one place.
   It reads the film list that js/films.js builds in the Auditorium (#film-grid), so a film added
   there appears here too. Picking a film opens the Auditorium and plays it in the player. */
(function () {
  'use strict';
  var wrap = document.querySelector('.nav-videos'), btn = wrap && wrap.querySelector('.nav-videos-toggle');
  var panel = document.getElementById('nav-videos-panel'), grid = document.getElementById('film-grid');
  if (!wrap || !btn || !panel || !grid) return;

  function annex(c) { return c.querySelector('.fc-annex').textContent; }
  var GROUPS = [
    {k: 'Room films', test: function (id, c) { return !/^(pic|log)-/.test(id) && !/Annex/.test(annex(c)); }},
    {k: 'Annex films', test: function (id, c) { return !/^(pic|log)-/.test(id) && /Annex/.test(annex(c)); }},
    {k: 'Picture films', test: function (id) { return /^pic-/.test(id); }},
    {k: 'From the Log', test: function (id) { return /^log-/.test(id); }}
  ];
  var cards = [].slice.call(grid.querySelectorAll('.film-card'));
  var cols = panel.querySelector('.nav-videos-cols');
  GROUPS.forEach(function (g) {
    var mine = cards.filter(function (c) { return g.test(c.getAttribute('data-film'), c); });
    if (!mine.length) return;
    var col = document.createElement('div'); col.className = 'nav-col';
    var k = document.createElement('span'); k.className = 'nav-col-k'; k.textContent = g.k + ' (' + mine.length + ')';
    col.appendChild(k);
    mine.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nav-video';
      b.setAttribute('data-video', c.getAttribute('data-film'));
      var t = document.createElement('span'); t.className = 'nv-t'; t.textContent = c.querySelector('h4').textContent;
      var s = document.createElement('span'); s.className = 'nv-s'; s.textContent = c.querySelector('.fc-annex').textContent;
      b.appendChild(t); b.appendChild(s); col.appendChild(b);
    });
    cols.appendChild(col);
  });
  cols.style.setProperty('--nv-cols', cols.children.length);

  function setOpen(open) {
    panel.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var r = document.getElementById('nav-rooms-panel'), rb = document.querySelector('.nav-rooms-toggle');
      if (r && !r.hidden) { r.hidden = true; if (rb) rb.setAttribute('aria-expanded', 'false'); } }
  }
  btn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(panel.hidden); });
  document.addEventListener('click', function (e) {
    if (e.target.closest('.nav-rooms-toggle')) { setOpen(false); return; }
    if (!panel.hidden && !e.target.closest('.nav-videos')) setOpen(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); btn.focus(); } });

  function closePhoneMenu() {
    var nav = document.getElementById('topbar-nav'), mb = document.querySelector('.nav-menu-toggle');
    if (nav && nav.classList.contains('open') && mb) mb.click();
  }
  panel.addEventListener('click', function (e) {
    var v = e.target.closest('[data-video]'), all = e.target.closest('.nav-videos-all');
    if (!v && !all) return;
    setOpen(false); closePhoneMenu();
    var aud = document.querySelector('.nav-rooms-panel [data-goto="auditorium"]');
    if (aud) aud.click();
    if (!v) return;
    var card = grid.querySelector('.film-card[data-film="' + v.getAttribute('data-video') + '"] .fc-watch');
    setTimeout(function () { if (card) card.click(); }, 350);
  });
})();
