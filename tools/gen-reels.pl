#!/usr/bin/perl
# Build a picture film ("reel") for each annex from every captioned picture in
# its room, in the order they appear, ending with a credits roll of every source.
#   perl tools/gen-reels.pl            -> stories/reel-<key>.html
#   perl tools/gen-reels.pl --json     -> prints the extracted data (for review)
use strict; use warnings; use utf8;
binmode STDOUT, ':encoding(UTF-8)';

my @ANNEX = (
  # key, room file, room id (hash), title, subtitle
  ['civil-war',    '90-civil-war.html',   'civil-war',    'The Civil War Annex',        'Flags, torches and the first Signal Corps'],
  ['weather',      '92-weather.html',     'weather',      'The Weather Annex',          'When the Signal Corps forecast the nation\'s weather'],
  ['wired',        '95-wired.html',       'wired',        'The Wired Annex',            'Telegraph and telephone in the field'],
  ['wireless',     '94-wireless.html',    'wireless',     'The Wireless Radio Annex',   'From spark gaps to tactical radio'],
  ['aviation',     '07-aviation.html',    'aviation',     'The Aviation Annex',         'Signal Corps wings, 1907 to 1918'],
  ['codes',        '96-codes.html',       'codes',        'The Codes Annex',            'Code makers and code breakers'],
  ['satellites',   '91-satellites.html',  'satellites',   'The Satellite Annex',        'The Signal Corps in space'],
  ['desert-storm', '97-desert-storm.html','desert-storm', 'The Desert Storm Annex',     'The network in the sand, 1990 to 1991'],
);

my $json = grep { $_ eq '--json' } @ARGV;
my %only = map { $_ => 1 } grep { !/^--/ } @ARGV;

sub rd { my $f = shift; open my $h, '<:encoding(UTF-8)', $f or die "$f: $!"; local $/; <$h> }
sub strip { my $s = shift // ''; $s =~ s/<[^>]+>//g; $s =~ s/&nbsp;/ /g; $s =~ s/&amp;/&/g; $s =~ s/&quot;/"/g; $s =~ s/&#39;|&rsquo;/'/g; $s =~ s/\s+/ /g; $s =~ s/^\s+|\s+$//g; $s }
sub esc { my $s = shift // ''; $s =~ s/&/&amp;/g; $s =~ s/</&lt;/g; $s =~ s/>/&gt;/g; $s =~ s/"/&quot;/g; $s }
sub js  { my $s = shift // ''; $s =~ s/\\/\\\\/g; $s =~ s/"/\\"/g; $s =~ s/\n/ /g; $s =~ s/<\//<\\\//g; '"'.$s.'"' }

# Width and height from a JPEG's SOF marker (no modules needed).
sub imgsize {
  my $f = shift; open my $h, '<:raw', $f or return (1200, 900);
  local $/; my $d = <$h>; close $h;
  my $i = 2;
  while ($i < length($d) - 9) {
    my ($ff, $mk, $len) = unpack('CCn', substr($d, $i, 4));
    last unless $ff == 0xFF;
    if ($mk >= 0xC0 && $mk <= 0xCF && $mk != 0xC4 && $mk != 0xC8 && $mk != 0xCC) {
      my ($hh, $ww) = unpack('nn', substr($d, $i + 5, 4)); return ($ww, $hh);
    }
    $i += 2 + $len;
  }
  return (1200, 900);
}

# Pictures left out of the films on purpose, with the reason.
my %SKIP = (
  'assets/consolidated.jpg' => 'same photograph as assets/macdill.jpg (labelled MacDill), though the room captions it as a Consolidated Aircraft aviator',
);

my @out;
for my $a (@ANNEX) {
  my ($key, $file, $room, $title, $sub) = @$a;
  next if %only && !$only{$key};
  my $html = rd("rooms/$file");
  my (@shots, %seen);

  # Concept drawing of the planned room opens the film.
  if ($html =~ /<figure class="render-fig">.*?<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"/s) {
    my ($rs, $ra) = ($1, strip($2));
    $ra =~ s/^Concept drawing of this room in the planned museum:\s*//;
    push @shots, { src => $rs, alt => "Concept drawing of $title in the planned museum", cap => "$title, as it could look in the new museum: ".$ra.'.', credit => 'Concept drawing made for the virtual museum in the style of the architect\'s renderings; not part of the architect\'s design', url => '', w => 1600, h => 900, render => 1 };
    $seen{$rs} = 1;
  }

  # Every picture, in page order: <figure> with figcaption, <div class="figure"> with
  # .cap, and portrait profiles (<div class="profile">).
  while ($html =~ m{
      (?<fig><figure\b(?<fa>[^>]*)>(?<fb>.*?)</figure>)
    | (?<div><div\ class="figure[^"]*"(?<da>[^>]*)>(?<db>.*?<div\ class="cap">.*?</div>)\s*</div>)
    | (?<pro><div\ class="profile">\s*(?<pb><img\b[^>]*>.*?</p>)\s*</div>\s*</div>)
  }gsx) {
    my %m = %+;
    my ($body, $cap, $credit, $url, $note) = ('', '', '', '', '');
    if (defined $m{fig}) {
      next if $m{fa} =~ /render-fig|class="bf/;
      $body = $m{fb};
      my ($fc) = $body =~ /<figcaption[^>]*>(.*?)<\/figcaption>/s; $fc //= '';
      my ($cr) = $fc =~ /<span class="[a-z]+-credit">(.*?)<\/span>/s;
      (my $capHtml = $fc) =~ s/<span class="[a-z]+-credit">.*?<\/span>//s;
      $cap = strip($capHtml);
      ($url) = $cr =~ /<a [^>]*href="([^"]+)"/ if defined $cr;
      $credit = strip($cr // ''); $credit =~ s/\s*·\s*source\s*$//;
    } elsif (defined $m{div}) {
      $body = $m{db};
      my ($c) = $body =~ /<div class="cap">(.*?)<\/div>/s;
      $c =~ s/<span class="zoom">.*?<\/span>//s;
      $cap = strip($c); $cap =~ s/^(Map \d+ · [^.]*?\d{4}) /$1. /;
      my ($lc) = $m{da} =~ /data-lightbox-cap="([^"]*)"/;
      if (defined $lc && $lc =~ /^(.*?)\.\s+(U\.S\..*|National.*|Library.*)$/) { $credit = $2; $credit =~ s/\.$//; }
    } else {
      $body = $m{pb};
      my ($n) = $body =~ /<div class="name">(.*?)<\/div>/s;
      my ($r) = $body =~ /<div class="role">(.*?)<\/div>/s;
      $cap = strip($n).(defined $r ? ', '.lcfirst(strip($r)) : '').'.';
    }
    my ($img) = $body =~ /(<img\b[^>]*>)/ or next;
    my ($src) = $img =~ /\bsrc="([^"]+)"/ or next;
    next if $seen{$src}++;
    if ($SKIP{$src}) { warn "$key: skipping $src: $SKIP{$src}\n"; next; }
    my ($w) = $img =~ /\bwidth="(\d+)"/; my ($h) = $img =~ /\bheight="(\d+)"/;
    ($w, $h) = imgsize($src) unless $w && $h;
    my ($alt) = $img =~ /\balt="([^"]*)"/;
    $cap ||= strip($alt);
    $cap .= '.' if $cap !~ /[.!?”"]$/;
    push @shots, { src => $src, cap => $cap, alt => strip($alt), credit => $credit, url => $url // '', w => $w, h => $h, nocredit => ($credit eq '' ? 1 : 0) };
  }
  my $all = () = $html =~ /<img\b/g;
  warn "$key: ".scalar(@shots)." of $all <img> tags used\n";
  push @out, { key => $key, room => $room, title => $title, sub => $sub, shots => \@shots };
}

