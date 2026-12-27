#!/bin/bash
# Makes the clip from start to end. The dev server must be running on port 5191.
# Usage: bash trailer/make.sh          (all steps)
#        bash trailer/make.sh join     (only put finished frames and sound together)
cd "$(dirname "$0")/.." || exit 1
FF=$(command -v ffmpeg || ls "$LOCALAPPDATA"/Microsoft/WinGet/Packages/*FFmpeg*/*/bin/ffmpeg.exe | head -1)
if [ "$1" != join ]; then
  node trailer/capture.mjs && (node trailer/sound.mjs & node trailer/render.mjs & wait)
fi
"$FF" -y -loglevel error -framerate 30 -i trailer/output/frames/%05d.jpg -f f32le -ar 48000 -ac 2 -i trailer/output/sound.f32 \
  -af "volume=3dB,alimiter=limit=0.84:attack=4:release=80:level=false" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset medium -crf 18 -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 192k -shortest -movflags +faststart trailer/one-more-minute-trailer.mp4 || exit 1
# The copy the game itself plays (title page > ตัวอย่างเกม). Under 10 MB, so it also fits a README or release note.
small() { "$FF" -y -loglevel error -i trailer/one-more-minute-trailer.mp4 -vf scale=1280:-2:flags=lanczos -c:v libx264 -preset medium -b:v 610k -pass "$1" -passlogfile trailer/output/2p "${@:2}"; }
small 1 -an -f null /dev/null && small 2 -c:a aac -b:a 112k -movflags +faststart public/trailer.mp4 && ls -lh trailer/*.mp4 public/trailer.mp4
