/*
 * Immersive room prototype: the Coding and Encryption Annex as a place you stand in.
 *
 * The room is the concept drawing (assets/renders/codes.jpg), full screen. Everything that can be
 * looked at is a button over the picture; selecting one moves the camera to it and opens a placard.
 * The placards are filled from the room's own page (rooms/96-codes.html) when the visit starts,
 * so the text, films and the Enigma replica are the museum's and never go out of date here.
 */
(function () {
  'use strict';
  var W = 1600, H = 900;
  // where the museum's own files are: the folder above locally; the live museum in the shared copy
  var BASE = window.MUSEUM_BASE || '../';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var vp = $('#viewport'), scene = $('#scene'), placard = $('#placard'), body = document.body;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = function () { return innerWidth <= 760; };

  /* ================= camera ================= */
  var cam = { s: 1, tx: 0, ty: 0 };
  var look = { cx: 0.5, cy: 0.5 };      // the point of the room in the middle of the screen
  var par = { x: 0, y: 0 };              // a little movement with the mouse, as if turning your head
  var focused = null;

  function baseScale() { return Math.max(innerWidth / W, innerHeight / H) * (narrow() ? 1 : 1.02); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function apply(moving) {
    scene.classList.toggle('moving', !!moving);
    scene.style.transform = 'translate(' + cam.tx.toFixed(1) + 'px,' + cam.ty.toFixed(1) + 'px) scale(' + cam.s.toFixed(4) + ')';
  }
  function idle(moving, zoom) {
    var s = baseScale() * (zoom || 1);
    var vw = innerWidth, vh = innerHeight;
    var cx = look.cx + par.x * 0.018, cy = look.cy + par.y * 0.018;
    cam.s = s;
    cam.tx = clamp(vw / 2 - cx * W * s, vw - W * s, 0);
    cam.ty = clamp(vh / 2 - cy * H * s, vh - H * s, 0);
    apply(moving);
  }
  function focusOn(btn) {
    var r = { x: btn.offsetLeft, y: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight };
    var vw = innerWidth, vh = innerHeight, s0 = baseScale();
    var aw, ah, X, Y;
    if (narrow()) { aw = vw; ah = vh * 0.36 - 56; X = vw / 2; Y = 56 + ah / 2; }
    else { aw = vw - placard.offsetWidth; ah = vh - 80; X = aw / 2; Y = vh / 2 + 20; }
    var s = clamp(Math.min(aw * 0.62 / r.w, ah * 0.62 / r.h), s0 * 1.15, s0 * 2.6);
    cam.s = s;
    cam.tx = clamp(X - (r.x + r.w / 2) * s, aw - W * s, 0);
    cam.ty = clamp(Y - (r.y + r.h / 2) * s, (narrow() ? 56 + ah : vh) - H * s, 0);
    scene.style.setProperty('--fx', ((r.x + r.w / 2) / W * 100) + '%');
    scene.style.setProperty('--fy', ((r.y + r.h / 2) / H * 100) + '%');
    apply(!reduce);
  }
  addEventListener('resize', function () { focused ? focusOn(focused) : idle(false); });

  // look around: drag (or swipe) the room; the mouse turns your head a little
  var drag = null;
  vp.addEventListener('pointerdown', function (e) {
    if (focused || e.target.closest('.hot, .door')) return;
    drag = { x: e.clientX, y: e.clientY, cx: look.cx, cy: look.cy, moved: false };
    vp.setPointerCapture(e.pointerId);
  });
  vp.addEventListener('pointermove', function (e) {
    if (drag) {
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; vp.classList.add('dragging'); }
      look.cx = clamp(drag.cx - dx / (W * cam.s), 0, 1);
      look.cy = clamp(drag.cy - dy / (H * cam.s), 0, 1);
      idle(false);
    } else if (!focused && e.pointerType === 'mouse' && !reduce) {
      par.x = e.clientX / innerWidth - 0.5; par.y = e.clientY / innerHeight - 0.5;
      idle(false);
    }
  });
  vp.addEventListener('pointerup', function () { drag = null; vp.classList.remove('dragging'); });
  vp.addEventListener('pointercancel', function () { drag = null; vp.classList.remove('dragging'); });
  addEventListener('keydown', function (e) {
    if (focused || e.target.closest('input, textarea, .enigma')) return;
    var k = { ArrowLeft: [-0.06, 0], ArrowRight: [0.06, 0], ArrowUp: [0, -0.06], ArrowDown: [0, 0.06] }[e.key];
    if (k) { look.cx = clamp(look.cx + k[0], 0, 1); look.cy = clamp(look.cy + k[1], 0, 1); idle(true); }
  });

  /* ================= the room's own content ================= */
  var room = null;            // the parsed rooms/96-codes.html
  var built = {};             // exhibit id -> its placard body, built once (the Enigma keeps its state)

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function fixUrls(node) {     // the room file's links are written from the site root
    $$('[src], [href]', node).forEach(function (n) {
      ['src', 'href'].forEach(function (a) {
        var v = n.getAttribute(a);
        if (v && !/^(https?:|#|mailto:|\.\.\/|data:)/.test(v)) n.setAttribute(a, BASE + v);
      });
      if (n.tagName === 'A' && /^https?:/.test(n.getAttribute('href') || '')) { n.target = '_blank'; n.rel = 'noopener'; }
    });
    $$('img[loading]', node).forEach(function (i) { i.removeAttribute('loading'); });
    $$('[data-goto]', node).forEach(function (b) { b.addEventListener('click', function () { location.href = BASE + 'index.html#' + b.dataset.goto; }); });
    return node;
  }
  function section(start) {
    return $$('.section', room).filter(function (s) { var h = $('h2', s); return h && h.textContent.trim().indexOf(start) === 0; })[0];
  }
  function card(title) {
    return $$('.sat-card', room).filter(function (c) { var h = $('h3', c); return h && h.textContent.trim() === title; })[0];
  }
  function cardNode(c, tag) {
    var a = el(tag || 'div');
    a.appendChild(el('span', 'yr', $('.sat-yr', c).innerHTML));
    a.appendChild(el('h3', null, $('h3', c).innerHTML));
    $$('p', c).forEach(function (p) { a.appendChild(fixUrls(p.cloneNode(true))); });
    return a;
  }
  function prose(sec) {      // a section's text without its kicker and heading
    var f = document.createDocumentFragment();
    $$(':scope > *', sec).forEach(function (n) {
      if (n.matches('.ax-kicker, .sat-h, h2')) return;
      f.appendChild(fixUrls(n.cloneNode(true)));
    });
    return f;
  }
  function action(icon, title, sub, onClick, href) {
    var b = el(href ? 'a' : 'button', 'pl-btn');
    if (href) { b.href = href; } else { b.type = 'button'; b.addEventListener('click', onClick); }
    b.innerHTML = '<span class="ic">' + icon + '</span><span><b></b><small></small></span>';
    $('b', b).textContent = title; $('small', b).textContent = sub || '';
    return b;
  }
  function lede(id) { var s = room.getElementById ? room.getElementById(id) : $('#' + id, room); var p = s && $('.lede', s); return p ? p.textContent.replace(/^Turn your sound on and press Play:\s*/i, '').replace(/^./, function (c) { return c.toUpperCase(); }) : ''; }
  function stories(list) {
    var box = el('div', 'pl-actions');
    $$('.arch-list a', room).forEach(function (a) {
      var key = a.getAttribute('href').split('#')[1];
      if (list && list.indexOf(key) < 0) return;
      var yr = $('b', a).textContent, sub = $('span', a).textContent;
      var title = a.childNodes[1] ? a.childNodes[1].textContent.trim() : a.textContent;
      box.appendChild(action('▶', yr + ' · ' + title, sub + ' · a narrated picture story, about a minute', function () { theater(BASE + a.getAttribute('href')); }));
    });
    return box;
  }

  var FILMS = [
    { id: 'codes-film', src: BASE + 'stories/codes-film.html', t: 'Code Makers and Code Breakers' },
    { id: 'codes-ai-film', src: BASE + 'stories/codes-ai-film.html?v=1', t: 'From Machines to AI' },
    { id: 'codes-reel', src: BASE + 'stories/reel-codes.html?v=3', t: 'The Codes Annex in Pictures' },
    { id: 'log-enormous', src: BASE + 'stories/log-enormous.html?v=1', t: 'ENORMOUS: A Venona Decrypt' }
  ];

  var EXHIBITS = {
    sign: { k: 'About this room', t: function () { return $('.room-title', room).textContent; }, b: function () {
      var f = el('div');
      f.appendChild(el('p', null, '<em>' + $('.room-dek', room).innerHTML + '</em>'));
      f.appendChild(prose(section('Keeping the message secret')));
      f.appendChild(el('h3', null, 'Short stories from the archives'));
      f.appendChild(stories());
      return f;
    } },
    disk: { k: 'On the wall · Civil War', t: 'The cipher disk', b: function () {
      var f = el('div');
      $$('p', cardNode(card('The cipher disk'))).forEach(function (p) { f.appendChild(p); });
      var why = $$('p', section('Keeping the message secret')).filter(function (p) { return /cipher disk/i.test(p.textContent); })[0];
      if (why) f.appendChild(fixUrls(why.cloneNode(true)));
      f.appendChild(el('h3', null, 'Try it: turn the inner disk'));
      f.appendChild(cipherDisk());
      return f;
    } },
    friedman: { k: 'Photograph · October 1933', t: 'William F. Friedman', b: function () {
      var f = el('div');
      var fig = $('.ax-photo', room);
      if (fig) { var c = fixUrls(fig.cloneNode(true)); c.removeAttribute('style'); f.appendChild(c); }
      ['William Friedman at Riverbank', 'The Signal Intelligence Service', 'Purple, and MAGIC'].forEach(function (t) { var c = card(t); if (c) f.appendChild(cardNode(c)); });
      return f;
    } },
    enigma: { k: 'In the case · Germany, 1918 to 1945', t: 'The Enigma', b: function () {
      var f = el('div');
      f.appendChild(prose(section('The Enigma')));
      return f;
    }, after: loadEnigma },
    sigaba: { k: 'In the case · United States, 1935 to 1945', t: 'SIGABA and SIGSALY', b: function () {
      var f = el('div');
      ['SIGABA', 'SIGSALY', 'Venona'].forEach(function (t) { var c = card(t); if (c) f.appendChild(cardNode(c)); });
      f.appendChild(el('h3', null, 'Hear their stories'));
      var box = stories(['sigaba', 'sigsaly']);
      box.appendChild(action('▶', FILMS[3].t, lede('log-enormous'), function () { theater(FILMS[3].src); }));
      f.appendChild(box);
      return f;
    } },
    films: { k: 'The screen · Films in this room', t: 'Now showing', b: function () {
      var f = el('div');
      f.appendChild(el('p', null, 'Sit down, turn your sound on, and pick a film. Each one opens full screen; close it to come back to the room.'));
      var box = el('div', 'pl-actions');
      FILMS.forEach(function (m) { box.appendChild(action('▶', m.t, lede(m.id), function () { theater(m.src); })); });
      f.appendChild(box);
      return f;
    } },
    timeline: { k: 'Wall · 1860s to today', t: 'Code makers and code breakers', wide: true, b: function () {
      var f = el('div');
      [['1860s to 1952', 'Code makers and code breakers'], ['1976 to today', 'From machines to mathematics'], ['Artificial intelligence', 'What artificial intelligence is changing'], ['More code makers and code breakers', 'More Code Makers']].forEach(function (era) {
        var sec = era[0] === 'Artificial intelligence' ? section('From machines to mathematics') : section(era[1]);
        if (!sec) return;
        var cards = $$('.sat-card', sec);
        if (era[1] === 'From machines to mathematics') {   // its AI cards get their own row
          var ai = $$('h3, .sat-h, h2', sec).filter(function (h) { return /artificial intelligence is changing/i.test(h.textContent); })[0];
          if (ai) cards = cards.filter(function (c) { return ai.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_PRECEDING; });
        }
        if (era[1] === 'What artificial intelligence is changing') {
          var host = section('From machines to mathematics');
          var head = host && $$('h3, h2, .sat-h', host).filter(function (h) { return /artificial intelligence is changing/i.test(h.textContent); })[0];
          cards = head ? $$('.sat-card', host).filter(function (c) { return head.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING; }) : [];
        }
        if (!cards.length) return;
        f.appendChild(el('div', 'tl-era', era[0]));
        var row = el('div', 'tl');
        cards.forEach(function (c) { row.appendChild(cardNode(c, 'article')); });
        f.appendChild(row);
      });
      var src = $('.sat-src', section('Code makers and code breakers') || room);
      if (src) f.appendChild(fixUrls(el('p', 'src', src.innerHTML)));
      f.appendChild(el('p', 'src', 'Scroll each row sideways to walk along the wall.'));
      return f;
    } },
    gordon: { k: 'Wall · At Fort Gordon', t: 'Where the Army\u2019s cyber force lives', b: function () {
      var f = el('div');
      f.appendChild(el('h3', null, 'U.S. Army Cyber Command'));
      f.appendChild(prose(section('U.S. Army Cyber Command')));
      var sec = section('Where the Army');
      $$('.sat-card', sec).forEach(function (c) { f.appendChild(cardNode(c)); });
      return f;
    } }
  };
  var ORDER = ['sign', 'disk', 'friedman', 'enigma', 'sigaba', 'timeline', 'gordon', 'films'];

  var enigmaLoaded = false;
  function loadEnigma() {
    if (enigmaLoaded || !$('#enigma')) return;
    enigmaLoaded = true;
    var s = document.createElement('script'); s.src = BASE + 'js/enigma.js'; document.body.appendChild(s);
  }

  /* ================= the working cipher disk ================= */
  function cipherDisk() {
    var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', shift = 3;
    var box = el('div', 'cdisk');
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '-150 -150 300 300'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'A cipher disk: an outer ring of plain letters and an inner ring of cipher letters that turns');
    function ring(r1, r2, fill, stroke, textFill, size, cls) {
      var g = document.createElementNS(ns, 'g'); if (cls) g.setAttribute('class', cls);
      var c = document.createElementNS(ns, 'circle'); c.setAttribute('r', r1); c.setAttribute('fill', fill); c.setAttribute('stroke', stroke); c.setAttribute('stroke-width', 3); g.appendChild(c);
      for (var i = 0; i < 26; i++) {
        var a = i / 26 * 2 * Math.PI, t = document.createElementNS(ns, 'text');
        t.setAttribute('x', Math.sin(a) * r2); t.setAttribute('y', -Math.cos(a) * r2 + size * 0.36);
        t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', size); t.setAttribute('font-family', 'Spectral, Georgia, serif'); t.setAttribute('font-weight', 700);
        t.setAttribute('fill', textFill); t.setAttribute('transform', 'rotate(' + (i * 360 / 26) + ' ' + (Math.sin(a) * r2) + ' ' + (-Math.cos(a) * r2) + ')');
        t.textContent = A[i]; g.appendChild(t);
        var l = document.createElementNS(ns, 'line'), b = (i + 0.5) / 26 * 2 * Math.PI;
        l.setAttribute('x1', Math.sin(b) * (r2 - size * 0.8)); l.setAttribute('y1', -Math.cos(b) * (r2 - size * 0.8));
        l.setAttribute('x2', Math.sin(b) * (r1)); l.setAttribute('y2', -Math.cos(b) * (r1)); l.setAttribute('stroke', stroke); l.setAttribute('stroke-width', 1); l.setAttribute('opacity', .5);
        g.appendChild(l);
      }
      return g;
    }
    svg.appendChild(ring(146, 128, '#f7f3e6', '#241d10', '#241d10', 17));
    var inner = ring(110, 92, '#e0bc4a', '#241d10', '#241d10', 15, 'inner');
    var hub = document.createElementNS(ns, 'circle'); hub.setAttribute('r', 72); hub.setAttribute('fill', '#1b1b19'); inner.appendChild(hub);
    var dot = document.createElementNS(ns, 'circle'); dot.setAttribute('r', 7); dot.setAttribute('fill', '#e0bc4a'); inner.appendChild(dot);
    svg.appendChild(inner);
    var ctl = el('div', 'cdisk-ctl', '<button type="button" aria-label="Turn the inner disk back">◀</button><span aria-live="polite"></span><button type="button" aria-label="Turn the inner disk forward">▶</button>');
    var lab = el('label', null, 'Your message'); var inp = el('input'); inp.value = 'ATTACK AT DAWN'; inp.maxLength = 80; inp.setAttribute('aria-label', 'Your message');
    var out = el('div', 'cdisk-out'); out.setAttribute('aria-live', 'polite');
    function draw() {
      inner.style.transform = 'rotate(' + (-shift * 360 / 26) + 'deg)';
      $('span', ctl).textContent = 'Key: A → ' + A[shift];
      out.textContent = inp.value.toUpperCase().replace(/[A-Z]/g, function (c) { return A[(A.indexOf(c) + shift) % 26]; });
    }
    $$('button', ctl)[0].addEventListener('click', function () { shift = (shift + 25) % 26; draw(); });
    $$('button', ctl)[1].addEventListener('click', function () { shift = (shift + 1) % 26; draw(); });
    inp.addEventListener('input', draw);
    // drag the disk round
    var d0 = null;
    svg.addEventListener('pointerdown', function (e) { var r = svg.getBoundingClientRect(); d0 = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, s: shift, a: Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) }; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove', function (e) { if (!d0) return; var a = Math.atan2(e.clientY - d0.cy, e.clientX - d0.cx); var steps = Math.round((d0.a - a) / (2 * Math.PI) * 26); shift = ((d0.s + steps) % 26 + 26) % 26; draw(); });
    svg.addEventListener('pointerup', function () { d0 = null; });
    box.appendChild(svg); box.appendChild(ctl); box.appendChild(lab); box.appendChild(inp);
    box.appendChild(el('label', null, 'What the enemy sees'));
    box.appendChild(out);
    box.appendChild(el('p', 'src', 'Find each letter of your message on the outer ring; write down the letter beside it on the inner ring. Your correspondent sets the same key and reads it back. A simple disk like this is easy to break by counting letters, which is why the Signal Corps changed the key often.'));
    draw();
    return box;
  }

  /* ================= placard ================= */
  var hotByEx = {};
  $$('.hot').forEach(function (b) { hotByEx[b.dataset.ex] = b; b.addEventListener('click', function () { open(b.dataset.ex); }); });
  var seen = {};
  try { seen = JSON.parse(localStorage.getItem('proto-codes-seen') || '{}'); } catch (e) {}
  function count() {
    var n = ORDER.filter(function (k) { return seen[k]; }).length;
    var c = $('#hud-count'); c.textContent = n === ORDER.length ? 'Room complete ✓' : n + ' / ' + ORDER.length + ' explored';
    c.classList.toggle('done', n === ORDER.length);
    ORDER.forEach(function (k) { hotByEx[k].classList.toggle('seen', !!seen[k]); });
    return n;
  }
  function stamp() {
    var s = el('div', 'stamp', 'Coding &amp; Encryption<small>Passport stamped · room complete</small>');
    document.body.appendChild(s);
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.classList.add('show'); }); });
    sound.chime();
    setTimeout(function () { s.classList.remove('show'); setTimeout(function () { s.remove(); }, 500); }, 2600);
  }
  var current = null, lastFocus = null;
  function open(ex) {
    var X = EXHIBITS[ex];
    if (!X || !room) return;
    if (!current) lastFocus = document.activeElement;
    current = ex;
    focused = hotByEx[ex];
    $$('.hot').forEach(function (b) { b.classList.toggle('active', b === focused); });
    body.classList.add('focused');
    placard.hidden = false;
    placard.classList.toggle('wide', !!X.wide);
    $('#pl-kicker').textContent = X.k;
    $('#pl-title').textContent = typeof X.t === 'function' ? X.t() : X.t;
    var b = $('#pl-body');
    b.replaceChildren(built[ex] || (built[ex] = X.b()));
    placard.scrollTop = 0;
    requestAnimationFrame(function () { if (!focused) return; placard.classList.add('open'); focusOn(focused); });
    if (X.after) X.after();
    setTimeout(function () { $('#pl-title').focus({ preventScroll: true }); }, 400);
    sound.duck(true);
    if (!seen[ex]) {
      seen[ex] = 1;
      try { localStorage.setItem('proto-codes-seen', JSON.stringify(seen)); } catch (e) {}
      if (count() === ORDER.length) setTimeout(stamp, 900);
    }
    hideHint();
  }
  function close() {
    if (!current) return;
    placard.classList.remove('open');
    body.classList.remove('focused');
    $$('.hot').forEach(function (b) { b.classList.remove('active'); });
    focused = null; current = null;
    idle(!reduce);
    sound.duck(false);
    setTimeout(function () { if (!current) placard.hidden = true; }, 800);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function step(d) { var i = ORDER.indexOf(current); open(ORDER[(i + d + ORDER.length) % ORDER.length]); }
  $('#pl-close').addEventListener('click', close);
  $('#pl-prev').addEventListener('click', function () { step(-1); });
  $('#pl-next').addEventListener('click', function () { step(1); });
  vp.addEventListener('click', function (e) { if (focused && !e.target.closest('.hot')) close(); });

  /* ================= theater ================= */
  var th = $('#theater'), frame = $('#th-frame');
  function fitTheater() { frame.style.transform = 'scale(' + Math.min(innerWidth * 0.94 / 1180, innerHeight * 0.94 / 1030, 1).toFixed(3) + ')'; }
  addEventListener('resize', fitTheater);
  function theater(src) {
    fitTheater();
    frame.src = src; th.hidden = false;
    requestAnimationFrame(function () { th.classList.add('open'); });
    sound.pause(true);
    $('#th-close').focus();
  }
  function closeTheater() {
    th.classList.remove('open');
    setTimeout(function () { th.hidden = true; frame.src = 'about:blank'; }, 450);
    sound.pause(false);
  }
  $('#th-close').addEventListener('click', closeTheater);
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!th.hidden) closeTheater();
    else if (!$('#menu').hidden || !$('#map').hidden) toggle(null);
    else close();
  });
  // the screen on the wall shows each film's title in turn
  var wi = 0;
  setInterval(function () {
    var t = $('#ws-title'); t.style.opacity = 0;
    setTimeout(function () { wi = (wi + 1) % FILMS.length; t.textContent = FILMS[wi].t; t.style.opacity = 1; }, 600);
  }, 5000);

  /* ================= menu and map ================= */
  function toggle(which) {
    [['menu', '#btn-menu'], ['map', '#btn-map']].forEach(function (p) {
      var on = p[0] === which && $('#' + p[0]).hidden;
      $('#' + p[0]).hidden = !on; $(p[1]).setAttribute('aria-expanded', on);
    });
  }
  $('#btn-menu').addEventListener('click', function () { toggle('menu'); });
  $('#btn-map').addEventListener('click', function () { toggle('map'); });
  document.addEventListener('click', function (e) { if (!e.target.closest('#menu, #map, #btn-menu, #btn-map')) toggle(null); });

  /* ================= walking through a doorway ================= */
  $$('.door').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (reduce) return;
      e.preventDefault();
      var left = d.dataset.walk === 'left', s = baseScale() * 1.6;
      cam.s = s; cam.tx = left ? 0 : innerWidth - W * s; cam.ty = (innerHeight - H * s) / 2;
      apply(true);
      $('#fade').classList.remove('out');
      sound.steps();
      setTimeout(function () { location.href = d.href; }, 1000);
    });
  });

  /* ================= room sound (on by default, starts on the first click or key) ================= */
  var sound = (function () {
    var ctx = null, master = null, tone = null, on = false, paused = false, timer = null;
    function noise(sec, brown) {
      var b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0), last = 0;
      for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
      return b;
    }
    function start() {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      if (master) return;
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      var src = ctx.createBufferSource(); src.buffer = noise(4, true); src.loop = true;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
      tone = ctx.createGain(); tone.gain.value = 0.55;
      src.connect(lp); lp.connect(tone); tone.connect(master); src.start();
      tick();
    }
    function click(t, gain) {   // one key of a distant typewriter or teletype
      var s = ctx.createBufferSource(); s.buffer = noise(0.03);
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 1600; bp.Q.value = 4;
      var g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t + 0.05);
    }
    function tick() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (on && !paused) { var t = ctx.currentTime, n = 2 + Math.floor(Math.random() * 9); for (var i = 0; i < n; i++) click(t + i * (0.09 + Math.random() * 0.08), 0.05 + Math.random() * 0.04); if (Math.random() < 0.3) bell(t + n * 0.13); }
        tick();
      }, 2500 + Math.random() * 6000);
    }
    function bell(t) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 2400; g.gain.setValueAtTime(0.012, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.7); }
    function level() { if (master) master.gain.setTargetAtTime(on && !paused ? 0.81 : 0, ctx.currentTime, 0.4); }
    var api = {
      set: function (v) { on = v; if (v) start(); level(); try { localStorage.setItem('proto-sound', v ? '1' : '0'); } catch (e) {} },
      duck: function (d) { if (tone) tone.gain.setTargetAtTime(d ? 0.25 : 0.55, ctx.currentTime, 0.5); },
      pause: function (p) { paused = p; level(); },
      chime: function () { if (!on || !ctx) return; var t = ctx.currentTime; [784, 1046].forEach(function (f, i) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.06, t + i * 0.16); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 1.2); o.connect(g); g.connect(master); o.start(t + i * 0.16); o.stop(t + i * 0.16 + 1.3); }); },
      steps: function () { if (!on || !ctx) return; var t = ctx.currentTime; for (var i = 0; i < 3; i++) { var s = ctx.createBufferSource(); s.buffer = noise(0.08, true); var g = ctx.createGain(); g.gain.setValueAtTime(0.6, t + i * 0.32); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.32 + 0.12); s.connect(g); g.connect(master); s.start(t + i * 0.32); } }
    };
    return api;
  })();
  var sb = $('#btn-sound');
  sb.addEventListener('click', function () { var v = sb.getAttribute('aria-pressed') !== 'true'; sb.setAttribute('aria-pressed', v); sound.set(v); });
  // Room sound is on unless the visitor switched it off before. Browsers only let a page start sound
  // after the visitor's first touch, click or key press, so it begins then.
  var soundOff = false;
  try { soundOff = localStorage.getItem('proto-sound') === '0'; } catch (e) {}
  if (!soundOff) {
    sb.setAttribute('aria-pressed', 'true');
    var wake = function (e) {
      if (e.target.closest && e.target.closest('#btn-sound')) return;   // the switch itself handles it
      ['pointerdown', 'keydown'].forEach(function (t) { removeEventListener(t, wake, true); });
      if (sb.getAttribute('aria-pressed') === 'true') sound.set(true);
    };
    ['pointerdown', 'keydown'].forEach(function (t) { addEventListener(t, wake, true); });
  }

  /* ================= arrival ================= */
  var hint = $('#hint'), hintTimer;
  function hideHint() { clearTimeout(hintTimer); hint.classList.remove('show'); }
  function arrive() {
    var intro = $('#intro'), fade = $('#fade');
    idle(false, 1.35);
    if (reduce) { idle(false); fade.classList.add('out'); hint.classList.add('show'); hintTimer = setTimeout(hideHint, 7000); return; }
    intro.classList.add('show');
    setTimeout(function () { fade.classList.add('out'); }, 300);
    setTimeout(function () { intro.classList.remove('show'); }, 2200);
    setTimeout(function () { scene.style.setProperty('--cam', '2.6s cubic-bezier(.3,.05,.2,1)'); idle(true); }, 1400);
    setTimeout(function () { scene.style.removeProperty('--cam'); hint.classList.add('show'); hintTimer = setTimeout(hideHint, 7000); }, 4200);
  }

  fetch(BASE + 'rooms/96-codes.html').then(function (r) { return r.text(); }).then(function (html) {
    room = new DOMParser().parseFromString(html, 'text/html');
    count();
    var img = $('.scene-img');
    if (img.complete) arrive(); else img.addEventListener('load', arrive);
  }).catch(function () {
    document.body.insertAdjacentHTML('beforeend', '<p class="hint show">The room\u2019s exhibits could not be loaded. <a href="' + BASE + 'index.html#codes">Read this room as a page</a>.</p>');
    arrive();
  });
})();
