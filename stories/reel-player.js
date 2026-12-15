/*
 * Picture films ("reels") for the museum's annexes.
 * The page defines window.REEL = {key, room, title, sub, shots:[{src,w,h,cap,alt,credit,url}]}
 * (built by tools/gen-reels.pl from every picture in the annex, in page order).
 *
 * Order: title card, every picture (slow pan and zoom, caption read aloud and shown), closing card,
 * then a credits roll of every source. Narration uses the museum's recorded voice library when a
 * line has been recorded, otherwise the device's voice. Music is a soft pad made in the browser.
 *
 * For the auditorium screen: ?loop=1 plays it again and again, ?autoplay=1 starts on load
 * (a kiosk browser that allows autoplay with sound), F or ⛶ goes full screen, the cursor hides.
 */
(function () {
  "use strict";
  var R = window.REEL, $ = function (id) { return document.getElementById(id); };
  var reel = $("reel"), screen = $("screen"), lower = $("lower"), capEl = $("cap"), creditEl = $("credit");
  var roll = $("roll"), rollIn = $("rollIn"), big = $("bigPlay");
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var qs = new URLSearchParams(location.search);
  var LIBRARY = "Signal & Cyber Corps Museum Society image library";

  /* ---------- the running order ---------- */
  var steps = [{ type: "title" }];
  R.shots.forEach(function (s, i) { steps.push({ type: "shot", i: i }); });
  steps.push({ type: "close" }, { type: "roll" });

  function spoken(t) {             // caption text as the narrator should read it
    return String(t).replace(/\s*·\s*/g, ": ").replace(/\s+/g, " ").trim();
  }
  function lineFor(st) {
    if (st.type === "title") return R.intro || (R.title + " in pictures. " + R.sub + ".");
    if (st.type === "shot") return R.shots[st.i].say || spoken(R.shots[st.i].cap);
    if (st.type === "close") return R.outro || "Every picture in this film hangs in " + R.title + " of the Signal and Cyber Corps Museum Society's virtual museum. The sources follow.";
    return "";
  }
  window.REEL_LINES = steps.map(lineFor).filter(Boolean);   // for tools/voice-library.pl

  /* ---------- building the screen ---------- */
  var shotEls = {};
  function card(cls, html) { var d = document.createElement("div"); d.className = "card " + cls; d.innerHTML = html; screen.appendChild(d); return d; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  var titleCard = card("t", '<div class="k">Movie of the Week · Signal &amp; Cyber Corps Museum Society</div><h1>' + esc(R.title) +
    '</h1><p>' + esc(R.sub) + '</p><div class="rule"></div><div class="n">' + R.shots.length + ' PICTURES FROM THE VIRTUAL MUSEUM</div>');
  var closeCard = card("c", '<div class="k">Signal &amp; Cyber Corps Museum Society</div><h1>Visit ' + esc(R.title) +
    '</h1><p>sc-museum.github.io/#' + esc(R.room) + '</p><div class="rule"></div><div class="n">SOURCES FOLLOW</div>');

  function shotEl(i) {
    if (shotEls[i]) return shotEls[i];
    var s = R.shots[i], d = document.createElement("div");
    d.className = "shot";
    d.innerHTML = '<div class="bg"></div><div class="ph"><img alt=""></div>';
    d.querySelector(".bg").style.backgroundImage = 'url("' + s.src + '")';
    var im = d.querySelector("img"); im.src = s.src; im.alt = s.alt || s.cap;
    screen.appendChild(d);
    return (shotEls[i] = d);
  }

  /* slow pan and zoom: the direction alternates, maps and tall portraits move less */
  var anim = null;
  function kenBurns(i, ms) {
    var s = R.shots[i], im = shotEl(i).querySelector("img");
    var calm = /map|render/i.test(s.src) || s.h > s.w * 1.15;
    var z0 = 1.02, z1 = calm ? 1.08 : 1.16, dx = calm ? 1.2 : 3, dy = calm ? .8 : 2;
    var sgn = i % 4, inward = i % 2 === 0;
    var x = (sgn === 1 || sgn === 2 ? -dx : dx), y = (sgn >= 2 ? -dy : dy);
    var a = "scale(" + (inward ? z0 : z1) + ") translate(" + (inward ? 0 : x) + "%," + (inward ? 0 : y) + "%)";
    var b = "scale(" + (inward ? z1 : z0) + ") translate(" + (inward ? x : 0) + "%," + (inward ? y : 0) + "%)";
    if (anim) { try { anim.cancel(); } catch (e) {} anim = null; }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !im.animate) return;
    anim = im.animate([{ transform: a }, { transform: b }], { duration: ms + 2600, easing: "ease-in-out", fill: "forwards" });
  }

  /* ---------- credits roll ---------- */
  function buildRoll() {
    var h = '<h2>' + esc(R.title) + ' in Pictures</h2><p class="note">A Movie of the Week from the Signal &amp; Cyber Corps Museum Society</p>';
    h += '<h3>Pictures, in order of appearance</h3>';
    R.shots.forEach(function (s, i) {
      h += '<div class="src"><u>' + (i + 1) + '</u><b>' + esc(s.credit || LIBRARY) + '</b>' +
        '<i>' + esc(s.alt || "") + '</i>' + (s.url ? '<i>' + esc(s.url) + '</i>' : '') + '</div>';
    });
    h += '<h3>Words</h3><p class="note">Captions and narration from ' + esc(R.title) + ' of the virtual museum, written by the Society from the sources above and the room’s own source notes.</p>';
    h += '<h3>Music</h3><p class="note">An original score, played live by your browser.</p>';
    h += '<h3>Fort Gordon, Georgia</h3><p class="note">Signal &amp; Cyber Corps Museum Society<br>Help us secure the story · sc-museum.github.io</p>';
    rollIn.innerHTML = h;
  }
  buildRoll();
  var rollAnim = null;
  function runRoll(done) {
    roll.hidden = false;
    var H = rollIn.offsetHeight, V = roll.offsetHeight;
    var px = Math.max(40, V / 9);                       // about nine seconds per screen height
    var ms = (H + V) / px * 1000;
    if (rollAnim) rollAnim.cancel();
    rollAnim = rollIn.animate([{ transform: "translateY(0)" }, { transform: "translateY(" + (-(H + V)) + "px)" }],
      { duration: ms, easing: "linear", fill: "forwards" });
    rollAnim.onfinish = done;
  }

  /* ---------- narration ---------- */
  var hasTTS = "speechSynthesis" in window, voices = { m: null, f: null }, talkTok = 0, voiceOn = true;
  var MRANK = [/Andrew.*Multilingual/i, /Brian.*Multilingual/i, /Andrew/i, /Brian/i, /Christopher/i, /Guy/i, /Eric/i, /Roger/i, /Davis/i, /Google UK English Male/i, /David/i];
  var FRANK = [/Ava.*Multilingual/i, /Emma.*Multilingual/i, /Ava/i, /Emma/i, /Jenny/i, /Aria/i, /Michelle/i, /Sonia/i, /Samantha/i, /Google US English/i, /Zira/i];
  function rank(vs, list) { for (var k = 0; k < list.length; k++) { var v = vs.filter(function (x) { return list[k].test(x.name); })[0]; if (v) return v; } return null; }
  function pickVoices() {
    if (!hasTTS || IOS) return;
    var vs = speechSynthesis.getVoices().filter(function (v) { return /^en(-|_|$)/i.test(v.lang); });
    voices.m = rank(vs, MRANK); voices.f = rank(vs, FRANK);
  }
  if (hasTTS) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }
  var holdUtt = null;
  function stopTalk() {
    talkTok++;
    if (window.MuseumVoice) MuseumVoice.stop();
    if (hasTTS && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
    duck(false);
  }
  function say(text, who, done) {
    stopTalk();
    var tok = talkTok, finished = false;
    function end() { if (finished || tok !== talkTok) return; finished = true; duck(false); done(); }
    if (!voiceOn || !text) { setTimeout(end, 0); return; }
    duck(true);
    if (window.MuseumVoice && MuseumVoice.has(text)) { MuseumVoice.play(text, end); return; }
    if (!hasTTS) { setTimeout(end, 0); return; }
    if (!voices.m && !voices.f) pickVoices();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    var v = IOS ? null : (voices[who] || voices.m || voices.f);
    if (v) u.voice = v;
    u.rate = v && /Natural|Online|Multilingual/i.test(v.name) ? .98 : .95;
    u.onend = end; u.onerror = end;
    holdUtt = u;
    speechSynthesis.speak(u);
    // a safety net in case the browser never reports the end
    setTimeout(end, 4000 + text.split(/\s+/).length * 600);
  }

  /* ---------- music: a slow pad, quieter under the narrator ---------- */
  var ac = null, master = null, musicOn = !IOS, musicTimer = null, ducked = false;
  var KEYS = { "civil-war": 0, weather: 2, wired: -3, wireless: 5, aviation: 7, codes: -5, satellites: 4, "desert-storm": -2 };
  var root = 220 * Math.pow(2, (KEYS[R.key] || 0) / 12);
  var CHORDS = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];   // I vi IV V
  function level() { return !musicOn ? 0 : ducked ? .035 : .075; }
  function duck(on) { ducked = on; if (master) master.gain.setTargetAtTime(level(), ac.currentTime, .4); }
  function startMusic() {
    if (!musicOn) return;
    if (!ac) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); master = ac.createGain(); master.gain.value = 0;
      var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100;
      master.connect(lp); lp.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    master.gain.setTargetAtTime(level(), ac.currentTime, .8);
    if (musicTimer) return;
    var n = 0, bar = 8;
    function chord() {
      var t = ac.currentTime + .05, c = CHORDS[n++ % CHORDS.length];
      c.concat([c[0] - 12]).forEach(function (semi, k) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = k === 3 ? "sine" : "triangle";
        o.frequency.value = root * Math.pow(2, semi / 12) * (k === 3 ? 1 : .5);
        o.detune.value = (k - 1.5) * 4;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(k === 3 ? .5 : .28, t + 2.5);
        g.gain.setValueAtTime(k === 3 ? .5 : .28, t + bar - 1);
        g.gain.linearRampToValueAtTime(0, t + bar + 1.5);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + bar + 1.6);
      });
    }
    chord(); musicTimer = setInterval(chord, bar * 1000);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (master) master.gain.setTargetAtTime(0, ac.currentTime, .5);
  }

  /* ---------- the player ---------- */
  var at = -1, playing = false, stepTok = 0, timer = null, loop = qs.get("loop") === "1", started = false, seen = new Set();
  function report(ev) {
    var msg = { museumFilm: ev, title: document.title.split(" · ")[0], scenes: seen.size };
    try { (window.parent !== window ? window.parent : window).postMessage(msg, location.origin); } catch (e) {}
  }
  function show(i) {
    var st = steps[i];
    titleCard.classList.toggle("on", st.type === "title");
    closeCard.classList.toggle("on", st.type === "close");
    Object.keys(shotEls).forEach(function (k) { shotEls[k].classList.toggle("on", st.type === "shot" && +k === st.i); });
    if (st.type === "shot") {
      shotEl(st.i).classList.add("on");
      var s = R.shots[st.i];
      capEl.textContent = s.cap;
      creditEl.textContent = (s.credit || LIBRARY);
      lower.classList.add("on");
      if (st.i + 1 < R.shots.length) shotEl(st.i + 1);     // load the next picture early
    } else lower.classList.remove("on");
    if (st.type !== "roll") { roll.hidden = true; if (rollAnim) { rollAnim.cancel(); rollAnim = null; } }
    $("count").textContent = st.type === "shot" ? (st.i + 1) + " / " + R.shots.length : st.type === "roll" ? "Sources" : "";
    $("progFill").style.width = (100 * i / (steps.length - 1)) + "%";
  }
  function go(i) {
    at = Math.max(0, Math.min(steps.length - 1, i));
    seen.add(at); stepTok++; var my = stepTok; clearTimeout(timer);
    show(at);
    var st = steps[at];
    if (!playing) { stopTalk(); if (anim) anim.pause(); return; }
    if (st.type === "roll") {
      stopTalk();
      runRoll(function () { if (my === stepTok) finish(); });
      return;
    }
    var text = lineFor(st), words = text.split(/\s+/).length;
    // with narration a picture stays as long as the narrator talks about it (the next line starts
    // as the picture changes); without narration, long enough to read the caption
    var capWords = st.type === "shot" ? R.shots[st.i].cap.split(/\s+/).length : words;
    var minMs = voiceOn ? 5000 : Math.max(7000, (capWords / 2.6 + 2.5) * 1000);
    if (st.type === "shot") kenBurns(st.i, Math.max(minMs, words / 2.6 * 1000 + 1200));
    var waited = false, talked = false;
    function next() { if (my !== stepTok || !playing || !waited || !talked) return; go(at + 1); }
    timer = setTimeout(function () { waited = true; next(); }, minMs);
    say(text, st.type === "shot" ? (st.i % 2 ? "f" : "m") : "m", function () { setTimeout(function () { talked = true; next(); }, 450); });
  }
  function finish() {
    report("complete");
    if (loop) { seen.clear(); go(0); return; }
    setPlaying(false); big.hidden = false; big.querySelector("b").textContent = "Watch again"; at = -1;
  }
  function setPlaying(on) {
    playing = on;
    reel.classList.toggle("paused", !on);
    $("bPlay").textContent = on ? "❚❚" : "▶"; $("bPlay").setAttribute("aria-label", on ? "Pause" : "Play");
    if (on) {
      big.hidden = true;
      if (window.iosAudio) iosAudio(true);
      if (!started) { started = true; report("start"); }
      startMusic();
      if (at < 0) go(0);
      else if (steps[at].type === "roll" && rollAnim) rollAnim.play();
      else { if (anim) anim.play(); go(at); }
    } else {
      stepTok++; clearTimeout(timer); stopTalk(); stopMusic();
      if (anim) anim.pause(); if (rollAnim) rollAnim.pause();
      if (window.iosAudio) iosAudio(false);
    }
  }

  /* ---------- controls ---------- */
  function toggle() { setPlaying(!playing); }
  big.addEventListener("click", function () { setPlaying(true); });
  $("bPlay").addEventListener("click", toggle);
  screen.addEventListener("click", toggle);
  $("bPrev").addEventListener("click", function () { go(Math.max(0, at - 1)); });
  $("bNext").addEventListener("click", function () { go(at + 1 < steps.length ? at + 1 : at); });
  $("prog").addEventListener("click", function (e) {
    var r = this.getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * (steps.length - 1)));
  });
  function pressed(btn, on) { btn.setAttribute("aria-pressed", on ? "true" : "false"); }
  $("bVoice").addEventListener("click", function () { voiceOn = !voiceOn; pressed(this, voiceOn); if (!voiceOn) stopTalk(); if (playing) go(at); });
  $("bMusic").addEventListener("click", function () { musicOn = !musicOn; pressed(this, musicOn); if (musicOn && playing) startMusic(); else stopMusic(); });
  $("bCc").addEventListener("click", function () { var on = reel.classList.toggle("nocc"); pressed(this, !on); });
  $("bLoop").addEventListener("click", function () { loop = !loop; pressed(this, loop); });
  pressed($("bLoop"), loop); pressed($("bMusic"), musicOn);
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (reel.requestFullscreen) reel.requestFullscreen().catch(function () { reel.classList.toggle("fs"); });
    else reel.classList.toggle("fs");
  }
  $("bFull").addEventListener("click", fullscreen);
  document.addEventListener("keydown", function (e) {
    if (e.target.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    if (e.key === " " || e.key === "k") { e.preventDefault(); if (at < 0) setPlaying(true); else toggle(); }
    else if (e.key === "ArrowRight") go(at + 1 < steps.length ? at + 1 : at);
    else if (e.key === "ArrowLeft") go(Math.max(0, at - 1));
    else if (e.key === "f" || e.key === "F") fullscreen();
    else if (e.key === "c" || e.key === "C") $("bCc").click();
  });
  // hide the cursor on the big screen while the film plays
  var idle = null;
  reel.addEventListener("mousemove", function () {
    reel.classList.remove("hidecur"); clearTimeout(idle);
    idle = setTimeout(function () { if (playing) reel.classList.add("hidecur"); }, 2500);
  });
  // a framed film stops when its room is left
  document.addEventListener("visibilitychange", function () { if (document.hidden && playing && !loop) setPlaying(false); });

  reel.classList.add("paused");
  show(0); titleCard.classList.add("on");
  var cm = location.hash.match(/^#credits(?:=([\d.]+))?$/);
  if (cm) { at = steps.length - 1; show(at); big.hidden = true; runRoll(function () {}); rollAnim.pause(); rollAnim.currentTime = rollAnim.effect.getTiming().duration * (+cm[1] || 0); }
  else if (/^#shot=\d+$/.test(location.hash)) { go(+location.hash.slice(6)); big.hidden = true; }
  if (qs.get("autoplay") === "1") setPlaying(true);
})();
