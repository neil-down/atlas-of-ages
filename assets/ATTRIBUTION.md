# Free assets — vendored, offline, licensed (v1.0 real-assets)

> Rule kept: **build-time vendoring only, never runtime CDN**. All files below
> live in `assets/`, are precached in `sw.js` v4, and gated by `pwa-check`.
> Total new payload: ~102KB SFX + ~177KB voice + ~36KB scripture (~315KB).

## Vendored audio (CC0 — Kenney via OpenGameArt + kenney.nl)

- `assets/vendor/audio/*.ogg` (8 files, 102,634 bytes): click, pickup
  (handleCoins), codex (bookOpen), swing (chop), hit (knifeSlice), quest
  (confirmation_001), portal (doorOpen_1), wrong (error_001).
- Sources: `https://opengameart.org/content/50-rpg-sound-effects`
  (`RPGsounds_Kenney.zip`, 690,952 bytes, CC0) + `https://kenney.nl/assets/interface-sounds`
  (`kenney_interface-sounds.zip`, 834,536 bytes, CC0 1.0 Universal).
- License: CC0 1.0 Universal — public domain, no attribution required.
  Credit "Kenney.nl" (not mandatory, given gladly).
- Playback: file-first `new Audio(file).play()` with WebAudio synth fallback
  (guarded, promise-rejection falls back, never throws, no console.error).

## Vendored voice (free Edge TTS, no key, build-time MP3)

- `assets/vendor/voice/chronicler.mp3` (107KB, en-GB-RyanNeural),
  `keeper.mp3` (69KB, en-US-AriaNeural) — generated
  `python -m edge_tts -t "..." -v <voice> --write-media ...` (Microsoft Edge
  online TTS, free, no API key; synthesis at build time, MP3s vendored so
  runtime is fully offline).
- Playback: MP3 first when voice enabled, `speechSynthesis` fallback.
  Runtime never calls the cloud.

## Vendored scripture (public domain — free.bible, no key)

- `assets/bible/*.json` (8 chapters, ~36KB): genesis-1, exodus-14,
  psalms-23, john-1, john-3, romans-1, ephesians-2, hebrews-11.
- Source: `https://free.bible/bible/web/<book>/<chapter>.json` (World English
  Bible, public domain, stable URLs, `Access-Control-Allow-Origin: *`).
- Codex links to `https://free.bible/bible/web/...` online; JSONs precached
  so offline reading works from cache.

## Art (CC0, zero attribution required)

- **Kenney (kenney.nl) CC0 packs** — License: CC0 1.0 Universal, no attribution.
  Use for tiles/props/UI. Vendor chosen PNGs into `assets/vendor/kenney/`.
- **OpenGameArt — CC0 filter only** — License: CC0 1.0 for filtered items
  (site also hosts CC-BY/GPL — do NOT use those). Verify each item's license
  page shows CC0 before vendoring into `assets/vendor/opengameart/`.

## Audio (synth default, zero bytes, offline)

- Current default stays **WebAudio synth** (`js/game.js` `SFX` + `Music`):
  zero bytes, offline, no license to track.
- **Kenney audio CC0** — License: CC0. Optional SFX/music loops.
  Vendor into `assets/vendor/kenney-audio/`.
- **Pixabay Music** — License: Pixabay Content License (free, no attribution
  required). Vendor MP3/OGG into `assets/vendor/pixabay/`.
- **Sonniss GDC royalty-free** — License: royalty-free (annual GDC bundle, no
  fee, attribution appreciated but not required). Vendor into
  `assets/vendor/sonniss/`.
- **Freesound — CC0 filter only** (~381k CC0) — License: CC0 1.0 for filtered
  items (site also hosts CC-BY/CC-BY-NC — do NOT use those). Vendor into
  `assets/vendor/freesound/`.
- **Incompetech (Kevin MacLeod) — CC-BY, needs credit line** — License:
  CC-BY 4.0. Only if credited, e.g. `Music: https://incompetech.com — Kevin
  MacLeod`. Vendor into `assets/vendor/incompetech/` + keep the credit in
  this file and the README.

## Voice (free, offline-first)

- **Web Speech API `speechSynthesis` — universal floor (live now)** — No key,
  no network, OS voices, works offline, jsdom-safe if guarded
  (`if (!('speechSynthesis' in window)) return`, try/catch, `rate 1.0`,
  never throws / no `console.error`). See `window.AtlasVoice` in `js/game.js`.
- **Piper WASM (via piper-plus, MIT) — offline neural opt-in, NOT now** —
  License: MIT (no GPL). Rejected for now: ~38MB WASM too heavy for the PWA
  shell. Future path: lazy-load from `assets/vendor/piper/` + precache.
- **Edge-TTS — free online, no key, but needs internet — REJECTED for PWA** —
  Breaks offline/installability. Do not use.

## Animation

- Keep **canvas + CSS** (no deps). **Lottie/Rive add weight — rejected.**

## Theology (public domain / free APIs)

- **free.bible JSON — public domain** (WEB/KJV/ASV and others). Vendor JSON
  snapshots into `assets/vendor/free-bible/` for offline verses.
- **getBible v2/v3 (already used)** — Free Bible API. Cache responses at build
  time; never fetch at runtime in offline/PWA paths.
- **bible-api.com** — Free REST verses. Same build-time cache rule.
- **Creeds / catechisms — public domain**: Apostles' Creed, Nicene Creed,
  Chalcedon Definition, Westminster Shorter Catechism. Already quoted in
  codex/briefings; keep verbatim public-domain text only.

## Vendoring checklist (when adding a file)

1. Copy file into `assets/vendor/<source>/`.
2. Add its `./assets/vendor/...` URL to `sw.js` `PRECACHE_URLS` (keep `v3`
   unless the shell itself changes).
3. Add matching assertions to `scripts/pwa-check.cjs` (existence + MIME).
4. Add the credit line here (required for Incompetech CC-BY; optional for CC0).
5. Re-run `npm run validate`, `npm run smoke`, `npm run pwa:check`.

## Vendored art (CC0 - Kenney game-icons + particle-pack)

- assets/vendor/art/*.png (3 files, 512x512): glow (flame_05, 13KB), slash (slash_03, 16KB), star (star_08, 26KB). Source: https://kenney.nl/assets/particle-pack (CC0 1.0).
- assets/vendor/icons/*.png (10 files, white 1x): trophy/star/music-on+off/audio-on+off/gear/check/map/close. Source: https://kenney.nl/assets/game-icons (105 assets, CC0 1.0).
- License: CC0 1.0 Universal, no attribution required. Credit Kenney.nl (given gladly).
- Rendering: sprite-first with canvas-shape/emoji fallback (guarded complete/naturalWidth, try/catch, jsdom falls back silently).
