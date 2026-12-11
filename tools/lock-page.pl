use strict; use warnings; use MIME::Base64;
# lock-page.pl IN.html OUT.html [TITLE] [INTRO] : encrypts IN with the password in env PAGE_PASSWORD (AES-256-CBC,
# PBKDF2-SHA256, openssl format) and writes a password page that decrypts it in the browser.
my ($in, $out, $title, $intro) = @ARGV;
$title //= "Board of Directors"; $intro //= "For members of the Board of Directors. Enter the Board password to open it.";
length($ENV{PAGE_PASSWORD} // '') or die "set PAGE_PASSWORD\n";
my $iter = 600000; my $sealed = "$out.enc";
system('openssl', 'enc', '-aes-256-cbc', '-pbkdf2', '-iter', $iter, '-md', 'sha256', '-salt',
  '-pass', 'env:PAGE_PASSWORD', '-in', $in, '-out', $sealed) == 0 or die "openssl failed\n";
open my $e, '<:raw', $sealed or die; my $blob = do { local $/; <$e> }; close $e; unlink $sealed;
substr($blob, 0, 8) eq 'Salted__' or die "unexpected openssl output\n";
my $payload = encode_base64($blob, '');
open my $w, '>:utf8', $out or die;
print $w <<"HTML";
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' https://sc-museum.github.io data: blob: https://img.youtube.com https://*.google-analytics.com https://*.googletagmanager.com; media-src 'self' blob:; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self' https://formsubmit.co https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; object-src 'none'; base-uri 'self'; form-action 'self' https://formsubmit.co; upgrade-insecure-requests">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>$title</title>
<style>
:root{--navy:#183324; --navy-dark:#0d1f16; --link:#9a7a14; --ink:#1f1e1c; --muted:#5e5b55; --wash:#f4f3ef; --line:#dcd8cf; --panel:#fff}
\@media (prefers-color-scheme: dark){:root{--navy:#c9a227; --navy-dark:#e0bc4a; --link:#e0bc4a; --ink:#ecebe7; --muted:#a5a29b; --wash:#191917; --line:#3a3936; --panel:#242422}}
*{box-sizing:border-box}
body{margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:16px; background:var(--wash); color:var(--ink); font:17px/1.5 system-ui, 'Segoe UI', Arial, sans-serif}
form{width:100%; max-width:420px; background:var(--panel); border:1px solid var(--line); border-top:6px solid var(--navy); border-radius:6px; padding:28px}
h1{font-family:Georgia, 'Times New Roman', serif; font-weight:400; color:var(--navy-dark); font-size:26px; line-height:1.2; margin:0 0 6px}
p{margin:0 0 16px; color:var(--muted); font-size:15px}
label{display:block; font-weight:600; margin:0 0 6px}
input{width:100%; font:inherit; padding:10px 12px; border:1px solid var(--line); border-radius:4px; background:var(--panel); color:var(--ink)}
input:focus-visible, button:focus-visible{outline:3px solid var(--link); outline-offset:2px}
button{margin-top:14px; background:var(--navy); color:#fff; border:0; border-radius:4px; padding:10px 18px; font:inherit; font-weight:600; cursor:pointer}
\@media (prefers-color-scheme: dark){button{color:#0d1f16}}
button[disabled]{opacity:.6; cursor:wait}
.msg{margin:12px 0 0; color:#b42828; font-weight:600}
</style>
</head>
<body>
<form id="unlock">
  <h1>$title</h1>
  <p>$intro</p>
  <label for="pw">Password</label>
  <input id="pw" type="password" autocomplete="current-password" required autofocus>
  <button id="go" type="submit">Open</button>
  <div class="msg" id="msg" role="alert" hidden></div>
</form>
<script id="payload" type="application/octet-stream">$payload</script>
<script>
(function(){
  var form = document.getElementById('unlock'), msg = document.getElementById('msg'), go = document.getElementById('go');
  function say(t){ msg.textContent = t; msg.hidden = !t; }
  if (!window.crypto || !crypto.subtle) { say('This browser cannot open the page. Try a current version of Chrome, Edge, Safari or Firefox.'); go.disabled = true; return; }
  form.addEventListener('submit', async function(ev){
    ev.preventDefault(); say(''); go.disabled = true; go.textContent = 'Opening…';
    try {
      var raw = atob(document.getElementById('payload').textContent.trim());
      var bytes = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      var salt = bytes.slice(8, 16), data = bytes.slice(16);
      var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(document.getElementById('pw').value.trim()), 'PBKDF2', false, ['deriveBits']);
      var bits = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:salt, iterations:$iter}, base, 384));
      var key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-CBC', false, ['decrypt']);
      var html = new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-CBC', iv:bits.slice(32, 48)}, key, data));
      if (html.slice(0, 15).toLowerCase() !== '<!doctype html>') throw new Error('wrong');
      document.open(); document.write(html); document.close();
    } catch (e) {
      say('That password is not right. Please try again.');
      go.disabled = false; go.textContent = 'Open';
      document.getElementById('pw').select();
    }
  });
})();
</script>
</body>
</html>
HTML
close $w; printf "%s: %d KB\n", $out, (-s $out) / 1024;
