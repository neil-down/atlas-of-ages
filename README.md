# Atlas of Ages — A Walkable Bible History

**Play it: https://neil-down.github.io/atlas-of-ages/** (also local: `npm run serve` → http://localhost:8124)

An explorable, animated, educational adventure built from scratch: walk the Garden,
cross Egypt, sail Galilee, wander the Wilderness, weep in Babylon, gather in the
upper room, confess at Nicaea, and stand at Wittenberg. Talk to people, gather
relics, answer skeptics with evidence, and unseal each era by ordering its events
on the timeline.

## Play

- `npm run serve` → http://localhost:8124 (static files, no build step)
- Move: **WASD / arrows**, click/tap to walk there, touch joystick on mobile
- Interact: **E** (talk, gather, strike, unseal) — a prompt always tells you what E will do
- Follow the **golden arrow**: it points at your live objective (person, relic, shadow, portal)
- Journal/codex/story-threads: **J** · Sound: **M**

## Never lost

- First entry to each age opens a **foundations briefing**: date, three verified facts, a key verse
- The **Threads** tab shows how the eight ages connect into one story
- Quests always name who/where; the tracker prefers business in your current age

## Interface

- Live **minimap** (portals, NPCs, shadows, objective ring, facing arrow)
- Quest card with **progress bar**; fullscreen **quest banners**
- Cinematic dialogue with **letterbox bars** and speaker medallions
- Living title (**attract mode**), travel fades, damage flash, low-HP warning
- **Menu**: volume, text speed, reduced motion, save reset, help scroll

## Doctrine

- Grace-alone, faith-alone that lives (Eph 2:8–10; Jas 2:17): every gift GIVEN, never earned, received by repentant trust that follows and bears fruit — walking is thanks, never wages; not all finally saved — Christ will judge all with mercy and justice (Matt 25; Rev 20)
- Church history: Nicaea (homoousios — fully God) / Chalcedon (fully God and fully man, one Person, two natures), Wittenberg/Worms/Augsburg/Geneva with whole-life repentance; no wholesale caricature — many medieval believers loved Christ sincerely amid error
- Apologetics: answering Arius (John 1:1, 1:14, 8:58; 20:28), indulgences (Rom 1:17 WEB “But the righteous shall live by faith”), manuscript evidence nuanced (thousands of witnesses, small copy-differences, no core doctrine at stake; P52 ~AD 125), resurrection codex
- Westminster Shorter Catechism Q1 in the codex; shepherd tone for all ages — judgment/battle honest but never graphic

## Design (from research)

- **Explore first**: an open map you can walk anywhere, like Oregon Trail / Poptropica islands
- **Clear quest motivation** (Filament/MIT): every chore serves a story — no fetch-for-fetch
- **Fail safely, retry freely**: timeline trials give hints, never punish (growth mindset)
- **Learn by doing**: relics unlock real codex facts; ordering events teaches chronology (Chronicle-style)
- **Free time travel** once an era is unsealed; progress autosaves + persists

## Fun (v0.10) — threat, speed, streaks, stakes

- **Sprint**: hold **Shift** → 150→225 px/s. Walking still works; sprinting is for escapes and chases.
- **Dash**: **Space** (world only) → 130px burst toward move dir/facing, 0.35s iframes, 1.1s CD, burst + whoosh. **E/Enter** stay interact-only; Space still advances dialogue when UI is busy. Title ignores dash.
- **Enemy variety** (era 2+ only; era 0–1 stay 3HP/66 speed): **darter** 2HP/108 speed/small/+2 🕯️, **brute** 5HP/52 speed/big/+5 🕯️, normal 3HP/66/+3 🕯️. Size scales with maxHp.
- **Combo/streaks**: hits within 1.6s build combo; kill bonus = combo (cap +5); 🔥 x3+ toast; resets on damage/timeout. `AtlasGame.combatInfo()` → `{combo, best}`.
- **Death with grace + stakes**: −5 🕯️ (min 0, level recomputed), respawn at era start, `💔 Grace restores you — shadows scatter 5 🕯️`.
- **Relic magnet**: pickup 26→30px, +2px/combo (cap 38).

## Fun (v0.11) — choices, growth, feedback

