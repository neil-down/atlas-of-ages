// Atlas of Ages — dependency-free PWA icon generator (Node + zlib only).
//
// The v0.8 installable icons (icons/icon-192.png, icons/icon-512.png) were
// produced with this same technique: raw RGB bytes -> deflate -> single-IDAT
// PNG (8-bit truecolor, filter 0), no Pillow/canvas sharp required.
// This script generates the v0.9 maskable variant:
//
//   node scripts/generate-icons.cjs
//
// Maskable rule: the OS may crop ~10% off every edge (circle/teardrop masks),
// so the artwork keeps full-bleed background to the canvas edge while all
// meaningful content (gold ring + "AA" emblem) stays inside the central 80%
// safe zone (51px margin on a 512 canvas). The `any` icons keep their thin
// edge-to-edge gold frame instead, which is why they are NOT reused as
// maskable — the frame would be clipped on round masks.

'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const BG = [20, 17, 38]; // #141126 — matches manifest theme_color
const GOLD = [255, 209, 102]; // #ffd166

// 5x8 blocky "A", same style as the v0.8 icons.
const A_GLYPH = [
  '..#..',
  '.#.#.',
  '#...#',
  '#...#',
  '#####',
  '#...#',
  '#...#',
  '#...#',
];

// --- minimal PNG writer (truecolor, 8-bit, filter 0, single IDAT) ---

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ ~0) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function pngRGB(w, h, px) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0; // filter byte 0 (None)
    px.subarray(y * w * 3, (y + 1) * w * 3).copy(raw, y * (w * 3 + 1) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', (() => {
      const d = Buffer.alloc(13);
      d.writeUInt32BE(w, 0);
      d.writeUInt32BE(h, 4);
      d[8] = 8; // bit depth
      d[9] = 2; // color type: truecolor RGB
      return d;
    })()),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- drawing helpers ---

function makeCanvas(size, fill) {
  const px = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    px[i * 3] = fill[0];
    px[i * 3 + 1] = fill[1];
    px[i * 3 + 2] = fill[2];
  }
  return px;
}

function setPx(px, size, x, y, color) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const o = (y * size + x) * 3;
  px[o] = color[0];
  px[o + 1] = color[1];
  px[o + 2] = color[2];
}

// Gold ring: outer edge `outer`px from the canvas edge, `thick`px wide.
function drawRing(px, size, outer, thick, color) {
  const lo = outer;
  const hi = size - outer;
  for (let y = lo; y < hi; y++) {
    for (let x = lo; x < hi; x++) {
      if (x - lo < thick || hi - 1 - x < thick || y - lo < thick || hi - 1 - y < thick) {
        setPx(px, size, x, y, color);
      }
    }
  }
}

function drawA(px, size, x0, y0, scale, color) {
  for (let gy = 0; gy < A_GLYPH.length; gy++) {
    for (let gx = 0; gx < A_GLYPH[gy].length; gx++) {
      if (A_GLYPH[gy][gx] !== '#') continue;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          setPx(px, size, x0 + gx * scale + dx, y0 + gy * scale + dy, color);
        }
      }
    }
  }
}

function drawAA(px, size, scale, color) {
  const gw = A_GLYPH[0].length * scale;
  const gh = A_GLYPH.length * scale;
  const gap = scale * 3;
  const total = gw * 2 + gap;
  const x0 = Math.round((size - total) / 2);
  const y0 = Math.round((size - gh) / 2);
  drawA(px, size, x0, y0, scale, color);
  drawA(px, size, x0 + gw + gap, y0, scale, color);
}

function buildMaskable(size) {
  // Full-bleed dark background (maskable canvases must paint to the edge —
  // no transparency), emblem confined to the central 80% safe zone.
  const px = makeCanvas(size, BG);
  const margin = Math.round(size * 0.11); // 56px on 512 — clears the 10% crop
  drawRing(px, size, margin, Math.max(8, Math.round(size * 0.035)), GOLD);
  drawAA(px, size, 12, GOLD);
  return pngRGB(size, size, px);
}

function main() {
  const size = 512;
  const out = path.join(ROOT, 'icons', 'icon-maskable-512.png');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, buildMaskable(size));
  const stat = fs.statSync(out);
  console.log(`wrote ${path.relative(ROOT, out)} (${stat.size} B, ${size}x${size})`);
}

if (require.main === module) main();
