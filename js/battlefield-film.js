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
   data-start/data-end (seconds) play one scene of a longer reel.

   Narrated description for silent films: an <ol class="bf-vo" hidden> of <li data-t="seconds">lines</li>
   inside the figure. The museum's narrator (js/narrator.js) reads each line when the film reaches its time.
   The narration is separate from the film: it is the museum's description of what is on screen, and the
   page says so beside the film, on the picture while it plays, and in the transcript. */
(function () {
  'use strict';
  var figs = [].slice.call(document.querySelectorAll('figure.bf'));
  if (!figs.length) return;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clock(s) { s = Math.round(+s || 0); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  figs.forEach(function (f) {
    var d = f.dataset, cap = f.querySelector('.bf-cap');
    var voList = f.querySelector('ol.bf-vo');
    var cues = voList ? [].map.call(voList.querySelectorAll('li'), function (li) { return { t: +li.getAttribute('data-t') || 0, text: li.textContent.replace(/\s+/g, ' ').trim() }; })
      .filter(function (c) { return c.text; }).sort(function (a, b) { return a.t - b.t; }) : [];
    var narrated = cues.length > 0 && !!window.MuseumNarrator;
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
    play.setAttribute('aria-label', 'Play the film: ' + (d.title || 'National Archives film') + (len ? ', ' + clock(len) + ' long' : '') + (d.silent != null ? ', silent' : '') + (narrated ? ', with a narrated description added by the museum' : ''));
    stage.appendChild(play);
    frame.appendChild(deco); frame.appendChild(stage);
    if (d.place) { var pl = el('span', 'bf-place', d.place); pl.setAttribute('aria-hidden', 'true'); frame.appendChild(pl); }

    var meta = el('p', 'bf-meta');
    if (d.silent != null) meta.appendChild(el('span', 'bf-chip', 'Silent film'));
    if (narrated) meta.appendChild(el('span', 'bf-chip bf-chip-vo', 'Narration added by the museum'));
    var src = 'Film: National Archives' + (d.local ? ', ' + d.local : '') + (d.date ? ', ' + d.date : '') + (d.start ? '; scene from ' + clock(d.start) + ' to ' + clock(d.end) + ' of the reel' : '') + '. ';
    meta.appendChild(document.createTextNode(src));
    if (d.naid) {
      var a = el('a', null, 'Catalog record ↗'); a.href = 'https://catalog.archives.gov/id/' + d.naid; a.target = '_blank'; a.rel = 'noopener';
      meta.appendChild(a);
    }

    // the notice that the voice is the museum's, not the film's
    var vo = null;
    if (narrated) {
      var badge = el('span', 'bf-vo-badge', 'Museum narration'); badge.appendChild(el('span', 'bf-vo-long', ' \u00b7 not the film\u2019s own sound'));
      badge.setAttribute('aria-hidden', 'true'); badge.hidden = true; stage.appendChild(badge);
      var now = el('p', 'bf-vo-now'); now.hidden = true; stage.appendChild(now);
      var note = el('div', 'bf-vo-note');
      var nh = el('p', 'bf-vo-h'); nh.appendChild(el('b', null, 'Narrated description')); nh.appendChild(document.createTextNode(' \u00b7 added by the museum'));
      note.appendChild(nh);
      note.appendChild(el('p', null, 'This film is silent. The picture and the narration are separate: the voice you hear is not the film\u2019s sound and was not recorded with it. The museum wrote it to describe what is happening on screen, so you can better follow what you are seeing. It plays alongside the film, and its timing is approximate.'));
      var row = el('div', 'bf-vo-row');
      row.appendChild(MuseumNarrator.button('bf-vo-btn'));
      var tr = el('details', 'bf-vo-tr'); tr.appendChild(el('summary', null, 'Read the narration'));
      var ol = el('ol');
      cues.forEach(function (c) { var li = el('li'); li.appendChild(el('span', 'bf-vo-t', clock(c.t))); li.appendChild(document.createTextNode(' ' + c.text)); ol.appendChild(li); });
      tr.appendChild(ol); row.appendChild(tr); note.appendChild(row);
      vo = { badge: badge, now: now, note: note, next: 0 };
      voList.remove();
    }

    f.insertBefore(head, f.firstChild);
    f.insertBefore(frame, cap || null);
    if (vo) f.insertBefore(vo.note, cap || null);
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
      if (vo) narrate(v, stage);
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      v.focus();
    });

    // Reads each line of the description as the film reaches it. A line that is still being spoken is
    // never cut off by the next: the next waits its turn, and after a jump in the film the narration
    // picks up from the line for that point.
    function narrate(v, owner) {
      var speaking = false, shown = -1;
      function show(i) {
        shown = i; vo.now.textContent = i >= 0 ? cues[i].text : ''; vo.now.hidden = i < 0 || !MuseumNarrator.on();
      }
      function idx(t) { var i = -1; cues.forEach(function (c, k) { if (c.t <= t + 0.25) i = k; }); return i; }
      function tick() {
        if (v.paused || speaking || !MuseumNarrator.on()) return;
        if (vo.next >= cues.length || cues[vo.next].t > v.currentTime + 0.25) return;
        var i = vo.next; vo.next = i + 1;
        speaking = true; show(i);
        MuseumNarrator.say(cues[i].text, function () { speaking = false; setTimeout(tick, 400); }, owner);
      }
      function onState() { vo.badge.hidden = v.paused || !MuseumNarrator.on(); if (v.paused) { MuseumNarrator.stop(owner); speaking = false; } else tick(); }
      v.addEventListener('timeupdate', tick);
      v.addEventListener('play', onState);
      v.addEventListener('pause', onState);
      v.addEventListener('seeking', function () { MuseumNarrator.stop(owner); speaking = false; var i = idx(v.currentTime); vo.next = Math.max(0, i); show(-1); });
      v.addEventListener('ended', function () { vo.badge.hidden = true; show(-1); vo.next = 0; });
      MuseumNarrator.onHalt(function (o) { if (o === owner) speaking = false; });
      vo.next = 0;
      // the first line starts with the press of Play, so phones allow the voice
      if (MuseumNarrator.on()) { vo.next = 1; speaking = true; show(0); MuseumNarrator.say(cues[0].text, function () { speaking = false; setTimeout(tick, 400); }, owner); }
      vo.badge.hidden = !MuseumNarrator.on();
      // the Narration button turned off mid-film stops the voice at once; turned back on, it resumes at the current scene
      document.addEventListener('click', function (e) {
        if (!e.target.closest || !e.target.closest('.narr-btn')) return;
        setTimeout(function () {
          speaking = false;
          if (MuseumNarrator.on()) { vo.next = Math.max(0, idx(v.currentTime)); tick(); } else show(-1);
          vo.badge.hidden = v.paused || !MuseumNarrator.on();
        }, 0);
      });
    }
  });

  // Leaving the room stops the film.
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-goto]')) return;
    document.querySelectorAll('figure.bf video').forEach(function (v) { v.pause(); });
  });
})();