- **Quest branching** (eden `fruit` only, id unchanged, `branch` runtime field): turn in 3 fruits to the Keeper → choice dialogue: **1 Share swiftly (+6 🕯️, no codex)** vs **2 Study the harvest (+3 🕯️ + codex Firstfruits)**. Press **1/2** to pick; **E** alone never resolves (re-talk re-opens, quest stays active, never blocks). First talk still just accepts (`questAccepted` safe for smoke).
- **Level perks** (`level = 1 + light/30`, centralized `refreshLevel()` on quest/kill/death/victory): **Lv2+ +10% move** (150→165, sprint 225→248), **Lv3+ dash CD 1.1→0.85s**, **Lv4+ +1 max heart** (3→4, HUD renders 4 slots). Fresh saves `hearts 3 / maxHearts 3`; old saves default `maxHearts 3`. `AtlasGame.combatInfo()` → `{combo, best, level, perks:{speed, sprint, dashCD, maxHearts}}`. Smoke Lv1 kill stays Lv1.
- **Damage numbers** (canvas only, no DOM): `engine.textPop(x,y,str,color)` — 0.9s life, 40px/s rise, bold 13px Georgia, cap 30. `swing` → `-1` white per hit, kill → `+N 🕯️` gold (real reward), `hurtPlayer` → `-1❤️` red. Skipped under reduced-motion (bursts kept). Minimap pixel check unaffected.

## Fun + Learning + Doctrine

**Fun** stays fair: era 2+ shadows telegraph with a 0.35s white windup then a 0.4s 140px/s straight-line lunge (era 0–1 untouched), and a dash-iframe through the lunge earns ✨ Perfect dodge (+2 🕯️, once per foe). **Learning** is retrieval: trials order events, skeptics repair by Socratic claim → question → evidence (Pardoner now ends in invitation, Rom 1:17 + manuscript witnesses), the codex is earned evidence, and every briefing scroll ends with “Say it back” (first fact with its key term blanked) plus free return travel for spacing. **Doctrine** holds grace-alone (Eph 2:8–10), Nicaea/Chalcedon, Worms/Augsburg, resurrection/manuscript evidence, Westminster Q1 — WEB verbatim in context, pastoral tone, no prosperity or moralism.

## Voice + Free assets (offline-first, CC0)

- **Voice narration** (free, no key, no network): `window.AtlasVoice` in `js/game.js`
  wraps `speechSynthesis` (OS voices, works offline, `rate 1.0`, default **off**,
  persisted as `atlas_voice` in localStorage). `openDialogue` speaks the lines
  joined (first 280 chars); `showScroll` briefing speaks date + first fact
  (120 chars); speech cancels on new dialogue/close. Toggle in Menu → `🗣️ Voice`
  (`#voice-toggle`) or press **V** (like **M** for mute, ignored in inputs).
  Guarded (`'speechSynthesis' in window`, try/catch, never throws, no
  `console.error`) so jsdom (undefined) is a no-op and Chromium with no voices
  stays silent. Reduced-motion independent. WebAudio synth stays the sound
  default (zero bytes, offline). Piper WASM (MIT) is a future offline opt-in
  only — not vendored now (38MB too heavy); Edge-TTS needs internet — rejected.
- **Free art/audio/theology pipeline**: see `assets/ATTRIBUTION.md` — Kenney CC0,
  OpenGameArt CC0-filter, Kenney audio CC0, Pixabay Music, Sonniss GDC,
  Freesound CC0-filter, Incompetech CC-BY (credit line), free.bible/getBible/
  bible-api.com, public-domain creeds (Apostles/Nicene/Chalcedon, Westminster).
  Rule: **build-time vendor into `assets/vendor/` + add to `sw.js` precache +
  `pwa-check`, never runtime CDN**. No binaries vendored now (protects SW v3 +
  precache). Animation stays canvas+CSS (Lottie/Rive rejected).
