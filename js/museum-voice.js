/*
 * The museum's recorded voice library.
 *
 * Every line the museum speaks (films, room animations, the Guided Tour) is looked up here by its text.
 * When a studio recording of that exact line exists (audio/voice/<key>.mp3, made by tools/voice-library.pl
 * with ElevenLabs), it plays; otherwise the caller falls back to the device's own voice. Edited text simply
 * falls back until the library is re-run, so a recording can never say something the page no longer says.
 *
 *   MuseumVoice.play(text, done, rate)  true if a recording is playing (done runs when it ends or fails),
 *                                        false if there is none: speak it some other way
 *   MuseumVoice.has(text)                is there a recording of this line?
 *   MuseumVoice.stop()                   stop any recording
 *   MuseumVoice.key(text)                the line's file name (shared with tools/voice-library.pl)
 *
 * The list of recorded lines is audio/voice/index.js (window.MUSEUM_VOICE_FILES), loaded before this file.
 */
(function () {
  var me = document.currentScript;
  var base = me && me.src ? new URL('../audio/voice/', me.src).href : 'audio/voice/';   // inlined in index.html: no src
  var files = function () { return window.MUSEUM_VOICE_FILES || {}; };

  function norm(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  // Two 32-bit FNV-1a hashes over the UTF-8 bytes: a 16-hex-digit key.
  function fnv(bytes, h) {
    for (var i = 0; i < bytes.length; i++) { h ^= bytes[i]; h = Math.imul(h, 16777619) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  var enc = window.TextEncoder ? new TextEncoder() : null;
  function key(text) {
    var t = norm(text); if (!t || !enc) return '';
    var b = enc.encode(t);
    return fnv(b, 2166136261) + fnv(b, 3735928559);
  }

  var el = null, tok = 0, timer = null;
  function audio() {
    if (!el) { el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); }
    return el;
  }
  function stop() { tok++; clearTimeout(timer); if (el) { try { el.pause(); } catch (e) {} } }

  function has(text) { var k = key(text); return !!(k && files()[k]); }

  function play(text, done, rate) {
    var k = key(text);
    if (!k || !files()[k]) return false;
    stop();
    var my = tok, a = audio(), fired = false;
    var finish = function () { if (fired || my !== tok) return; fired = true; clearTimeout(timer); if (done) done(); };
    a.onended = finish;
    a.onerror = finish;
    a.src = base + k + '.mp3';
    try { a.playbackRate = rate && rate > 0.5 && rate < 2 ? rate : 1; } catch (e) {}
    // A safety net in case the file never reports its end: about 0.45 s a word, at least 4 s.
    var words = norm(text).split(' ').length;
    timer = setTimeout(finish, Math.max(4000, words * 450 / (rate || 1)) + 8000);
    var p = a.play();
    if (p && p.catch) p.catch(function (e) { if (e && e.name === 'AbortError') return; finish(); });
    return true;
  }

  window.MuseumVoice = { play: play, has: has, stop: stop, key: key, norm: norm };
})();
