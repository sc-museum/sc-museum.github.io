/*
 * Delivery for every form on the site: Wall of Service, Signal Dispatch, Write to the museum.
 *
 * The site has no server, so a form-to-email service carries each entry to the Society's inbox.
 *   1. Web3Forms, when WEB3FORMS_KEY is filled in. The key is made for the inbox at web3forms.com;
 *      it is meant to be public and can only send mail to that inbox.
 *   2. FormSubmit, as the backup (and the only service until the key is filled in).
 *   3. If neither answers, offer() gives the visitor the same entry as a ready-made email.
 * Each service gets 15 seconds, so nobody is left looking at "Sending…".
 */
(function () {
  'use strict';
  var WEB3FORMS_KEY = '';
  var TO = 'scmsreg@gmail.com';
  var WAIT = 15000;

  function postJSON(url, data) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer;
    var late = new Promise(function (_, no) {
      timer = setTimeout(function () { no(new Error('timeout')); if (ctl) ctl.abort(); }, WAIT);
    });
    var sent = fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || 'not sent');
        return j;
      });
    });
    return Promise.race([sent, late]).then(
      function (j) { clearTimeout(timer); return j; },
      function (e) { clearTimeout(timer); throw e; });
  }

  // m = { subject, replyto, fields: { label: value } }
  function viaWeb3Forms(m) {
    var d = { access_key: WEB3FORMS_KEY, subject: m.subject, from_name: 'Virtual Museum' };
    if (m.replyto) d.replyto = m.replyto;
    Object.keys(m.fields).forEach(function (k) { if (m.fields[k]) d[k] = m.fields[k]; });
    return postJSON('https://api.web3forms.com/submit', d);
  }
  function viaFormSubmit(m) {
    var d = { _subject: m.subject, _template: 'table', _captcha: 'false' };
    if (m.replyto) d._replyto = m.replyto;
    Object.keys(m.fields).forEach(function (k) { d[k] = m.fields[k]; });
    return postJSON('https://formsubmit.co/ajax/' + TO, d);
  }

  function send(m) {
    if (!WEB3FORMS_KEY) return viaFormSubmit(m);
    return viaWeb3Forms(m).catch(function () { return viaFormSubmit(m); });
  }

  // Show the ready-made email in a form's status line. lines = the text of the email.
  function offer(status, cls, what, subject, lines) {
    var body = lines.filter(Boolean).join('\n');
    status.textContent = '';
    status.className = cls + ' send-offer';
    function add(tag, c, text) { var e = document.createElement(tag); if (c) e.className = c; e.textContent = text; status.appendChild(e); return e; }
    add('span', 'send-msg', 'Our form service is not answering, so we cannot confirm that your ' + what + ' was sent. Please email it instead. We have filled it in for you.');
    var a = add('a', 'send-btn', 'Email my ' + what);
    a.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body.replace(/\n/g, '\r\n'));
    var c = add('button', 'send-btn ghost', 'Copy the text'); c.type = 'button';
    var note = add('span', 'send-note', 'Or send it yourself to ' + TO + '.');
    c.addEventListener('click', function () {
      function ok() { note.textContent = 'Copied. Paste it into an email to ' + TO + '.'; }
      function no() { note.textContent = 'Your browser would not copy it. Please write to ' + TO + '.'; }
      try { navigator.clipboard.writeText(body).then(ok, no); } catch (e) { no(); }
    });
  }

  window.MuseumSend = { send: send, offer: offer, to: TO };
})();
