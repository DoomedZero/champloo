## TV Browser M4A Stutter Fix (Champloo)

- **Symptom:** Persistent micro-stutters / decoder hitches on specific M4A/AAC tracks (e.g., `samurai champloo music record impression`), often alongside `stream 0, timescale not set` warnings.
- **Root cause:** Container timing/muxing quirks and bitrate spikes on the source M4A stream (not network or missing folder artwork).
- **Fix (per stutter-prone album, staging first):**
  ```bash
  mkdir -p /tmp/impression_clean
  for f in ~/Music/library/'samurai champloo music record impression'/*.m4a; do
    [ -e "$f" ] || continue
    base="$(basename "$f")"
    ffmpeg -y -i "$f" -map_metadata 0 -vn -ac 2 -ar 48000 -c:a aac -b:a 256k -movflags +faststart "/tmp/impression_clean/$base"
  done
  ```

## * Covers persistance

- **A special type of observation:** If we just drop in a cover.jpg file the cover.jpg stays the same even when the
library.json updates

- **Cavieat:** But importing anything causes those dropped covers to be replaced by extracted covers.

- **Fix:** ??