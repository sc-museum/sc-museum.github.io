/* Entrance: arriving at the museum to come. The markup sits at the top of <body>
 * (src/index.html), and a tiny inline script there removes it unless the visit
 * starts at the Lobby and the entrance has not been shown yet this session
 * (it also adds class ent-xmas 1-25 December, for the wreaths).
 *
 * The visitor stands in the lot in front of the architect's rendering. "Step inside"
 * (or a click anywhere on the picture, Enter/Space on the button) moves the view to
 * the entrance, cuts to a close-up of the glass doors, swings them in, and walks
 * through into the Lobby. Left alone, it starts by itself after a few seconds.
 * "Skip the entrance" or Esc goes straight in. */
(function(){
  var ent = document.getElementById('entrance');
  if (!ent) return;
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var btn = ent.querySelector('.ent-enter');
  var started = false, timer, timers = [];

  // Where the front door is in assets/building-front.jpg (pixels of the 1990 x 1118 picture)
  var PIC_W = 1990, PIC_H = 1118, DOOR_X = 948, DOOR_Y = 700;

  try { sessionStorage.setItem('ent-seen', '1'); } catch (e) {}
  ent.style.animation = 'none'; // the script is running, so the CSS fail-safe is not needed

  /* ---- Christmas wreaths: evergreen sprigs, pine cones, berries and a red velvet bow ---- */
  function wreathSVG(seed){
    var s = seed;
    function rnd(){ s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }
    var greens = ['#163a20', '#1d4a29', '#245a32', '#2c6a3b', '#357a45', '#1a4224'];
    var cx = 100, cy = 150, R = 62, out = [];
    out.push('<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">');
    out.push('<defs><radialGradient id="eb' + seed + '" cx="35%" cy="35%" r="65%"><stop offset="0" stop-color="#ff5a52"/><stop offset=".6" stop-color="#c3141c"/><stop offset="1" stop-color="#6e070b"/></radialGradient>' +
      '<linearGradient id="er' + seed + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8262b"/><stop offset=".55" stop-color="#a5121a"/><stop offset="1" stop-color="#7a0b11"/></linearGradient></defs>');
    // ribbon from the door head
    out.push('<rect x="96" y="0" width="8" height="' + (cy - R + 6) + '" fill="url(#er' + seed + ')"/>');
    // dark base ring
    out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="#10291a" stroke-width="34"/>');
    // needle sprigs, back to front
    for (var i = 0; i < 700; i++) {
      var a = rnd() * Math.PI * 2, rr = R + (rnd() - 0.5) * 38;
      var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      var rot = a * 180 / Math.PI + 90 + (rnd() - 0.5) * 70;
      var len = 6 + rnd() * 7;
      out.push('<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + len.toFixed(1) + '" ry="' + (0.7 + rnd() * 0.9).toFixed(1) +
        '" fill="' + greens[Math.floor(rnd() * greens.length)] + '" transform="rotate(' + rot.toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>');
    }
    // light catching the top of the ring
    out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="rgba(190,230,170,.10)" stroke-width="30" stroke-dasharray="120 300" transform="rotate(200 ' + cx + ' ' + cy + ')"/>');
    // pine cones
    [[-2.4, 0], [-0.6, 0], [0.9, 0], [2.6, 0]].forEach(function(p){
      var a = p[0] + rnd() * 0.3, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      out.push('<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="6" ry="9" fill="#5a3a1e" stroke="#3a2410" stroke-width="1" transform="rotate(' + (a * 57 + 90).toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>');
      out.push('<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="3.5" ry="6.5" fill="none" stroke="#8a6034" stroke-width="1" stroke-dasharray="2 2" transform="rotate(' + (a * 57 + 90).toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>');
    });
    // berry clusters
    for (var c = 0; c < 9; c++) {
      var ca = -Math.PI / 2 + c * (Math.PI * 2 / 9) + 0.35, bx = cx + Math.cos(ca) * (R + (rnd() - .5) * 14), by = cy + Math.sin(ca) * (R + (rnd() - .5) * 14);
      for (var b = 0; b < 3; b++) {
        var x2 = bx + (rnd() - .5) * 9, y2 = by + (rnd() - .5) * 9;
        out.push('<circle cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="3.6" fill="url(#eb' + seed + ')"/>');
        out.push('<circle cx="' + (x2 - 1.2).toFixed(1) + '" cy="' + (y2 - 1.3).toFixed(1) + '" r="1" fill="rgba(255,255,255,.7)"/>');
      }
    }
    // the bow, at the top where the ribbon meets the ring
    var by0 = cy - R + 2;
    out.push('<path d="M100 ' + by0 + ' C 84 ' + (by0 + 22) + ', 78 ' + (by0 + 50) + ', 70 ' + (by0 + 62) + ' L 80 ' + (by0 + 58) + ' L 84 ' + (by0 + 70) + ' C 90 ' + (by0 + 48) + ', 96 ' + (by0 + 24) + ', 100 ' + by0 + 'Z" fill="url(#er' + seed + ')"/>');
    out.push('<path d="M100 ' + by0 + ' C 116 ' + (by0 + 22) + ', 122 ' + (by0 + 50) + ', 130 ' + (by0 + 62) + ' L 120 ' + (by0 + 58) + ' L 116 ' + (by0 + 70) + ' C 110 ' + (by0 + 48) + ', 104 ' + (by0 + 24) + ', 100 ' + by0 + 'Z" fill="url(#er' + seed + ')"/>');
    out.push('<path d="M100 ' + by0 + ' C 86 ' + (by0 - 22) + ', 62 ' + (by0 - 20) + ', 66 ' + (by0 - 4) + ' C 70 ' + (by0 + 10) + ', 90 ' + (by0 + 6) + ', 100 ' + by0 + 'Z" fill="url(#er' + seed + ')" stroke="#6e070b" stroke-width="1"/>');
    out.push('<path d="M100 ' + by0 + ' C 114 ' + (by0 - 22) + ', 138 ' + (by0 - 20) + ', 134 ' + (by0 - 4) + ' C 130 ' + (by0 + 10) + ', 110 ' + (by0 + 6) + ', 100 ' + by0 + 'Z" fill="url(#er' + seed + ')" stroke="#6e070b" stroke-width="1"/>');
    out.push('<path d="M76 ' + (by0 - 8) + ' Q 86 ' + (by0 - 14) + ' 96 ' + (by0 - 3) + '" stroke="rgba(255,170,160,.55)" stroke-width="2" fill="none"/>');
    out.push('<path d="M124 ' + (by0 - 8) + ' Q 114 ' + (by0 - 14) + ' 104 ' + (by0 - 3) + '" stroke="rgba(255,170,160,.45)" stroke-width="2" fill="none"/>');
    out.push('<ellipse cx="100" cy="' + by0 + '" rx="8" ry="7" fill="url(#er' + seed + ')" stroke="#6e070b" stroke-width="1"/>');
    out.push('</svg>');
    return out.join('');
  }
  if (/\bent-xmas\b/.test(ent.className)) {
    var wr = ent.querySelectorAll('.ec-wreath');
    for (var w = 0; w < wr.length; w++) wr[w].innerHTML = wreathSVG(7 + w * 31);
  }

  /* ---- Sound: a latch, then the low rush of heavy doors. Made with Web Audio, and only
     when the visitor starts the entrance themselves (browsers need that gesture). ---- */
  function doorSound(delay){
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = new AC(), t = ac.currentTime + delay, out = ac.createGain();
      out.gain.value = 0.35; out.connect(ac.destination);
      var len = Math.floor(ac.sampleRate * 0.05), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
      var click = ac.createBufferSource(); click.buffer = buf;
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 2;
      click.connect(bp); bp.connect(out); click.start(t);
      var nlen = ac.sampleRate * 2, nb = ac.createBuffer(1, nlen, ac.sampleRate), nd = nb.getChannelData(0);
      for (var j = 0; j < nlen; j++) nd[j] = Math.random() * 2 - 1;
      var whoosh = ac.createBufferSource(); whoosh.buffer = nb;
      var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t + .1); lp.frequency.exponentialRampToValueAtTime(160, t + 1.9);
      var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime(0.0001, t + .1); g.gain.exponentialRampToValueAtTime(0.5, t + .6); g.gain.exponentialRampToValueAtTime(0.0001, t + 2);
      whoosh.connect(lp); lp.connect(g); g.connect(out); whoosh.start(t + .1); whoosh.stop(t + 2.1);
      setTimeout(function(){ try { ac.close(); } catch (e) {} }, (delay + 2.6) * 1000);
    } catch (e) {}
  }

  // Aim the move across the lot at the front door, wherever cover-cropping puts it on this screen
  function aimOutside(){
    var out = ent.querySelector('.ent-out'), img = out && out.querySelector('img');
    if (!img) return;
    var vw = out.clientWidth, vh = out.clientHeight, sc = Math.max(vw / PIC_W, vh / PIC_H);
    var pos = (getComputedStyle(img).objectPosition || '50% 50%').split(' ');
    var fx = parseFloat(pos[0]) / 100, fy = parseFloat(pos[1] || '50') / 100;
    if (isNaN(fx)) fx = .5; if (isNaN(fy)) fy = .5;
    var x = (vw - PIC_W * sc) * fx + DOOR_X * sc, y = (vh - PIC_H * sc) * fy + DOOR_Y * sc;
    out.style.transformOrigin = x + 'px ' + y + 'px';
  }
  // Aim the walk-through and the light at the middle of the doorway in the close-up
  function aimDoorway(){
    var dw = ent.querySelector('.ec-doorway'), cl = ent.querySelector('.ent-close'), gl = ent.querySelector('.ent-glow');
    if (!dw || !cl) return;
    var r = dw.getBoundingClientRect(), c = cl.getBoundingClientRect();
    var k = c.width / cl.offsetWidth || 1; // the close-up may still be scaled
    var x = (r.left + r.width / 2 - c.left) / k, y = (r.top + r.height / 2 - c.top) / k;
    cl.style.transformOrigin = x + 'px ' + y + 'px';
    if (gl) { gl.style.left = x + 'px'; gl.style.top = y + 'px'; }
  }

  function later(fn, ms){ timers.push(setTimeout(fn, ms)); }

  function finish(){
    if (!ent.parentNode) return;
    timers.forEach(clearTimeout);
    ent.parentNode.removeChild(ent);
    root.className = root.className.replace(/\s*\bent-on\b/g, '');
    var target = document.getElementById('main') || document.querySelector('#room-lobby h1');
    if (target) { if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1'); try { target.focus({ preventScroll: true }); } catch (e) {} }
  }

  function start(byVisitor){
    if (started) return;
    started = true; clearTimeout(timer);
    if (reduce) { ent.classList.add('gone'); later(finish, 700); return; }
    if (byVisitor) doorSound(2.05);
    aimOutside();
    ent.classList.add('go');                                   // across the lot
    later(function(){ ent.classList.add('near'); }, 950);      // the doors, close up
    later(function(){ aimDoorway(); ent.classList.add('open'); }, 2050);  // they swing in
    later(function(){ ent.classList.add('walk'); }, 3150);     // through the doorway
    later(function(){ ent.classList.add('gone'); }, 4350);
    later(finish, 5100);
  }

  function skip(){ started = true; clearTimeout(timer); finish(); }

  btn.addEventListener('click', function(e){ e.stopPropagation(); start(true); });
  ent.querySelector('.ent-out').addEventListener('click', function(){ start(true); });
  ent.querySelector('.ent-skip').addEventListener('click', function(e){ e.stopPropagation(); skip(); });
  ent.addEventListener('keydown', function(e){
    if (e.key === 'Escape') { e.preventDefault(); skip(); }
  });
  try { btn.focus({ preventScroll: true }); } catch (e) {}
  timer = setTimeout(function(){ start(false); }, 7000);
})();
