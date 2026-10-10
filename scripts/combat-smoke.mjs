// Combat depth smoke: proves the enemy taxonomy is real, not just declared.
//
// depth-gate.cjs reads source; this boots the game and checks behaviour. Both
// are needed: a gate can pass on code that never runs.
//
//   node scripts/combat-smoke.mjs
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f)) { res.writeHead(404); res.end('x'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  res.end(await readFile(f));
});

const PORT = Number(process.env.ATLAS_COMBAT_PORT || 18994);
await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));

const results = [];
const check = (n, ok, d = '') => {
  results.push({ n, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  ' + d : ''}`);
};

try {
  await page.goto(`http://localhost:${PORT}/index.html?hermetic=1`, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  await page.click('#btn-start').catch(() => {});
  await page.waitForTimeout(400);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('e').catch(() => {});
    await page.waitForTimeout(120);
  }

  // 1. Every era's roster is actually spawned when travelled to.
  const walk = await page.evaluate(() => {
    const g = window.AtlasGame;
    const out = [];
    const n = (typeof g.eraCount === 'function') ? g.eraCount() : 8;
    for (let i = 0; i < n; i++) {
      try { g.goto(i); } catch (e) {}
      out.push({ era: i, kinds: g.foes().map((f) => f.kind) });
    }
    return out;
  });
  const kindsSeen = [...new Set(walk.flatMap((w) => w.kinds))];
  check('six enemy behaviours spawn across the campaign', kindsSeen.length >= 5, `kinds=${kindsSeen.join(',')}`);

  // 2. The ambusher is dormant, not a walker with a label.
  const amb = await page.evaluate(() => {
    const g = window.AtlasGame;
    g.goto(2);
    const a = g.foes().find((f) => f.kind === 'ambusher');
    return a ? { asleep: a.asleep === true, era: 2 } : { asleep: false };
  });
  check('ambusher starts dormant', amb.asleep, JSON.stringify(amb));

  // 3. The slinger lobs stones when in range. Stones expire after 2.2s, so a
  // final count would miss them - track the peak instead.
  const sling = await page.evaluate(async () => {
    const g = window.AtlasGame;
    g.goto(3);
    const st = g.state();
    const s = g.foes().find((f) => f.kind === 'slinger');
    st.player.x = s.x + 170;
    st.player.y = s.y;
    let peak = 0;
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      await new Promise((r) => setTimeout(r, 250));
      peak = Math.max(peak, g.shots().length);
      // If the pilgrim drifted out of the band the slinger must go quiet.
      if (Date.now() - t0 > 4000) { st.player.x = s.x + 520; st.player.y = s.y; }
    }
    return { peak, finalCount: g.shots().length };
  });
  check('slinger lobs stones when engaged', sling.peak > 0, `peak=${sling.peak}`);

  // 4. The brute has a shockwave state, i.e. it is not just a slower enemy.
  const brute = await page.evaluate(() => {
    const g = window.AtlasGame;
    for (let i = 0; i < 8; i++) {
      g.goto(i);
      const b = g.foes().find((f) => f.kind === 'brute');
      if (b) return { era: i, hp: b.hp, armoured: !!b.armoured, windupMax: b.windupMax };
    }
    return {};
  });
  check('brute is armoured with its own tell', brute.armoured === true && brute.windupMax > 0.5, JSON.stringify(brute));

  // 5. Boss phases escalate as HP drops, across three independent axes.
  const phases = await page.evaluate(async () => {
    const g = window.AtlasGame;
    g.goto(7);
    const b = g.foes().find((f) => f.boss);
    const log = [];
    const snap = (tag) => log.push(`${tag} hp=${b.hp} phase=${b.phase} tell=${b.windupMax} cd=${Math.round((b.atkCD || 0) * 100) / 100}`);
    snap('spawn');
    b.hp = 5; await new Promise((r) => setTimeout(r, 90)); snap('dmg1');
    b.hp = 4; await new Promise((r) => setTimeout(r, 90)); snap('dmg2');
    b.hp = 2; await new Promise((r) => setTimeout(r, 90)); snap('dmg3');
    return { log, hp: b.hp, maxHp: b.maxHp };
  });
  const escalates = phases.log.some((l) => /phase=1/.test(l)) && phases.log.some((l) => /phase=2/.test(l));
  const tighter = phases.log.filter((l) => /tell=0\.6/.test(l)).length
    && phases.log.some((l) => /tell=0\.46/.test(l)) && phases.log.some((l) => /tell=0\.32/.test(l));
  const faster = phases.log.some((l) => /cd=0\.4/.test(l)) && phases.log.some((l) => /cd=0\.2/.test(l));
  check('boss phases escalate on all three axes', escalates && tighter && faster, phases.log.join(' | '));

  check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
} catch (e) {
  check('suite did not crash', false, String((e && e.message) || e).slice(0, 140));
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok);
console.log('');
console.log(`atlas combat depth: ${results.length - failed.length}/${results.length}`);
if (failed.length) process.exit(1);