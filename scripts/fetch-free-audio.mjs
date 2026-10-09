// Atlas of Ages — opt-in free-audio fetcher (NOT part of build/validate/smoke).
//
//   npm run assets:fetch
//
// Why opt-in: Kenney direct zips live behind JS pages (fragile in CI) and
// Pixabay needs a key/scrape, so hard-downloading binaries in build would
// break offline CI. This script documents + attempts each source inside
// non-fatal try/catch, warns on failure, and ALWAYS exits 0.
//
// Sources attempted:
//   1. Kenney RPG sounds (CC0) via OpenGameArt mirror:
//      https://opengameart.org/content/50-rpg-sound-effects
//      (file: RPGsounds_Kenney.zip — Kenney CC0, no attribution required)
//   2. Pixabay loop A (placeholder — paste a real Pixabay Music URL after
//      accepting the Pixabay Content License):
//      e.g. https://pixabay.com/music/... (placeholder, NOT fetched by default)
//   3. Pixabay loop B (placeholder — same as above):
//      e.g. https://pixabay.com/music/... (placeholder, NOT fetched by default)
//
// On success: writes into assets/vendor/<source>/ and appends a run log to
// assets/ATTRIBUTION.md. On offline/failure: warns + exits 0.
// Build/validate/smoke/pwa-check MUST NOT call this script.

import { mkdirSync, appendFileSync, writeFileSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(dir, '..');
const VENDOR = path.join(ROOT, 'assets', 'vendor');
const LOG = path.join(ROOT, 'assets', 'ATTRIBUTION.md');

const SOURCES = [
  {
    name: 'kenney-rpg-sounds (OpenGameArt mirror, CC0)',
    dir: path.join(VENDOR, 'kenney-audio'),
    // Mirror page for Kenney's "50 RPG sound effects" (CC0). The direct zip
    // lives behind a JS download page, so this fetch is best-effort only.
    urls: ['https://opengameart.org/content/50-rpg-sound-effects'],
    file: 'RPGsounds_Kenney.zip',
    license: 'CC0 1.0 Universal',
  },
  {
    name: 'pixabay-loop-calm (placeholder, Pixabay Content License)',
    dir: path.join(VENDOR, 'pixabay'),
    // Placeholder: paste a real Pixabay Music download URL here after
    // reviewing the Pixabay Content License. Left empty on purpose so CI
    // never scrapes Pixabay.
    // e.g. urls: ['https://pixabay.com/music/...'],
    urls: [],
    file: 'loop-calm.mp3',
    license: 'Pixabay Content License',
  },
  {
    name: 'pixabay-loop-tense (placeholder, Pixabay Content License)',
    dir: path.join(VENDOR, 'pixabay'),
    // Placeholder: paste a real Pixabay Music download URL here (see above).
    // e.g. urls: ['https://pixabay.com/music/...'],
    urls: [],
    file: 'loop-tense.mp3',
    license: 'Pixabay Content License',
  },
];

function log(msg) {
  console.warn(`[assets:fetch] ${msg}`);
}

async function tryFetch(url, dest) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  // Guard: never vendor an HTML error/JS-gate page as a binary.
  if (ct.includes('text/html')) {
    throw new Error(`got HTML page (JS-gated download), skipping vendor write`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1024) throw new Error(`suspiciously small (${buf.length}B), skipping`);
  writeFileSync(dest, buf);
  return buf.length;
}

let ok = 0;
let skipped = 0;

for (const s of SOURCES) {
  try {
    mkdirSync(s.dir, { recursive: true });
  } catch (e) {
    log(`warn: could not create ${s.dir}: ${e.message}`);
  }
  if (!s.urls.length) {
    log(`skip: ${s.name} — placeholder URL only (see script comments). Nothing to fetch.`);
    skipped++;
    continue;
  }
  let done = false;
  for (const u of s.urls) {
    try {
      log(`trying ${s.name}: ${u}`);
      const dest = path.join(s.dir, s.file);
      const n = await tryFetch(u, dest);
      log(`saved ${dest} (${n} bytes, ${s.license})`);
      ok++;
      done = true;
      break;
    } catch (e) {
      log(`warn: ${s.name} failed (${e.message}) — continuing (non-fatal).`);
    }
  }
  if (!done) skipped++;
}

// Append a run log to ATTRIBUTION.md (non-fatal; never fails the build).
try {
  if (!existsSync(LOG)) {
    log(`warn: ${LOG} missing — skipping log append.`);
  } else {
    const stamp = new Date().toISOString();
    appendFileSync(
      LOG,
      `\n## Fetch log (${stamp})\n\n- npm run assets:fetch: ${ok} saved, ${skipped} skipped (offline-safe, non-fatal).\n`
    );
    log(`appended run log to assets/ATTRIBUTION.md`);
  }
} catch (e) {
  log(`warn: could not update ATTRIBUTION.md: ${e.message}`);
}

log(`done: ${ok} saved, ${skipped} skipped. Offline? Nothing vendored — game still runs on WebAudio synth.`);
// Natural exit (code 0). No explicit process.exit(): on Windows, forcing
// exit while the fetch socket is still closing trips a libuv assertion.
