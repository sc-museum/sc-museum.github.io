#!/usr/bin/perl
# Records the museum's voice library with ElevenLabs: every line the museum speaks, one MP3 per line,
# named by a hash of its text (the same key as js/museum-voice.js), plus audio/voice/index.js.
#
#   perl tools/voice-library.pl --count              what would be recorded, in characters (no API calls)
#   perl tools/voice-library.pl                      record films and room animations
#   perl tools/voice-library.pl --with-tour          ... and the Guided Tour (about 220,000 characters)
#   perl tools/voice-library.pl --index              only rewrite audio/voice/index.js from the files present
#
# Lines come from tools/voice-harvest.html, run in headless Edge against a local preview server on
# http://127.0.0.1:8781 (perl preview-server.pl . 8781). Only lines without a recording are sent, so a
# re-run after an edit records just the changed lines. Voices: "m" lines Brian, "f" lines Sarah.
# The API key is read from %USERPROFILE%\.elevenlabs-key and never printed.
use strict; use warnings;
use File::Temp qw(tempfile);
use Encode qw(encode_utf8 decode_utf8);
use HTML::Entities qw(decode_entities);

my %opt = map { $_ => 1 } grep { /^--/ } @ARGV;
my $DIR = 'audio/voice';
my %VOICE = (m => 'nPczCjzI2devNBz1zQrb', f => 'EXAVITQu4vr4xnSDxMaL');   # Brian, Sarah
my $MODEL = 'eleven_multilingual_v2';          # films and animations: the richest delivery
my $TOUR_MODEL = 'eleven_turbo_v2_5';          # the long Guided Tour: half the credits per character
die "run from the repository root\n" unless -d 'js' && -d 'stories';

