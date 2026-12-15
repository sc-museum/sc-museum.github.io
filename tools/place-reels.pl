#!/usr/bin/perl
# Put each annex's picture film (stories/reel-<key>.html) into its room: right after the room's
# animated film if it has one, otherwise right after the concept drawing. Safe to run again.
#   perl tools/place-reels.pl
use strict; use warnings; use utf8;

my @A = (   # key, room file, title, pictures, minutes
  ['civil-war',    '90-civil-war.html',    'The Civil War Annex',     10, 6],
  ['weather',      '92-weather.html',      'The Weather Annex',        9, 6],
  ['wired',        '95-wired.html',        'The Wired Annex',         16, 9],
  ['wireless',     '94-wireless.html',     'The Wireless Radio Annex',13, 8],
  ['aviation',     '07-aviation.html',     'The Aviation Annex',      31, 18],
  ['codes',        '96-codes.html',        'The Codes Annex',          9, 6],
  ['satellites',   '91-satellites.html',   'The Satellite Annex',      8, 5],
  ['desert-storm', '97-desert-storm.html', 'The Desert Storm Annex',  12, 7],
);

for my $a (@A) {
  my ($key, $file, $title, $n, $min) = @$a;
  my $path = "rooms/$file";
  open my $h, '<:raw', $path or die "$path: $!"; local $/; my $x = <$h>; close $h;
  my $id = "$key-reel";
  if ($x =~ /id="\Q$id\E"/) { print "$file: already has $id\n"; next; }
  (my $name = $title) =~ s/^The //;
  my $block = join "\n",
    qq{    <div class="section ax-film" id="$id">},
    qq{      <span class="ax-kicker">Watch</span>},
    qq{      <h2 class="sat-h">$title in Pictures</h2>},
    qq{      <p class="lede" style="margin-top:8px;">Turn your sound on and press Play: every picture in this room, $n in all, with a narrator describing each one and the sources rolled at the end. About $min minutes. It is also shown in the Auditorium as a Movie of the Week.</p>},
    qq{      <div style="margin:14px 0 8px;border:1px solid rgba(224,188,74,.45);border-radius:6px;overflow:hidden;background:#000;"><iframe src="stories/reel-$key.html?v=3" data-fit scrolling="no" title="$title in Pictures: a narrated film of every picture in the room" loading="lazy" allow="fullscreen; autoplay" allowfullscreen style="display:block;width:100%;aspect-ratio:16/9;border:0;"></iframe></div>},
    qq{    </div>}, '';
  my @l = split /\n/, $x, -1;
  my $at;
  for my $i (0 .. $#l) {   # after the animated film section, if there is one
    next unless $l[$i] =~ /^(\s*)<div class="section ax-film" id="[^"]+">/;
    my $ind = $1;
    for my $j ($i + 1 .. $#l) { if ($l[$j] =~ /^\Q$ind\E<\/div>\s*$/) { $at = $j + 1; last } }
    last;
  }
  if (!defined $at) {      # else after the concept drawing
    for my $i (0 .. $#l) {
      next unless $l[$i] =~ /<figure class="render-fig">/;
      for my $j ($i .. $#l) { if ($l[$j] =~ /<\/figure>/) { $at = $j + 1; last } }
      last;
    }
  }
  die "$file: no place for the film\n" unless defined $at;
  splice @l, $at, 0, split /\n/, $block, -1;
  open $h, '>:raw', $path or die; print $h join("\n", @l); close $h;
  print "$file: film placed at line ", $at + 1, "\n";
}
