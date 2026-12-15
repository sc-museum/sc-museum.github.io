/* Museum Films in the Auditorium: a Film of the Week that changes every Monday, and a list of every film.
   To add a film: add it to FILMS (once the owner has approved it) and put its id in ROTATION. */
(function(){
  'use strict';
  var FILMS = {
    'telegraph': {src:'stories/wired-flying-telegraph.html', title:'The Flying Telegraph', years:'1861–1904', room:'wired', annex:'Wired Communications Annex', anchor:'wd-film-telegraph',
      dek:'Army wire from Albert Myer’s wagon train to Billy Mitchell’s line across Alaska.'},
    'lrt': {src:'stories/little-round-top.html', title:'Eyes on the High Ground', years:'1863', room:'civil-war', annex:'Civil War Signal Annex', anchor:'cw-little-round-top',
      dek:'The Union signal station on Little Round Top at Gettysburg, on an animated map.'},
    'greatwar': {src:'stories/wired-great-war.html', title:'“Please Don’t Rain”', years:'1917–1919', room:'wired', annex:'Wired Communications Annex', anchor:'wd-film-greatwar',
      dek:'Signal Corps wire in the trenches of France, and the soldiers who kept it whole.'},
    'gulfwar': {src:'stories/gulf-war-network.html', title:'The Network in the Sand', years:'1990–1991', room:'desert-storm', annex:'Desert Shield & Desert Storm Annex', anchor:'ds-film',
      dek:'Signal support in Desert Shield and Desert Storm, with Fort Gordon’s own 67th Signal Battalion.'},
    '900k': {src:'stories/wired-900000-miles.html', title:'Nine Hundred Thousand Miles', years:'1932 to fiber', room:'wired', annex:'Wired Communications Annex', anchor:'wd-film-900k',
      dek:'Field wire from the EE-8 telephone to the pursuit across France, and then glass.'},
    'ode': {src:'stories/wired-ode.html', title:'Ode to the Wireman and the Lineman', years:'1899–1944', room:'wired', annex:'Wired Communications Annex', anchor:'wd-film-ode',
      dek:'The museum’s tribute to the linemen, read with what the record says of them.'},
    'aviation': {src:'stories/aviation-film.html', title:'Signal Corps Wings', years:'1892–1918', room:'aviation', annex:'Aviation Annex', anchor:'aviation-film',
      dek:'How the Army learned to fly, from a balloon over Cuba to the winters in Augusta.'},
    'victories': {src:'stories/first-victories.html', title:'The First Victories', years:'April 14, 1918', room:'aviation', annex:'Aviation Annex', anchor:'av-first-victories',
      dek:'Two pilots of the 94th Aero Squadron bring down two German fighters over Toul. A 67-second animated short.'},
    'satellites': {src:'stories/satellites-film.html', title:'Signals from Space', years:'1946–2007', room:'satellites', annex:'Satellite Annex', anchor:'satellites-film',
      dek:'From Project Diana’s echo off the Moon to Wideband Global SATCOM.'},
    'weather': {src:'stories/weather-film.html', title:'Weather by Wire', years:'1814–1970', room:'weather', annex:'Weather Annex', anchor:'weather-film',
      dek:'When the Signal Corps was the nation’s weather service.'},
    'wireless': {src:'stories/wireless-film.html', title:'Off the Wire', years:'1899–2021', room:'wireless', annex:'Wireless Radio Annex', anchor:'wireless-film',
      dek:'Signal Corps radio from Fire Island to the paratrooper.'},
    'codes': {src:'stories/codes-film.html', title:'Code Makers and Code Breakers', years:'1860s–2024', room:'codes', annex:'Coding and Encryption Annex', anchor:'codes-film',
      dek:'Keeping the Army’s messages secret, from the cipher disk to the cyber force.'},
    // Picture films: every picture in an annex, narrated, sources at the end (tools/gen-reels.pl)
    'pic-civil-war': {src:'stories/reel-civil-war.html?v=3', title:'The Civil War Annex in Pictures', years:'10 pictures · 6 min', room:'civil-war', annex:'Civil War Signal Annex', anchor:'civil-war-reel',
      dek:'Every picture in the annex, including Albert Myer’s portrait and the telegraph operators, described by a narrator.'},
    'pic-weather': {src:'stories/reel-weather.html?v=3', title:'The Weather Annex in Pictures', years:'9 pictures · 6 min', room:'weather', annex:'Weather Annex', anchor:'weather-reel',
      dek:'Every picture in the annex, including the 1871 weather map and the radiosonde, described by a narrator.'},
    'pic-wired': {src:'stories/reel-wired.html?v=3', title:'The Wired Annex in Pictures', years:'16 pictures · 9 min', room:'wired', annex:'Wired Communications Annex', anchor:'wired-reel',
      dek:'Every picture in the annex, including a field telephone station near San Juan Hill and a sandbagged switchboard in France, described by a narrator.'},
    'pic-wireless': {src:'stories/reel-wireless.html?v=3', title:'The Wireless Radio Annex in Pictures', years:'13 pictures · 8 min', room:'wireless', annex:'Wireless Radio Annex', anchor:'wireless-reel',
      dek:'Every picture in the annex, including Camp Vail and SINCGARS, described by a narrator.'},
    'pic-aviation': {src:'stories/reel-aviation.html?v=3', title:'The Aviation Annex in Pictures', years:'31 pictures · 18 min', room:'aviation', annex:'Aviation Annex', anchor:'aviation-reel',
      dek:'Every picture in the annex, including Civil War balloons and the first Army aviators, described by a narrator.'},
    'pic-codes': {src:'stories/reel-codes.html?v=3', title:'The Codes Annex in Pictures', years:'9 pictures · 6 min', room:'codes', annex:'Coding and Encryption Annex', anchor:'codes-reel',
      dek:'Every picture in the annex, including the code talkers and SIGSALY, described by a narrator.'},
    'pic-satellites': {src:'stories/reel-satellites.html?v=3', title:'The Satellite Annex in Pictures', years:'8 pictures · 5 min', room:'satellites', annex:'Satellite Annex', anchor:'satellites-reel',
      dek:'Every picture in the annex, including Project Diana and satellite terminals, described by a narrator.'},
    'pic-desert-storm': {src:'stories/reel-desert-storm.html?v=3', title:'The Desert Storm Annex in Pictures', years:'12 pictures · 7 min', room:'desert-storm', annex:'Desert Shield & Desert Storm Annex', anchor:'desert-storm-reel',
      dek:'Every picture in the annex, including satellite dishes in the sand and the ground-war maps, described by a narrator.'}
  };
  // Order of the weekly feature. Week 1 starts Monday 23 November 2026.
  var ROTATION = ['telegraph','lrt','aviation','greatwar','satellites','gulfwar','weather','900k','wireless','ode','codes'];
  var START = new Date(2026, 10, 23);   // local time, a Monday

  var player = document.getElementById('fw-player'), grid = document.getElementById('film-grid');
  if (!player || !grid) return;

  // From Monday 21 December 2026 (owner's choice): a picture film and an animated film take turns,
  // picture film first. 22 weeks, then it repeats.
  var START2 = new Date(2026, 11, 21);
  var ROTATION2 = ['pic-civil-war','satellites','pic-weather','gulfwar','pic-wired','weather','pic-wireless','900k',
    'pic-aviation','wireless','pic-codes','ode','pic-satellites','codes','pic-desert-storm','telegraph',
    'pic-civil-war','lrt','pic-weather','aviation','pic-wired','greatwar'];

  function filmFor(d){
    var day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var list = day < START2 ? ROTATION : ROTATION2, from = day < START2 ? START : START2;
    var w = Math.floor(Math.round((day - from) / 864e5) / 7), n = list.length;
    return list[((w % n) + n) % n];
  }
  var now = new Date();
  var thisWeek = filmFor(now);
  var nextWeek = filmFor(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7));

  function show(id, isWeek){
    var f = FILMS[id]; if (!f) return;
    document.getElementById('fw-kicker').textContent = isWeek ? 'Film of the Week · ' + f.annex : 'Now playing · ' + f.annex;
    document.getElementById('fw-title').textContent = f.title;
    document.getElementById('fw-dek').textContent = f.years + ' · ' + f.dek;
    var go = document.getElementById('fw-go');
    go.setAttribute('data-goto', f.room); go.setAttribute('data-film-anchor', f.anchor);
    go.textContent = 'See it in the ' + f.annex + ' →';
    player.title = f.title;
    if (player.getAttribute('src') !== f.src) player.setAttribute('src', f.src);
    [].forEach.call(grid.querySelectorAll('.film-card'), function(c){ c.classList.toggle('playing', c.getAttribute('data-film') === id); });
  }

  // After the museum opens the annex, scroll to the film itself.
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-film-anchor]'); if (!b) return;
    var a = b.getAttribute('data-film-anchor');
    setTimeout(function(){ var el = document.getElementById(a); if (el) el.scrollIntoView({behavior:'smooth', block:'start'}); }, 350);
  });

  Object.keys(FILMS).forEach(function(id){
    var f = FILMS[id], c = document.createElement('article');
    c.className = 'film-card'; c.setAttribute('data-film', id);
    c.innerHTML = '<div class="fc-yrs"></div><h4></h4><p class="fc-annex"></p><p class="fc-dek"></p>' +
      '<div class="fc-btns"><button type="button" class="fc-watch">▶ Watch here</button><button type="button" class="fc-go">In the annex →</button></div>';
    c.querySelector('.fc-yrs').textContent = f.years + (id === thisWeek ? ' · This week' : '');
    c.querySelector('h4').textContent = f.title;
    c.querySelector('.fc-annex').textContent = f.annex;
    c.querySelector('.fc-dek').textContent = f.dek;
    if (id === thisWeek) c.classList.add('this-week');
    c.querySelector('.fc-watch').addEventListener('click', function(){
      show(id, id === thisWeek);
      document.getElementById('film-week').scrollIntoView({behavior:'smooth', block:'start'});
    });
    var g = c.querySelector('.fc-go'); g.setAttribute('data-goto', f.room); g.setAttribute('data-film-anchor', f.anchor);
    grid.appendChild(c);
  });

  show(thisWeek, true);
  var nf = FILMS[nextWeek];
  if (nf && nextWeek !== thisWeek) document.getElementById('fw-next').textContent = 'Next week: ' + nf.title + ', from the ' + nf.annex + '.';
})();
