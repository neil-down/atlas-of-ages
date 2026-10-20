// Atlas of Ages — dependency-free PWA self-check (Lighthouse-style gate).
//
//   npm run pwa:check
//
// Asserts the installable-PWA contract without any external dependency:
// manifest parses + required fields, icons exist with real PNG magic,
// service-worker precache list matches real files, index.html wires the
// manifest/icons/theme, offline.html is self-contained with a working
// retry hook, and the static servers advertise correct MIME types.

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PNG_MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

let pass = 0;
const failures = [];

function ok(msg) {
  pass++;
  console.log(`ok - ${msg}`);
}

function fail(msg) {
  failures.push(msg);
  console.log(`FAIL - ${msg}`);
}

function check(cond, msg) {
  if (cond) ok(msg);
  else fail(msg);
}

function read(p) {
  return fs.readFileSync(path.join(ROOT, p), 'utf8');
}

function exists(p) {
  return fs.existsSync(path.join(ROOT, p));
}

function pngInfo(p) {
  const b = fs.readFileSync(path.join(ROOT, p));
  if (!b.subarray(0, 8).equals(PNG_MAGIC)) return { magic: false };
  return {
    magic: true,
    w: b.readUInt32BE(16),
    h: b.readUInt32BE(20),
    bit: b[24],
    colorType: b[25],
  };
}

// --- 1. manifest parses + required fields ---

let manifest = null;
try {
  manifest = JSON.parse(read('manifest.webmanifest'));
  ok('manifest.webmanifest parses as JSON');
} catch (e) {
  fail(`manifest.webmanifest does not parse: ${e.message}`);
}

if (manifest) {
  for (const f of ['name', 'short_name', 'description', 'start_url', 'scope', 'id']) {
    check(typeof manifest[f] === 'string' && manifest[f].length > 0, `manifest has ${f}`);
  }
  check(manifest.display === 'standalone', 'manifest display is standalone');
  check(['any', 'portrait'].includes(manifest.orientation), `manifest orientation is any/portrait (got ${manifest.orientation})`);
  check(manifest.lang === 'en', 'manifest lang is en');
  check(manifest.dir === 'ltr', 'manifest dir is ltr');
  check(
    Array.isArray(manifest.categories) && manifest.categories.length > 0,
    'manifest has categories'
  );
  for (const c of ['theme_color', 'background_color']) {
    check(/^#[0-9a-fA-F]{6}$/.test(manifest[c] || ''), `manifest ${c} is #rrggbb (${manifest[c]})`);
  }

  // --- 2. icons exist + PNG magic + sizes match ---
  check(Array.isArray(manifest.icons) && manifest.icons.length >= 3, 'manifest lists >=3 icons (192 any, 512 any, 512 maskable)');
  const bySizePurpose = (sizes, purpose) =>
    (manifest.icons || []).find((i) => i.sizes === sizes && (i.purpose || '').split(' ').includes(purpose));
  for (const [sizes, purpose] of [['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable']]) {
    const entry = bySizePurpose(sizes, purpose);
    check(!!entry, `manifest has ${sizes} purpose ${purpose}`);
    if (entry) {
      check(exists(entry.src), `icon file exists: ${entry.src}`);
      if (exists(entry.src)) {
        const info = pngInfo(entry.src);
        check(info.magic, `${entry.src} has PNG magic bytes`);
        const [ew, eh] = sizes.split('x').map(Number);
        check(info.w === ew && info.h === eh, `${entry.src} is ${info.w}x${info.h} (declares ${sizes})`);
      }
    }
  }
  if (manifest.screenshots) {
    const shotsOk = manifest.screenshots.every((s) => exists(s.src));
    check(shotsOk, 'manifest screenshots point at existing files');
  } else {
    ok('manifest screenshots omitted (no shippable screenshot files in repo — documented in README)');
  }
}

// --- 3. index.html wiring ---

const index = read('index.html');
check(index.includes('rel="manifest"'), 'index.html links the manifest');
check(index.includes('sizes="192x192"'), 'index.html links the 192 icon');
check(index.includes('sizes="512x512"'), 'index.html links the 512 icon');
check(index.includes('apple-touch-icon'), 'index.html has apple-touch-icon');
const themeMeta = index.match(/<meta name="theme-color" content="([^"]+)"/);
check(!!themeMeta, 'index.html has theme-color meta');
if (manifest && themeMeta) {
  check(
    themeMeta[1].toLowerCase() === String(manifest.theme_color).toLowerCase(),
    `index.html theme-color ${themeMeta[1]} matches manifest ${manifest.theme_color}`
  );
}

// --- 4. offline.html: self-contained + retry hook ---

check(exists('offline.html'), 'offline.html exists');
const offline = read('offline.html');
check(offline.includes('id="retry"'), 'offline.html has #retry button (smoke-coverable)');
check(offline.includes('<style>'), 'offline.html has inline styling (manifest-independent)');
check(!/rel="stylesheet"/.test(offline), 'offline.html has no external stylesheet dependency');
check(!/<script src=/.test(offline), 'offline.html has no external script dependency');
check(offline.includes('location.reload()'), 'offline.html retry reloads the page');
check(offline.includes('<meta name="theme-color"'), 'offline.html carries theme-color');