- **Yea-wins (offline-safe, zero test impact)**:
  - `npm run assets:fetch` (opt-in only, never called by build/validate/smoke):
    `scripts/fetch-free-audio.mjs` documents + best-effort fetches Kenney
    RPG sounds via the OpenGameArt mirror
    (`https://opengameart.org/content/50-rpg-sound-effects`, file
    `RPGsounds_Kenney.zip`) + 2 Pixabay loops (placeholder URLs in script
    comments). All fetches are non-fatal try/catch — offline warns + exits 0.
    Writes to `assets/vendor/` + appends a run log to `assets/ATTRIBUTION.md`.
  - **Generative loops** (zero bytes, offline): `Music` in `js/game.js` keeps
    `update(dt, combat)` with calm/combat crossfade, plus `Music.setMood(
    'calm'|'tense'|'sacred')` — still-waters calm pad (slow sines 174/261Hz),
    war-drums (existing low oscillators, no noise node), and a sacred high
    pad (523Hz, 30s) triggered on trial solve. WebAudio only.
  - **free.bible links** (render-only, offline-safe): codex tab appends
    `<a href="https://free.bible/bible/web/<slug>/<ch>" target="_blank">`
    per title (Garden→genesis/1, Sea→exodus/14, Grace→ephesians/2, full map in
    `codexLink()` in `js/game.js`; fallback `https://free.bible/search?q=`).
    `content.js` untouched so validate stays CONTENT OK; anchors render with
    zero fetch, smoke-safe.
  - **Piper lazy neural voice** (online opt-in): `window.AtlasVoice.tryNeural()`
    dynamic-`import('https://cdn.jsdelivr.net/npm/piper-plus@0.7.0/+esm')`
    only on Menu → `Try neural voice (online)` (`#voice-neural`) click, model
    cached in IndexedDB via the library, falls back to speechSynthesis with a
    toast. Never auto-loads; guarded try/catch, no `console.error`.

## v1.8 — resurrection evidence (apologetics depth)

- New skeptic in the Early Church: **Corinthian Doubter** ("The dead do not rise… give me evidence, not wishes"), same Socratic claim→evidence→yield pattern as Answering Arius.
- Quest **❓ The Oldest Creed**: hear the objection → gather the creed relic → return. Reward codex **He Is Risen Indeed** — 1 Cor 15:3-8 as a creed Paul "received/delivered," early dating (skeptical scholars included), named witnesses (Peter, the Twelve, 500 still living c. AD 55, James, Paul), and the enemy concession of the empty tomb (Matt 28:13). Nuanced, no overclaim.
- Verify: `validate CONTENT OK`, `depth DEPTH TARGET MET` (NPCs 75, codex 32, relics 50), `smoke errs:[]`, and a targeted headless probe confirms accept→gather→return→codex with zero errors.

## v1.9 — 2.5D depth pass

- Split the era backdrop into independent cached layers (sky, cloud, far, mid, near) and drive each at a different speed from the player's position — real parallax depth even though the map fits the screen and never scrolls.
- Added a slow drifting cloud band and ground-contact shadows under the player and NPCs (foes already had them), so actors read as objects in a space rather than decals on a grid.
- Fixed a pre-existing double `atlasFX.frame()` call that rendered the whole backdrop twice per frame. Padded the cached bands so a shifted blit needs no wrap pass. Net perf: calm 33.5 / combat 34.7 fps headless (floor 20); previously 18.8 after the naive change, originally ~54 before the depth pass.
- Verify: `validate CONTENT OK`, `depth DEPTH TARGET MET`, `pwa:check 248 passed`, `perf OK`, `smoke errs:[]`.

## v2.0 — three more skeptics + textured ground

- **Egypt — Skeptical Scribe** + "The Finger of God": the magicians replicate the early plagues until the gnats (Ex 8:18) and concede "the finger of God." Codex states the limit honestly — the text does not claim every plague was publicly undeniable.
- **Wilderness — Weary Traveler** + "Forty Years of Testing": Deut 8:2-4 (humble/test, clothes not worn out) held alongside the unsoftened judgment of Num 14 and 1 Cor 10:1-11. Care inside discipline, not comfort that denies the hard parts.
- **Exile — Babylonian Courtier** + "A Dated Hope": Jer 25:11-12 / 29:10 and the Cyrus decree (Ezra 1, 538 BC), with a candid note on how critical scholarship dates Isa 40-55.
- Procedural per-era ground texture baked into the static layer: tile bevel plus grass/sand-ripple/stone-joint marks. Built once per era, no per-frame cost.
- Added the missing `scripts/probe-quest.cjs` the skill referenced; all three new quests verified `pass:true, errs:[]`.
- Verify: `validate CONTENT OK`, `depth DEPTH TARGET MET`, `pwa:check 248 passed`, `perf OK` (reruns 31.9/36.2 and 33.2/37.2), `smoke errs:[]`.

