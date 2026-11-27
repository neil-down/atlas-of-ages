// Parameterized headless quest probe.
//   node scripts/probe-quest.cjs <eraIdx> <npcX> <npcY> <relicX> <relicY> <questId> "<codexTitle>"
// Needs NODE_PATH pointed at a node_modules containing playwright.
const { createServer } = require('http');
const { readFile } = require('fs/promises');
const { existsSync } = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST = path.resolve(__dirname, '..');
const PORT = 18799;
const [eraIdx, npcX, npcY, relicX, relicY, questId, codexTitle] = process.argv.slice(2);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (p === '/') p = '/index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f)) { res.writeHead(404); res.end('x'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  res.end(await readFile(f));
});

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
  const out = {};
  try {
    await page.goto('http://localhost:' + PORT + '/', { waitUntil: 'load' });
    await page.waitForSelector('#btn-start', { timeout: 20000 });
    await page.click('#btn-start');
    await page.waitForTimeout(400);
    for (let i = 0; i < 6; i++) { await page.keyboard.press('e'); await page.waitForTimeout(120); }
    await page.evaluate((i) => window.AtlasGame.goto(i), Number(eraIdx));
    await page.waitForTimeout(500);
    const talk = async (tx, ty) => {
      await page.evaluate(([x, y]) => { const g = window.AtlasGame; g.state().player.x = x * 24; g.state().player.y = y * 24; }, [tx, ty]);
      await page.waitForTimeout(250);
      await page.keyboard.press('e');
      await page.waitForTimeout(400);
      for (let i = 0; i < 4; i++) { await page.keyboard.press('e'); await page.waitForTimeout(150); }
    };
    await talk(Number(npcX), Number(npcY));
    out.questActive = await page.evaluate((id) => { const q = window.AtlasGame.state().quests[id]; return q ? q.active : false; }, questId);
    await talk(Number(relicX), Number(relicY));
    await talk(Number(npcX), Number(npcY));
    out.questDone = await page.evaluate((id) => { const q = window.AtlasGame.state().quests[id]; return q ? !!q.done : false; }, questId);
    out.hasCodex = await page.evaluate((t) => window.AtlasGame.state().codex.some((c) => c.title === t), codexTitle);
    out.pass = out.questActive && out.questDone && out.hasCodex && errs.length === 0;
  } catch (e) { out.error = String(e); out.pass = false; }
  out.errs = errs;
  console.log(JSON.stringify(out));
  await browser.close();
  server.close();
})();
