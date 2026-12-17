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
      dek:'Every picture in the annex, including satellite dishes in the sand and the ground-war maps, described by a narrator.'},
    // Room films (batch new-films-2026-12, approved 17 Dec 2026)
    'signal-story': {src:'stories/signal-story-film.html?v=1', title:'From Flags to Fiber', years:'1860 to today', room:'signal-story', annex:'Signal Story room', anchor:'signal-story-film',
      dek:'The Signal Corps from Albert Myer’s wig-wag flags to today’s networks, and the two regiments at Fort Gordon.'},
    'fort-gordon': {src:'stories/fort-gordon-film.html?v=1', title:'Five Sites, One Name', years:'1898–2025', room:'fort-gordon', annex:'Fort Gordon room', anchor:'fort-gordon-film',
      dek:'The name Gordon across Georgia, from 1898 to the post that honors Master Sgt. Gary I. Gordon.'},
    'camp-gordon': {src:'stories/camp-gordon-film.html?v=1', title:'A Cantonment Built in a Summer', years:'1917–1921', room:'camp-gordon', annex:'Camp Gordon room', anchor:'camp-gordon-film',
      dek:'The World War I camp at Chamblee, from survey stakes to empty foundations.'},
    'cyber': {src:'stories/cyber-film.html?v=1', title:'A New Branch, an Old Mission', years:'1990s–2020', room:'cyber-story', annex:'Cyber Story room', anchor:'cyber-film',
      dek:'How the Army’s newest branch grew out of its oldest instinct.'},
    'hello-girls': {src:'stories/hello-girls-film.html?v=1', title:'Number, Please', years:'1918–1945', room:'hello-girls', annex:'Hello Girls room', anchor:'hello-girls-film',
      dek:'The Signal Corps’ women telephone operators in France, and the long wait for recognition.'},
    'combat-camera': {src:'stories/combat-camera-film.html?v=1', title:'The Army’s Eye', years:'1880s to today', room:'combat-camera', annex:'Combat Camera room', anchor:'combat-camera-film',
      dek:'Signal Corps photographers and filmmakers, from the Great War to the White House.'},
    'lineage': {src:'stories/command-gallery-film.html?v=1', title:'Lineage', years:'1916–2026', room:'command-gallery', annex:'Command Gallery', anchor:'command-gallery-film',
      dek:'The family tree of the Signal Regiment’s commands, brigades and battalions.'},
    'timeline': {src:'stories/timeline-film.html?v=1', title:'Time Waits for No One', years:'1860–2025', room:'timeline', annex:'Timeline room', anchor:'timeline-film',
      dek:'More than 160 years of the Signal and Cyber story in year cards.'},
    'codes-ai': {src:'stories/codes-ai-film.html?v=1', title:'From Machines to AI', years:'1942–2025', room:'codes', annex:'Coding and Encryption Annex', anchor:'codes-ai-film',
      dek:'From Arlington Hall and SIGSALY to artificial intelligence at Army Cyber Command.'},
    // From the Log: films told from one National Archives record each (batch from-the-log-2026-12)
    'log-defcon3': {src:'stories/log-defcon3.html?v=1', title:'DEFCON 3 at the Duty Desk', years:'October 1962', room:'wired', annex:'Wired Communications Annex', anchor:'log-defcon3',
      dek:'From the Log: a Signal duty log in Seattle during the Cuban Missile Crisis.'},
    'log-burnside': {src:'stories/log-burnside.html?v=1', title:'The Cableship Burnside', years:'1903–1904', room:'wired', annex:'Wired Communications Annex', anchor:'log-burnside',
      dek:'From the Log: laying the Alaska cable, iceberg and gale included.'},
    'log-camp-gaylor': {src:'stories/log-camp-gaylor.html?v=1', title:'Camp Gaylor Holds', years:'Tet, 1968', room:'signal-story', annex:'Signal Story room', anchor:'log-camp-gaylor',
      dek:'From the Log: the 69th Signal Battalion’s duty officer’s log in Saigon.'},
    'log-hue': {src:'stories/log-hue.html?v=1', title:'The Hue Tropo Site', years:'Tet, 1968', room:'signal-story', annex:'Signal Story room', anchor:'log-hue',
      dek:'From the Log: the 513th Signal Detachment holds its radio site at Hue.'},
    'log-luzon-radar': {src:'stories/log-luzon-radar.html?v=1', title:'The Radar Men of Luzon', years:'1941–1945', room:'wireless', annex:'Wireless Radio Annex', anchor:'log-luzon-radar',
      dek:'From the Log: a Signal officer’s secret prison-camp roster of his radar company.'},
    'log-enormous': {src:'stories/log-enormous.html?v=1', title:'ENORMOUS: A Venona Decrypt', years:'December 1944', room:'codes', annex:'Coding and Encryption Annex', anchor:'log-enormous',
      dek:'From the Log: a Soviet telegram as the codebreakers recovered it.'},
    'log-pigeons': {src:'stories/log-pigeons.html?v=1', title:'800 Pigeons and One Message', years:'1917–1918', room:'signal-story', annex:'Signal Story room', anchor:'log-pigeons',
      dek:'From the Log: the AEF pigeon service and Major Whittlesey’s message.'},
    'log-greely': {src:'stories/log-greely.html?v=1', title:'The Lady Franklin Bay Papers', years:'1881–1884', room:'weather', annex:'Weather Annex', anchor:'log-greely',
      dek:'From the Log: the Army’s own file on the Greely expedition.'}
  };
  // Order of the weekly feature. Week 1 starts Monday 23 November 2026.
  var ROTATION = ['telegraph','lrt','aviation','greatwar','satellites','gulfwar','weather','900k','wireless','ode','codes'];
  var START = new Date(2026, 10, 23);   // local time, a Monday

  var player = document.getElementById('fw-player'), grid = document.getElementById('film-grid');
  if (!player || !grid) return;

  // From Monday 21 December 2026 (owner's choice): a picture film and an animated film take turns,
  // picture film first. The 17 films approved 17 Dec 2026 come first among the animated films.
  // 58 weeks, then it repeats.
  var START2 = new Date(2026, 11, 21);
  var PICS = ['pic-civil-war','pic-weather','pic-wired','pic-wireless','pic-aviation','pic-codes','pic-satellites','pic-desert-storm'];
  var ANIM = ['signal-story','log-defcon3','fort-gordon','hello-girls','log-camp-gaylor','cyber','combat-camera','log-pigeons',
    'camp-gordon','codes-ai','log-greely','lineage','log-luzon-radar','timeline','log-burnside','log-hue','log-enormous',
    'satellites','gulfwar','weather','900k','wireless','ode','codes','telegraph','lrt','aviation','greatwar','victories'];
  var ROTATION2 = [];
  ANIM.forEach(function(a, i){ ROTATION2.push(PICS[i % PICS.length], a); });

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