## v2.1 — skeptic set complete

- **Eden — The Questioner** + "A Gift Before a Command": Gen 2:16-17 gives the gift before the restriction, Gen 3:1 twists it into a question, and Gen 3:15 promises rescue in the same chapter as the fall.
- **Galilee — The Cynic** + "Public Signs": Mark 2:1-12 as a public healing before opponents, tied to the forgiveness claim, with skeptics named in the narratives (Mark 3:22; John 11:47). Codex admits an ancient report cannot be rerun in a lab.
- Every era now has an evidence encounter — Eden, Egypt, Galilee, Wilderness, Exile, Church, Creeds and Reformation (the Pardoner's "What Grace Costs" is the Reformation one, themed 💰 rather than ❓).
- Verify: all gates green; both new quests `pass:true, errs:[]` via `probe-quest.cjs`.

## v2.2 — animated title depth

- Added three CSS-only star layers drifting at different speeds plus a slowly turning celestial sphere behind the title card. Depth on the first screen a visitor sees, with no JS frame cost; respects `prefers-reduced-motion`.
- Verified by screenshot: starfield and sphere visible, card uncluttered, no broken elements. All gates green; perf reruns 32.3/34.5 (the headless gate is noisy — one run dipped to 17.6, the next was 33+).

## v2.3 — ship + polish + depth + perf

- **Shipped:** repo made public, GitHub Pages enabled via API (`build_type: workflow`), deploy job ran and the site serves at `https://neil-down.github.io/atlas-of-ages/` with HTTP 200. Live content verified (all skeptic quest IDs, title starfield, celestial CSS).
- **Sprites:** actors now have tapered shaded robes, highlight/shade sides, collar, hands, feet and a rim-lit hood instead of flat rectangles.
- **Depth:** five new source-grounded codex relics — Image of God (Eden), Passover (Egypt), Sermon on the Mount (Galilee), Lord's Table (Church), Royal Priesthood (Reformation).
- **Perf headroom:** parallax band canvases cropped to their painted vertical slices, so each frame fills ~45% of the previous area per band. No visual change; perf 33.3/36 headless.
- Verify: validate/depth/pwa/perf/smoke all green; screenshot confirms no band gaps or sprite regressions.

## Verify

- `npm run validate` — map/content gate (rectangular maps, known tiles, in-bounds spawns, quest references, relic counts, 4-event trials)
- `npm run smoke` — headless playthrough: title → dialogue → movement → journal → quest accept → trial solve → portal travel, zero console errors (needs the `playwright` package available via NODE_PATH)
- `npm run pwa:check` — dependency-free installability gate: manifest parses + required fields, icons exist with PNG magic, SW precache matches real files, head wiring, self-contained offline page, MIME entries

## Performance

- Pre-rendered static world layers + cached gradients/vignette; live pass draws only animated tiles, actors, particles
- Minimap terrain cached, dots at 5 Hz; adaptive quality sheds load under sustained &lt;45 fps and restores above 55 (see live readout in Menu → Performance)

## v0.7 — deployment baseline + perf fixes

- **PWA/offline**: `manifest.webmanifest` (Atlas, `#141126`, standalone), `sw.js` precaching the app shell (`index.html`, `offline.html`, `css/style.css`, `js/*`), `offline.html` fallback with retry. Registered from `index.html` on window load; fails silently so `npm run serve` and `file://` still boot.
- **GitHub Pages**: `.github/workflows/deploy.yml` (Node 24, `npm run validate` gate, uploads repo root — no build step — via `upload-pages-artifact` + `deploy-pages`). Live URL stays `https://neil-down.github.io/atlas-of-ages/`.
- **Smoke driver hardening** (`scripts/smoke.cjs`): journal is now shut deterministically before the Reformation talks (the old `press J` toggled it open on a fresh boot and blocked `E`), post-scroll wait 600 → 1200 ms (fade is 460 ms), manifest MIME added.
- **Perf bug fixes** (real, minimal):
  - `js/engine.js`: removed a duplicate `drawGround` that silently overrode the static-layer renderer — props (`T/R/H/N/W/A/F/B/P/#`) were never drawn and the static cache never used. Static layers are live again.
  - `js/game.js`: menu FPS ticker `setInterval` moved out of `frame()` — it used to spawn a new interval every frame.

### Smoke anomalies (investigated, both driver artifacts — no quest/travel source bug)

- `traveled:0` after portal scroll-go: not reproduced locally (`traveled:1`, `scrollClosed:true`). The 600 ms wait raced the 460 ms travel fade; widened to 1200 ms. `travel()`/`showScroll`/`closeScroll` wiring is correct.
- `reformQuests:{solas:false,price:false}` + `quests:[]`: reproduced, then proven artifactual — with the journal explicitly shut, talking to Luther/Pardoner yields `{solas:true,price:true}` and `quests:{solas:{active:true},…}` with zero errors. Cause: `interact()` early-returns while the journal is open, so the toggle-open journal swallowed both `E` presses. Quest giver wiring (`giver: luther/seller`, steps) is correct.

## v0.8 — PWA installability + deploy hardening

- **Installable icons**: `icons/icon-192.png` (511 B) + `icons/icon-512.png` (2 KB), generated dependency-free (Node + zlib, no Pillow/canvas — `#141126` + gold `AA` + border, 8-bit truecolor, verified PNG signatures). `manifest.webmanifest` now references the PNG files (`purpose: any`) plus `id: "./"`; the v0.7 SVG data-URIs are retired (Chromium ignores SVG for installability). Manifest parses as JSON.
- **`sw.js` → `atlas-of-ages-v2`**: precache list verified against real files (`./`, `index.html`, `offline.html`, `manifest.webmanifest`, both icons, `css/style.css`, `js/content|engine|game.js`) — all exist. Same navigate-network-first + asset SWR + cached-index/offline fallback; `node --check sw.js` passes.
- **MIME hardening** (`serve.cjs`, `smoke.cjs`, `perf.cjs`): `.webmanifest → application/manifest+json`, `.json → application/json`, `.png → image/png`, `.svg → image/svg+xml`. `perf.cjs` also gained the manifest/json entries it was missing. Static serving unchanged (no build step).
- **Deploy** (`.github/workflows/deploy.yml`): still Node 24 + `npm run validate` gate, uploads repo root, `pages: write / id-token: write`, no build step. Added one optional non-blocking smoke line (`continue-on-error: true`, echoes "skipped" when playwright is absent in the Pages runner).
- **Head-only polish** (`index.html`): `icon` 192 + `apple-touch-icon` links, `mobile-web-app-capable` / `apple-mobile-web-app-capable` + status-bar metas. Touch joystick and Menu → Performance readout already existed — verified, untouched. No game-logic changes.
- **Perf** (headless Chromium, `perf.cjs`): `calm: 44.6, combat: 51.5, errs: []`. Calm sits ~1 fps under the 45 line but combat under particle burst is higher, so there is no load-driven collapse (headless understates real GPUs). Adaptive-quality logic re-checked (`game.js`: EMA + 2 s <45 engages `engine.lowQ`, 5 s >55 restores; `engine.js` sheds dynamic tiles + caps particles 220→120; Menu shows `fps · full/balanced`; `AtlasGame.perf()` exposes `{fps, lowQ}`) — correct, left untouched.
- **Verify**: `npm run validate` → `CONTENT OK`; `npm run smoke` (NODE_PATH → divine-quest modules) → `errs: []`, `traveled: 1`, `reformQuests: {solas: true, price: true}`; `node --check` passes for `sw.js`/`serve`/`smoke`/`perf`; serve returns 200 with correct Content-Type for `/`, `/manifest.webmanifest`, `/sw.js`, `/offline.html`, both icons, `/js/engine.js`.

## v0.9 — PWA polish (maskable icon + self-check)

- **Maskable icon**: `icons/icon-maskable-512.png` (2.7 KB), generated by the new `scripts/generate-icons.cjs` (same dependency-free Node + zlib single-IDAT writer as the v0.8 icons). Full-bleed `#141126` background to the canvas edge; gold ring (outer edge 56 px, ≥ 51 px safe margin) + `AA` emblem (x 178–333, y 208–303) confined to the central 80% safe zone so round/teardrop masks never clip meaningful pixels. Declared in the manifest with `purpose: maskable`; the two `any` icons are untouched (their edge-to-edge gold frame would clip on round masks, which is why they are not reused as maskable).
- **Manifest**: added `lang: en`, `dir: ltr`, `categories: [games, education, entertainment]`; `orientation: landscape` → `any` (the canvas is landscape but the app must not forbid portrait install). `display` stays `standalone`; `theme_color #141126` / `background_color #0b0a1a` still match `index.html` and `offline.html`. No `screenshots` field: the only PNGs in the repo are the icons, and the smoke screenshots land in `os.tmpdir()` (not shippable) — omitted deliberately rather than pointing at nonexistent files.
- **`offline.html`**: retry is now `<button id="retry">` + an inline `addEventListener('click', location.reload)` script (replaces inline `onclick`); still zero external CSS/JS/manifest dependencies, inline styling intact. Headless check: `#retry` present, click → reload with zero console/page errors.
- **`sw.js` → `atlas-of-ages-v3`**: precache gains `./icons/icon-maskable-512.png` (11 URLs total). Navigate-network-first + asset SWR + cached-index/offline fallback unchanged; `node --check sw.js` passes.
- **Head**: `index.html` gains the `sizes="512x512"` icon link (192 + apple-touch-icon already there); theme/meta/capable tags unchanged.
- **MIME**: `serve.cjs` / `smoke.cjs` / `perf.cjs` already served `.webmanifest` + `.png` + `.json` + `.svg` — verified, untouched.
- **`npm run pwa:check`** (`scripts/pwa-check.cjs`, dependency-free, 67 assertions): manifest parses + fields, all three icons exist with PNG magic and matching IHDR sizes, `index.html` wiring + theme match, offline page self-containment, SW v3 + precache reality + strategies, MIME entries — passes.
- **Verify**: `npm run validate` → `CONTENT OK`; `npm run smoke` (NODE_PATH → divine-quest modules) → `errs: []`, `traveled: 1`, `reformQuests: {solas: true, price: true}`; `node --check` passes for `sw.js`; `npm run pwa:check` → `PWA OK` (67 passed, 0 failed); serve returns 200 with correct Content-Type for `/`, `/manifest.webmanifest`, `/sw.js`, `/offline.html`, all three icons, `/js/engine.js`. No game-logic changes.

## v0.10 — fun, not just correct (game feel pass)

- `js/engine.js`: Space → `dashEdge` (was `interactEdge`); `E/Enter` stay interact. New `takeDash()`. No new deps.
- `js/game.js`: sprint (Shift 150→225), dash (130px, 0.35s iframes, 1.1s CD, burst + `dash` whoosh), era 2+ darter/brute variety (0–1 byte-identical), kill rewards 2/3/5 + combo bonus (cap +5), combo streaks (1.6s window, 🔥 x3 toast, reset on damage/timeout, `combatInfo()`), death −5 🕯️ with grace respawn, relic magnet 30+2/combo cap 38, Chronicler intro mentions Shift sprint + Space dash.
- Reduced-motion safe: no new shake; dash uses existing burst/particles only.
- **Verify**: `npm run validate` → `CONTENT OK`; `npm run smoke` (NODE_PATH → divine-quest) → `errs: []`, `traveled: 1`, `reformQuests: {solas: true, price: true}`; `node --check` passes for `js/game.js` + `js/engine.js`. No PWA/deploy changes.

## v1.2 — outside the box: gamepad + haptics + pilgrim codes + original tongue

- Gamepad (built-in API, guarded): left stick/d-pad moves, A interacts, B/RT dashes; composes with keyboard/touch; CI keyboard-only unaffected. Haptics (`navigator.vibrate`, mobile-only no-op desktop): 80 hurt / 20 pickup.
- Pilgrim codes (no server): base64 journey code (era/light/relics/kills/dodges) via Web Share → clipboard → toast; Import via prompt applies light. Menu buttons + `AtlasGame.shareCode()`.
- Words of the journey (`assets/lang/words.js`, precached, sw v5→v6): 8 Hebrew/Greek words with script/translit/gloss/ref/note, rendered in codex tab appendix with free.bible links.
- Verify: `validate CONTENT OK`, `smoke errs:[]`, `pwa-check PWA OK`.
- v1.3 Taskmaster's Shade (egypt charger at 4,1 far from start/pad/relics): `boss:true kind:'charger'` in content, 8HP/55spd/8🕯️ in game; 0.6s white windup locks dir then 0.5s dash at 230px/s wall-safe, no lunge/AoE, iframes dodge.
- Charger draws 1.4x + name plate (same style as slam) with windupMax progress ring; slam boss untouched (12HP/40spd/AoE); kill gives +8🕯️+combo bonus (cap 5) + codex Let My People Go (Ex 5:1, grace-before-law, pastoral).
- Verify v1.3: `validate CONTENT OK`, `smoke errs:[] traveled:1`, `pwa-check PWA OK`, probe shows charger dash >80px locked and slam 12HP.
- v1.4 AAA atmosphere (visual + feel, zero gameplay): dynamic player light (190px warm radial, ±0.02 flicker, static under reduced-motion), era weather drift (egypt sand / eden petals / wilderness embers + exile ash / creeds snow, ≤40 ambient, skipped under reduced-motion), footsteps (`stride1/2` Kenney CC0 19KB, alternate every 0.34s while moving), foe hit squash (0.18s wide-short pop, draw-only, `sw.js` v6→v7 precaches the 2 step OGGs).
- Verify v1.4: `validate CONTENT OK`, `smoke errs:[] moved:true hurt:2`, `pwa-check PWA OK (~160 pass)`, `node --check` clean on touched JS.
- v1.5 boss banners + version hygiene: mini-bosses announce once on first aggro (`Shadow rises` + name, reduced-motion safe); `package.json` 0.1.0 → 1.5.0 to match shipped versions (no behavior change).
- v1.6 source-grounded history + feel: P52/manuscript/Nicaea-318/nails-quote/persecution/billion/gardens/Caleb/Daniel-70/Exodus-framing/Five-Solas/plowboy/press-quote/dozen claims corrected against current scholarship (trials/quests/counts untouched); hit-stop 60/95/120/70ms, knockback 26px + 0.25s hitstun, telegraphs 0.40/0.45/0.55/0.65-0.8, combo window 1.2s (literature-grounded, reduced-motion safe).
- v1.7 perf: pre-scaled 64px glow cache (was 512px-per-particle — combat 15.6→54.7fps headless), zero-alloc lantern light; measured calm 54 / combat 54.7 via perf.cjs.

## v1.1 — real art: Kenney CC0 sprites + UI icons

- Vendored (offline, precached, `sw.js` v4→v5, 29→42 URLs): `glow`/`slash`/`star` 512px sprites (particle-pack) + 10 white UI icons (game-icons), CC0, 209KB.
- Engine `burst()` draws glow sprites additive (arc fallback); relic auras glow-pulse; swing draws slash sprite rotated (arc fallback). All guarded (jsdom → shapes/emoji).
- `pwa-check` 117→~140 asserts (sprite reality 512x512 + icon precache). Verify: `validate CONTENT OK`, `smoke errs:[]`, `pwa-check PWA OK`.

## v1.0 — real assets: Kenney CC0 SFX, Edge-TTS voice, free.bible offline

- Vendored (offline, precached, `sw.js` v3→v4, 11→29 URLs): 8 Kenney/OpenGameArt CC0 OGGs (102KB — click/pickup/codex/swing/hit/quest/portal/wrong), 2 Edge-TTS MP3s (chronicler 107KB RyanNeural, keeper 69KB AriaNeural, free no-key build-time), 8 free.bible WEB chapters (36KB, PD).
- `SFX.play` file-first with synth fallback (guarded, zero console errors); `AtlasVoice.speak(text, mp3)` MP3-first (Chronicler/Keeper) then speechSynthesis.
- `pwa-check` 67→117 asserts (SFX reality + voice/bible precache + ogg/mp3 MIME). Verify: `validate CONTENT OK`, `smoke errs:[]`, `pwa-check 117 pass`.

## Deploy

- Push to `main`/`master` (or Run workflow) → validate → Pages deploy, no build.
- Local PWA check: `npm run serve` → http://localhost:8124 → DevTools Application → Manifest + Service Workers → check `sw.js` active, then Go offline → reload → `offline.html` (navigations fall back to cached `index.html`/`offline.html`).
