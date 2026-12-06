#!/usr/bin/perl
# Generates a film's sound effects with ElevenLabs: one MP3 per scene that has  sfx:"description|seconds".
#
#   perl tools/sfx-elevenlabs.pl stories/museum-launch.html
#
# Writes stories/audio/<film>/sfx/NN.mp3 (NN = scene number) for story-player.js, which plays them when
# window.STORY has  sfx:"audio/<film>/sfx/" . The key is read as in tools/tts-elevenlabs.pl and never printed.
use strict; use warnings;
use File::Path qw(make_path);
use File::Temp qw(tempfile);

my $home = $ENV{USERPROFILE} // $ENV{HOME};
my $key = $ENV{ELEVENLABS_API_KEY};
if (!$key && open my $k, '<', "$home/.elevenlabs-key") { $key = <$k>; close $k; }
$key //= ''; $key =~ s/\s+//g;
die "No API key: save it as one line in $home\\.elevenlabs-key\n" unless $key;
my ($hfh, $hfile) = tempfile(UNLINK => 1); print $hfh "xi-api-key: $key\n"; close $hfh;

my $film = shift or die "usage: perl tools/sfx-elevenlabs.pl stories/<film>.html\n";
open my $f, '<:raw', $film or die "$film: $!"; local $/; my $html = <$f>; close $f;
# scenes in order; a scene's sfx prompt is optional
my @scenes = split /\n \{part:/, $html; shift @scenes;
(my $name = $film) =~ s{.*/|\.html$}{}g;
my $dir = "stories/audio/$name/sfx"; make_path($dir);
sub js { my $s = shift; $s =~ s/\\/\\\\/g; $s =~ s/"/\\"/g; return "\"$s\"" }
my $n = 0;
for my $i (0 .. $#scenes) {
  my ($p) = $scenes[$i] =~ /\bsfx:"([^"]*)"/ or next;
  my ($text, $sec) = split /\|/, $p; $sec ||= 4;
  my $body = '{"text":' . js($text) . ',"duration_seconds":' . $sec . ',"prompt_influence":0.5}';
  my ($bfh, $bfile) = tempfile(UNLINK => 1); binmode $bfh, ':raw'; print $bfh $body; close $bfh;
  my $final = sprintf "%s/%02d.mp3", $dir, $i + 1; my $out = "$final.part";   # replace the old file only on success
  my $code = qx{curl -sS -H \@"$hfile" -o "$out" -w "%{http_code}" -H "Content-Type: application/json" --data-binary \@"$bfile" "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128"};
  if ($code ne '200') { open my $e, '<', $out; my $msg = do { local $/; <$e> } // ''; unlink $out; die "scene " . ($i + 1) . ": HTTP $code $msg\n" }
  rename $out, $final or die "cannot replace $final: $!\n";
  printf "%s  %6d bytes  %s\n", $final, -s $final, substr($text, 0, 60); $n++;
}
print "\nDone: $n sound effects in $dir. Add  sfx:\"audio/$name/sfx/\"  to window.STORY in $film.\n";
