#!/usr/bin/perl
# Records a film's narration with ElevenLabs: one MP3 per scene, for story-player.js (ST.audio).
#
#   perl tools/tts-elevenlabs.pl --voices                      list the voices on the account
#   perl tools/tts-elevenlabs.pl stories/museum-launch.html "Brian"
#
# Reads each scene's  say:"..."  text from the film page, in order, and writes
# stories/audio/<film>/01.mp3, 02.mp3, ...  Then add  audio:"audio/<film>/"  to the film's window.STORY.
# The API key is read from %USERPROFILE%\.elevenlabs-key (one line) or the ELEVENLABS_API_KEY variable.
# It is never written to the repository or printed.
use strict; use warnings;
use File::Path qw(make_path);
use File::Temp qw(tempfile);

my $home = $ENV{USERPROFILE} // $ENV{HOME};
my $key = $ENV{ELEVENLABS_API_KEY};
if (!$key && open my $k, '<', "$home/.elevenlabs-key") { $key = <$k>; close $k; }
$key //= ''; $key =~ s/\s+//g;
die "No API key: save it as one line in $home\\.elevenlabs-key\n" unless $key;

# curl reads the key from a header file, so it never appears on a command line
my ($hfh, $hfile) = tempfile(UNLINK => 1); print $hfh "xi-api-key: $key\n"; close $hfh;
sub curl { my @a = @_; my $out = qx{curl -sS -H \@"$hfile" @a}; return $out }

if (($ARGV[0] // '') eq '--voices') {
  my $j = curl('https://api.elevenlabs.io/v1/voices');
  while ($j =~ /"voice_id"\s*:\s*"([^"]+)"\s*,\s*"name"\s*:\s*"([^"]+)"/g) { print "$2\t$1\n" }
  exit;
}

my ($film, $want, $only) = @ARGV;   # $only: optional scene numbers to re-record, e.g. "8" or "8,9"
my %only = map { $_ => 1 } split /,/, ($only // '');
die "usage: perl tools/tts-elevenlabs.pl stories/<film>.html \"<voice name>\"\n" unless $film && $want;
open my $f, '<:raw', $film or die "$film: $!"; local $/; my $html = <$f>; close $f;
my @say; while ($html =~ /\bsay:"((?:[^"\\]|\\.)*)"/g) { my $t = $1; $t =~ s/\\(.)/$1/g; push @say, $t }
die "no say:\"...\" lines found in $film\n" unless @say;

# A voice ID (20 letters and digits) is used as given; this also works with a key limited to text to speech.
# Otherwise the name is looked up, which needs a key with "voices read" permission.
my $vid;
if ($want =~ /^[A-Za-z0-9]{20}$/) { $vid = $want }
else {
  my $vj = curl('https://api.elevenlabs.io/v1/voices');
  while ($vj =~ /"voice_id"\s*:\s*"([^"]+)"\s*,\s*"name"\s*:\s*"([^"]+)"/g) { if (lc $2 eq lc $want || index(lc $2, lc $want) == 0) { $vid = $1; last } }
  die "voice \"$want\" not found (or the key cannot list voices); pass the voice ID instead\n" unless $vid;
}

(my $name = $film) =~ s{.*/|\.html$}{}g;
my $dir = "stories/audio/$name"; make_path($dir);
sub js { my $s = shift; $s =~ s/\\/\\\\/g; $s =~ s/"/\\"/g; $s =~ s/\n/ /g; return "\"$s\"" }
for my $i (0 .. $#say) {
  next if %only && !$only{$i + 1};
  my $body = '{"text":' . js($say[$i])
    . ',"model_id":"eleven_multilingual_v2"'
    . ',"voice_settings":{"stability":0.45,"similarity_boost":0.8,"style":0.25,"use_speaker_boost":true}'
    . ($i > 0 ? ',"previous_text":' . js($say[$i-1]) : '')
    . ($i < $#say ? ',"next_text":' . js($say[$i+1]) : '') . '}';
  my ($bfh, $bfile) = tempfile(UNLINK => 1); binmode $bfh, ':raw'; print $bfh $body; close $bfh;
  my $final = sprintf "%s/%02d.mp3", $dir, $i + 1; my $out = "$final.part";   # replace the old file only on success
  my $code = curl('-o', qq{"$out"}, '-w', '"%{http_code}"', '-H', '"Content-Type: application/json"', '-H', '"Accept: audio/mpeg"',
    '--data-binary', qq{\@"$bfile"}, "https://api.elevenlabs.io/v1/text-to-speech/$vid?output_format=mp3_44100_128");
  if ($code ne '200') { open my $e, '<', $out; my $msg = do { local $/; <$e> } // ''; unlink $out; die "scene " . ($i + 1) . ": HTTP $code $msg\n" }
  rename $out, $final or die "cannot replace $final: $!\n";
  printf "%s  %6d bytes  %s\n", $final, -s $final, substr($say[$i], 0, 60);
}
print "\nDone: ", scalar(@say), " files in $dir. Add  audio:\"audio/$name/\"  to window.STORY in $film.\n";
