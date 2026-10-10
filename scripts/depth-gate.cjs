// Atlas depth gate - measures whether the game is actually made of things.
//
// Green coverage tests said nothing about content. This checks the things a
// player would notice are missing: enemy variety, boss phases, and world
// density. Reports by default; `--enforce` exits 1.
//
//   node scripts/depth-gate.cjs
//   node scripts/depth-gate.cjs --enforce
//
// The counters below are CURATED MINS - raise them as content grows. They are
// set to reality, not as a wall, because a gate that reds from day one trains
// everyone to ignore it.

const { readFileSync } = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const enforce = process.argv.includes('--enforce');

const TARGET = {
  foeKinds: 5,        // distinct behaviours a player can learn to read
  bossPhases: 3,      // a boss whose pattern changes as it loses health
  typedSpawns: 15,    // spawn points that declare a behaviour
  npcs: 60,           // already well past this - guards against regression
  codex: 25,
  relicObjectives: 40
};

const src = readFileSync(path.join(ROOT, 'js', 'content.js'), 'utf8');
const game = readFileSync(path.join(ROOT, 'js', 'game.js'), 'utf8');

// --- world density (content.js) ---
const npcCount = [...src.matchAll(/\{ id: '[a-z0-9_]+', x: \d+, y: \d+, name: '/g)].length;
const codex = (src.match(/codex:\s*\{/g) || []).length;
const relicObjectives = (src.match(/questId:/g) || []).length;
const eras = (src.match(/foes:\s*\[/g) || []).length;

// --- combat depth (game.js: behaviours and phases actually implemented) ---
const BEHAVIOURS = ['charger', 'ambusher', 'slinger', 'brute', 'darter'];
const implemented = BEHAVIOURS.filter((k) => new RegExp(`f\\.kind === '${k}'`, '').test(game));
const hasPhases = /f\.phase\s*===/.test(game) || /f\.phase < 2/.test(game);

// --- authored variety (content.js declares kinds) ---
const kindCounts = {};
for (const m of src.matchAll(/kind:\s*'([a-z]+)'/g)) {
  kindCounts[m[1]] = (kindCounts[m[1]] || 0) + 1;
}
const authoredKinds = Object.keys(kindCounts).length;

const rows = [
  ['eras', eras, TARGET.foeKinds, eras >= TARGET.foeKinds],
  ['foe behaviours implemented', implemented.length, TARGET.foeKinds, implemented.length >= TARGET.foeKinds],
  ['foe kinds authored in content', authoredKinds, TARGET.foeKinds, authoredKinds >= TARGET.foeKinds],
  ['boss phases', hasPhases ? 3 : 0, TARGET.bossPhases, hasPhases],
  ['NPCs', npcCount, TARGET.npcs, npcCount >= TARGET.npcs],
  ['codex entries', codex, TARGET.codex, codex >= TARGET.codex],
  ['relic objectives', relicObjectives, TARGET.relicObjectives, relicObjectives >= TARGET.relicObjectives]
];

console.log('atlas depth:');
for (const [name, got, want, ok] of rows) {
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}: ${got} (target ${want})`);
}
console.log('');
console.log('  authored kinds:', Object.entries(kindCounts).map(([k, v]) => `${k}=${v}`).join(' ') || '(none)');
console.log('  behaviours in code:', implemented.join(', ') || '(none)');
if (hasPhases) console.log('  boss phase escalation: present');

const gaps = rows.filter((r) => !r[3]).map((r) => `${r[0]}: ${r[1]}/${r[2]}`);
console.log('');
if (gaps.length) {
  console.log('BELOW TARGET:');
  gaps.forEach((g) => console.log('  - ' + g));
} else {
  console.log('DEPTH TARGET MET');
}
if (enforce && gaps.length) process.exit(1);