if ($json) {
  for my $r (@out) {
    print "== $r->{key}: ", scalar @{$r->{shots}}, " pictures\n";
    for (@{$r->{shots}}) { print "  $_->{src}\n    CAP: $_->{cap}\n    CR:  $_->{credit}\n    URL: $_->{url}\n" }
  }
  exit;
}

my $tpl = rd('tools/reel-template.html');
for my $r (@out) {
  my @sh = @{$r->{shots}};
  # the written narration (tools/reel-scripts/<key>.json): one line per picture, plus intro and outro
  my %scr = (intro => '', outro => '');
  my $sf = "tools/reel-scripts/$r->{key}.json";
  if (-f $sf) {
    require JSON::PP;
    my $j = JSON::PP->new->utf8->decode(do { open my $h, '<:raw', $sf or die; local $/; <$h> });
    my %by = map { $_->{src} => $_->{say} } @{$j->{shots}};
    for (@sh) { $_->{say} = $by{$_->{src}} // die "$sf: no line for $_->{src}\n"; }
    die "$sf: ".scalar(@{$j->{shots}})." lines for ".scalar(@sh)." pictures\n" if @{$j->{shots}} != @sh;
    %scr = (intro => $j->{intro}, outro => $j->{outro});
  } else { warn "$r->{key}: no narration script, reading captions\n" }
  my $shots = join ",\n", map {
    '{src:'.js('../'.$_->{src}).',w:'.$_->{w}.',h:'.$_->{h}.',cap:'.js($_->{cap}).',alt:'.js($_->{alt} // $_->{cap}).',credit:'.js($_->{credit}).',url:'.js($_->{url}).($_->{say} ? ',say:'.js($_->{say}) : '').'}'
  } @sh;
  my $p = $tpl;
  my %v = (
    KEY => $r->{key}, ROOM => $r->{room}, TITLE => esc($r->{title}), SUB => esc($r->{sub}),
    N => scalar(@sh), POSTER => '../'.($sh[1] // $sh[0])->{src}, SHOTS => $shots,
    TITLEJS => js($r->{title}), SUBJS => js($r->{sub}), INTROJS => js($scr{intro}), OUTROJS => js($scr{outro}),
  );
  $p =~ s/\{\{(\w+)\}\}/exists $v{$1} ? $v{$1} : die "no $1"/ge;
  open my $o, '>:encoding(UTF-8)', "stories/reel-$r->{key}.html" or die $!;
  print $o $p; close $o;
  print "stories/reel-$r->{key}.html  ", scalar(@sh), " pictures\n";
}
