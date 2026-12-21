#!/bin/sh
# Rebuilds every file in /music. Needs Python 3, ffmpeg and npm.
set -e
cd "$(dirname "$0")"
pip install numpy scipy soundfile mido
for v in 3 5 8; do
  [ -d samples/v$v ] || { mkdir -p samples/v$v; npm pack -s @audio-samples/piano-velocity$v@1.0.5 >/dev/null; tar xzf audio-samples-piano-velocity$v-1.0.5.tgz -C samples/v$v; rm audio-samples-piano-velocity$v-1.0.5.tgz; }
done
python3 perform.py; python3 ambient.py; python3 water.py
enc() { ffmpeg -y -loglevel error -i out/$1.wav -af "$2" -ar 44100 -b:a $3 -map_metadata -1 ../../music/$1.mp3; }
for n in bach clair satie traum moon iliili; do enc $n "loudnorm=I=-21:TP=-3:LRA=14:linear=true" 96k; done
for n in still calm gallery; do enc $n "loudnorm=I=-22:TP=-3:LRA=14:linear=true" 96k; done
enc water anull 80k
