/* Battlefield film frames (css/battlefield-film.css)
   Turns each <figure class="bf"> into a National Archives film shown inside a frame
   drawn for its period. Nothing is downloaded until the visitor presses Play.

   <figure class="bf" data-era="ww1" data-src="https://catalog.archives.gov/medialz/...mp4"
           data-poster="https://catalog.archives.gov/iiif/3/.../full/800,/0/default.jpg"
           data-start="95" data-end="260" data-silent
           data-kicker="From the National Archives" data-title="Signal Corps in France, 1918"
           data-place="Somewhere in France · 1918"
           data-naid="25002" data-local="111-H-1501" data-date="1918 (compiled 1936)">
     <p class="bf-cap">What the film shows, in the museum's own words.</p>
   </figure>
   data-start/data-end (seconds) play one scene of a longer reel. */
(function () {
  'use strict';
  var figs = [].slice.call(document.querySelectorAll('figure.bf'));
  if (!figs.length) return;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clock(s) { s = Math.round(+s || 0); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  figs.forEach(function (f) {
    var d = f.dataset, cap = f.querySelector('.bf-cap');
    f.setAttribute('data-tour-skip', '');
    var head = document.createDocumentFragment();
    if (d.kicker) head.appendChild(el('p', 'bf-kicker', d.kicker));
    if (d.title) head.appendChild(el('h4', 'bf-title', d.title));

    var frame = el('div', 'bf-frame');
    var deco = el('div', 'bf-deco'); deco.setAttribute('aria-hidden', 'true');
    var stage = el('div', 'bf-stage');
    if (d.poster) { var p = el('img', 'bf-poster'); p.src = d.poster; p.alt = ''; p.loading = 'lazy'; p.decoding = 'async'; stage.appendChild(p); }
    stage.appendChild(el('div', 'bf-grain'));
    var play = el('button', 'bf-play'); play.type = 'button';
    play.innerHTML = '<b aria-hidden="true">▶</b><span></span>';
    var len = (d.end && d.start != null) ? (d.end - (d.start || 0)) : (+d.length || 0);
    play.querySelector('span').textContent = 'Play the film' + (len ? ' · ' + clock(len) : '');
    play.setAttribute('aria-label', 'Play the film: ' + (d.title || 'National Archives film') + (len ? ', ' + clock(len) + ' long' : '') + (d.silent != null ? ', silent' : ''));
    stage.appendChild(play);
    frame.appendChild(deco); frame.appendChild(stage);
    if (d.place) { var pl = el('span', 'bf-place', d.place); pl.setAttribute('aria-hidden', 'true'); frame.appendChild(pl); }

    var meta = el('p', 'bf-meta');
    if (d.silent != null) meta.appendChild(el('span', 'bf-chip', 'Silent film'));
    var src = 'Film: National Archives' + (d.local ? ', ' + d.local : '') + (d.date ? ', ' + d.date : '') + (d.start ? '; scene from ' + clock(d.start) + ' to ' + clock(d.end) + ' of the reel' : '') + '. ';
    meta.appendChild(document.createTextNode(src));
    if (d.naid) {
      var a = el('a', null, 'Catalog record ↗'); a.href = 'https://catalog.archives.gov/id/' + d.naid; a.target = '_blank'; a.rel = 'noopener';
      meta.appendChild(a);
    }

    f.insertBefore(head, f.firstChild);
    f.insertBefore(frame, cap || null);
    f.appendChild(meta);

    play.addEventListener('click', function () {
      var v = el('video');
      v.controls = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('title', d.title || 'National Archives film');
      v.src = d.src + (d.start ? '#t=' + d.start + (d.end ? ',' + d.end : '') : '');
      stage.insertBefore(v, stage.firstChild);
      var poster = stage.querySelector('.bf-poster'); if (poster) poster.remove();
      play.remove();
      // one film at a time across the museum
      document.querySelectorAll('figure.bf video').forEach(function (o) { if (o !== v) o.pause(); });
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      v.focus();
    });
  });

  // Leaving the room stops the film.
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-goto]')) return;
    document.querySelectorAll('figure.bf video').forEach(function (v) { v.pause(); });
  });
})();
