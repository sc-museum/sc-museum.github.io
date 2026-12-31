/*
 * "Write to the museum" form in the Get Involved room (rooms/13-give.html).
 *
 * js/send.js delivers the message to the Society's inbox. If that fails, the visitor is
 * offered the same message as a ready-made email.
 */
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('contact-status');
  var send = document.getElementById('contact-send');

  function val(id) { return document.getElementById(id).value.trim(); }
  function say(text, kind) {
    status.textContent = text;
    status.className = 'contact-status' + (kind ? ' ' + kind : '');
  }
  function topics() {
    return [].slice.call(form.querySelectorAll('input[name="topic"]:checked')).map(function (c) { return c.value; });
  }

  // The same message as a ready-made email, for when the page cannot send it.
  function offerEmail(m) {
    var f = m.fields;
    window.MuseumSend.offer(status, 'contact-status bad', 'message', m.subject, [
      f.message, ' ', f.name, f.email, f.unit ? 'Unit or room: ' + f.unit : '', f.topics ? 'About: ' + f.topics : '']);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (document.getElementById('contact-website').value) return;   // filled only by bots
    var name = val('contact-name'), email = val('contact-email'), message = val('contact-message');
    if (!name) { say('Please add your name.', 'bad'); document.getElementById('contact-name').focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say('Please add an email address we can reply to.', 'bad'); document.getElementById('contact-email').focus(); return; }
    if (!message) { say('Please write your message.', 'bad'); document.getElementById('contact-message').focus(); return; }

    var about = topics();
    var m = {
      subject: 'Virtual museum: ' + (about.length ? about.join('; ') : 'message') + ' (from ' + name + ')',
      replyto: email,
      fields: { name: name, email: email, topics: about.join('; '), unit: val('contact-unit'), message: message }
    };
    send.disabled = true;
    say('Sending…');
    window.MuseumSend.send(m).then(function () {
      form.reset();
      say('Thank you. Your message is on its way to the Society, and a volunteer will reply by email.', 'ok');
      if (typeof window.gtag === 'function') window.gtag('event', 'contact_submit', { contact_topics: m.fields.topics });
    }).catch(function () {
      offerEmail(m);
    }).then(function () { send.disabled = false; });
  });
})();

// "Write to Us" in the top bar: museum.js opens the room that holds #write-to-us
// and scrolls to it whenever the address changes to that anchor.
(function () {
  [].forEach.call(document.querySelectorAll('[data-contact-jump]'), function (b) {
    b.addEventListener('click', function () {
      // data-contact-topic="<checkbox id>" ticks that topic, e.g. a Hall of Honor nomination.
      var t = document.getElementById(b.getAttribute('data-contact-topic') || '');
      if (t) t.checked = true;
      if (location.hash === '#write-to-us') history.replaceState(null, '', location.pathname + location.search);
      location.hash = 'write-to-us';
    });
  });
})();