// --- 5. service worker: version + precache reality ---

const sw = read('sw.js');
check(sw.includes("'v11'") || sw.includes('"v11"'), 'sw.js cache is v11 (outside-box)');
// Match to the array's closing `];`, not the first `]` — the generated voice
// block marker comments contain brackets and would truncate the parse.
const precacheBlock = sw.match(/PRECACHE_URLS = \[([\s\S]*?)\n\];/);
check(!!precacheBlock, 'sw.js exposes PRECACHE_URLS');
if (precacheBlock) {
  const urls = [...precacheBlock[1].matchAll(/['"](\.\/[^'"]+)['"]/g)].map((m) => m[1]);
  check(precacheBlock[1].includes("'./'"), "sw.js precaches './' (app-shell root)");
  check(urls.length >= 10, `sw.js precaches >=10 file URLs (got ${urls.length})`);
  check(urls.includes('./icons/icon-maskable-512.png'), 'sw.js precaches the maskable icon');
  for (const a of ['click', 'pickup', 'codex', 'swing', 'hit', 'quest', 'portal', 'wrong']) {
    check(urls.includes(`./assets/vendor/audio/${a}.ogg`), `sw.js precaches SFX ${a}.ogg (Kenney CC0)`);
    if (exists(`assets/vendor/audio/${a}.ogg`)) {
      const sz = fs.statSync(path.join(ROOT, `assets/vendor/audio/${a}.ogg`)).size;
      check(sz > 1000, `SFX ${a}.ogg is real audio (${sz} bytes)`);
    }
  }
  for (const a of ['step1', 'step2']) {
    check(urls.includes(`./assets/vendor/audio/${a}.ogg`), `sw.js precaches stride ${a}.ogg (Kenney CC0)`);
    if (exists(`assets/vendor/audio/${a}.ogg`)) {
      const sz = fs.statSync(path.join(ROOT, `assets/vendor/audio/${a}.ogg`)).size;
      check(sz > 500, `stride ${a}.ogg is real audio (${sz} bytes)`);
    } else {
      fail(`stride audio missing: assets/vendor/audio/${a}.ogg`);
    }
  }
  for (const v of ['chronicler', 'keeper']) {
    check(urls.includes(`./assets/vendor/voice/${v}.mp3`), `sw.js precaches voice ${v}.mp3 (Edge TTS free)`);
  }
  for (const b of ['genesis-1', 'exodus-14', 'psalms-23', 'john-1', 'john-3', 'romans-1', 'ephesians-2', 'hebrews-11']) {
    check(urls.includes(`./assets/bible/${b}.json`), `sw.js precaches bible ${b}.json (free.bible PD)`);
  }
  for (const s of ['glow', 'slash', 'star']) {
    check(urls.includes(`./assets/vendor/art/${s}.png`), `sw.js precaches sprite ${s}.png (Kenney CC0)`);
    if (exists(`assets/vendor/art/${s}.png`)) {
      const sz = fs.statSync(path.join(ROOT, `assets/vendor/art/${s}.png`)).size;
      check(sz > 1000, `sprite ${s}.png is real art (${sz} bytes)`);
      const info = pngInfo(`assets/vendor/art/${s}.png`);
      check(info.magic && info.w === 512 && info.h === 512, `sprite ${s}.png is 512x512 PNG`);
    }
  }
  for (const ic of ['trophy', 'star', 'music-on', 'music-off', 'audio-on', 'audio-off', 'gear', 'check', 'map', 'close']) {
    check(urls.includes(`./assets/vendor/icons/${ic}.png`), `sw.js precaches icon ${ic}.png (Kenney CC0)`);
  }
  check(urls.includes('./assets/lang/words.js'), 'sw.js precaches words.js (original-tongue lens)');
  if (exists('assets/lang/words.js')) {
    const wsrc = read('assets/lang/words.js');
    check(wsrc.includes('ATLAS_WORDS') && (wsrc.match(/id: '/g) || []).length >= 8, 'words.js carries 8 word studies');
  }
  for (const u of urls) {
    const rel = u === './' ? 'index.html' : u.replace(/^\.\//, '');
    check(exists(rel), `precache file exists: ${u}`);
  }
  check(/mode === 'navigate'/.test(sw), 'sw.js keeps navigate-network-first');
  check(/caches\.match\(request\)/.test(sw), 'sw.js keeps asset stale-while-revalidate');
}

// --- 6. MIME hardening intact on all static servers ---

for (const f of ['scripts/serve.cjs', 'scripts/smoke.cjs', 'scripts/perf.cjs']) {
  const src = read(f);
  check(src.includes('.webmanifest'), `${f} serves .webmanifest MIME`);
  check(src.includes('.png'), `${f} serves .png MIME`);
  check(src.includes('application/manifest+json'), `${f} maps webmanifest to application/manifest+json`);
  check(src.includes('.ogg') && src.includes('audio/ogg'), `${f} serves .ogg MIME (vendored CC0 SFX)`);
  check(src.includes('.mp3') && src.includes('audio/mpeg'), `${f} serves .mp3 MIME (vendored voice)`);
}

// --- summary ---

console.log(`\npwa:check ${pass} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log(` - ${f}`);
  process.exit(1);
}
console.log('PWA OK');