sub fnv { my ($bytes, $h) = @_; for my $b (unpack 'C*', $bytes) { $h ^= $b; $h = ($h * 16777619) % 4294967296; } return sprintf '%08x', $h }
sub norm { my $t = shift; $t =~ s/\s+/ /g; $t =~ s/^ | $//g; return $t }
sub key { my $b = encode_utf8(norm(shift)); return fnv($b, 2166136261) . fnv($b, 3735928559) }

sub write_index {
  my %have = map { /([0-9a-f]{16})\.mp3$/ ? ($1 => 1) : () } glob("$DIR/*.mp3");
  open my $o, '>', "$DIR/index.js" or die $!;
  print $o "/* Recorded lines of the museum voice library (js/museum-voice.js): written by tools/voice-library.pl. */\n";
  print $o 'window.MUSEUM_VOICE_FILES={' . join(',', map { "\"$_\":1" } sort keys %have) . "};\n";
  close $o; return scalar keys %have;
}
if ($opt{'--index'}) { print "index: ", write_index(), " recordings\n"; exit }

# 1. harvest
my $edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
my $dom = qx{"$edge" --headless=new --disable-gpu --virtual-time-budget=120000 --dump-dom "http://127.0.0.1:8781/tools/voice-harvest.html?t=@{[time]}"};
$dom = decode_utf8($dom);
my @pre = $dom =~ m{.*<pre id="out">(.*?)</pre>}s or die "harvest failed: is the preview server running on 8781?\n";
my $txt = decode_entities($pre[-1]);
die "harvest incomplete\n" unless $txt =~ /#done\s*$/;
my (@lines, %bysrc);
for (split /\n/, $txt) {
  s/\r//g; next if /^#/; my ($v, $src, $t) = split /\t/, $_, 3; next unless defined $t; $t = norm($t); next unless length $t;
  die "harvest error: $_\n" if $v eq '#error';
  die "unknown voice \"$v\" in harvest line: " . substr($_, 0, 80) . "\n" unless $VOICE{$v};
  my $L = {v => $v, src => $src, text => $t, key => key($t)}; push @lines, $L; push @{ $bysrc{$src} }, $L;
}
for my $list (values %bysrc) { for my $i (0 .. $#$list) { $list->[$i]{prev} = $i ? $list->[$i-1]{text} : undef; $list->[$i]{next} = $i < $#$list ? $list->[$i+1]{text} : undef } }

my @todo = grep { !-e "$DIR/$_->{key}.mp3" && ($_->{src} ne 'tour' || $opt{'--with-tour'} || $opt{'--count'}) } @lines;
@todo = ((grep { $_->{src} ne 'tour' } @todo), (grep { $_->{src} eq 'tour' } @todo));   # the tour last
my (%n, %c); for (@todo) { my $g = $_->{src} eq 'tour' ? 'tour' : $_->{src} eq 'animation' ? 'animations' : 'films'; $n{$g}++; $c{$g} += length $_->{text} }
printf "%-11s %5d lines %8d characters to record\n", $_, $n{$_}, $c{$_} for sort keys %n;
printf "all lines: %d, already recorded: %d\n", scalar @lines, scalar(grep { -e "$DIR/$_->{key}.mp3" } @lines);
exit if $opt{'--count'};

# 2. record
my $home = $ENV{USERPROFILE} // $ENV{HOME};
my $k = ''; if (open my $kf, '<', "$home/.elevenlabs-key") { $k = <$kf> // ''; close $kf } $k =~ s/\s+//g;
die "No API key in $home\\.elevenlabs-key\n" unless $k;
my ($hfh, $hfile) = tempfile(UNLINK => 1); print $hfh "xi-api-key: $k\n"; close $hfh;
sub js { my $s = shift; $s =~ s/\\/\\\\/g; $s =~ s/"/\\"/g; $s =~ s/([\x00-\x1f])/sprintf '\\u%04x', ord $1/ge; return "\"$s\"" }
sub clean { my $t = shift; $t =~ s/&/ and /g; $t =~ s/[\x{2197}\x{2922}]//g; $t =~ s/\s{2,}/ /g; return $t }
my $done = 0;
for my $L (@todo) {
  my $model = $L->{src} eq 'tour' ? $TOUR_MODEL : $MODEL;
  my $body = '{"text":' . js(clean($L->{text})) . ',"model_id":"' . $model . '"'
    . ',"voice_settings":{"stability":0.5,"similarity_boost":0.8,"style":0.2,"use_speaker_boost":true}'
    . (defined $L->{prev} ? ',"previous_text":' . js(clean($L->{prev})) : '')
    . (defined $L->{next} ? ',"next_text":' . js(clean($L->{next})) : '') . '}';
  my ($bfh, $bfile) = tempfile(UNLINK => 1); binmode $bfh; print $bfh encode_utf8($body); close $bfh;
  my $final = "$DIR/$L->{key}.mp3"; my $part = "$final.part"; my $code = '';
  for my $try (1 .. 5) {
    $code = qx{curl -sS -H \@"$hfile" -o "$part" -w "%{http_code}" -H "Content-Type: application/json" --data-binary \@"$bfile" "https://api.elevenlabs.io/v1/text-to-speech/$VOICE{$L->{v}}?output_format=mp3_44100_96"};
    last if $code eq '200' && -s $part;            # a real recording
    last unless $code eq '429' || $code =~ /^5/ || $code eq '200'; sleep 5 * $try;   # busy, or an empty answer: try again
  }
  if ($code ne '200') { my $msg = ''; if (open my $e, '<', $part) { local $/; $msg = <$e> // '' } unlink $part; write_index(); die "stopped after $done recordings: HTTP $code $msg\n" }
  if (!-s $part) { unlink $part; warn "skipped (empty answer 5 times): " . substr($L->{text}, 0, 60) . "\n"; next }
  rename $part, $final or die "cannot write $final: $!\n";
  $done++; print "$done/" . scalar(@todo) . "  $L->{src}  " . substr($L->{text}, 0, 50) . "\n" if $done % 10 == 0 || $done == @todo;
  write_index() if $done % 50 == 0;
}
print "recorded $done lines; index: ", write_index(), " recordings\n";
