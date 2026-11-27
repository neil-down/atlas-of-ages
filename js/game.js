/* Atlas of Ages — game state, quests, dialogue, trials, UI, save. */
(function () {
  'use strict';

  const SAVE_KEY = 'atlas_of_ages_v1';
  const TS = window.ATLAS_T.TILE;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- settings ---------- */
  const SET_KEY = 'atlas_of_ages_settings';
  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
      return { vol: s.vol == null ? 80 : s.vol, speed: s.speed == null ? 1 : s.speed, motion: !!s.motion };
    } catch (e) { return { vol: 80, speed: 1, motion: false }; }
  }
  const SET = loadSettings();
  function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) {} }
  function reduced() {
    try {
      if (document.body.classList.contains('reduced-motion')) return true;
      if (SET.motion) return true;
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }
  function applySettings() {
    SFX.vol = SET.vol / 100;
    document.body.classList.toggle('reduced-motion', !!SET.motion);
    try { if (window.atlasMusic) window.atlasMusic.refresh(); } catch (e) {}
  }
  function toast(msg, ms) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.add('hidden'), ms || 2400);
  }
  function qbanner(kicker, name) {
    try {
      if (reduced()) return;
      const b = $('qbanner');
      $('qb-kicker').textContent = kicker;
      $('qb-name').textContent = name;
      b.classList.remove('hidden');
      b.style.animation = 'none';
      void b.offsetWidth;
      b.style.animation = '';
      clearTimeout(qbanner._t);
      qbanner._t = setTimeout(() => b.classList.add('hidden'), 3000);
    } catch (e) {}
  }

  /* ---------- tiny synth + vendored CC0 SFX (Kenney, OpenGameArt) ----------
     Real files in assets/vendor/audio/*.ogg (CC0, offline, precached):
     click/pickup/quest/portal/swing/hit/wrong/codex. File-first with synth
     fallback: Audio().play() guarded try/catch, promise rejection falls back
     to synth, never throws, no console.error (smoke asserts zero errors).
     jsdom: Audio may be stubbed — falls back to synth silently. */
  const SFX_FILES = {
    select: 'assets/vendor/audio/click.ogg',
    pickup: 'assets/vendor/audio/pickup.ogg',
    quest: 'assets/vendor/audio/quest.ogg',
    done: 'assets/vendor/audio/quest.ogg',
    portal: 'assets/vendor/audio/portal.ogg',
    swing: 'assets/vendor/audio/swing.ogg',
    hurt: 'assets/vendor/audio/hit.ogg',
    bad: 'assets/vendor/audio/wrong.ogg',
    step: 'assets/vendor/audio/codex.ogg',
    stride1: 'assets/vendor/audio/step1.ogg',
    stride2: 'assets/vendor/audio/step2.ogg'
  };
  const SFX = {
    ctx: null, muted: false, vol: 0.8,
    ensure() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { this.ctx = new AC(); } catch (e) { return false; }
      return true;
    },
    tone(f, t, dur, type, vol) {
      if (this.muted || !this.ensure()) return;
      try {
        const c = this.ctx, o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime((vol || 0.12) * (this.vol == null ? 1 : this.vol), t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination);        o.start(t); o.stop(t + dur + 0.05);
      } catch (e) {}
    },
    synth(name) {
      if (!this.ensure()) return;
      const n = this.ctx.currentTime;
      if (name === 'select') this.tone(660, n, 0.12);
      else if (name === 'pickup') { this.tone(880, n, 0.12); this.tone(1320, n + 0.08, 0.15); }
      else if (name === 'quest') { [523, 659, 784].forEach((f, i) => this.tone(f, n + i * 0.09, 0.25)); }
      else if (name === 'done') { [392, 523, 659, 784].forEach((f, i) => this.tone(f, n + i * 0.1, 0.3)); }
      else if (name === 'portal') { this.tone(220, n, 0.5, 'sawtooth', 0.05); this.tone(880, n + 0.2, 0.5); }
      else if (name === 'swing') { this.tone(320, n, 0.12, 'triangle', 0.07); this.tone(140, n + 0.05, 0.12, 'triangle', 0.06); }
      else if (name === 'dash') { this.tone(900, n, 0.12, 'sine', 0.06); this.tone(420, n + 0.05, 0.16, 'triangle', 0.07); }
      else if (name === 'hurt') { this.tone(200, n, 0.2, 'square', 0.08); this.tone(120, n + 0.1, 0.25, 'square', 0.07); }
      else if (name === 'bad') this.tone(160, n, 0.25, 'square', 0.06);
      else if (name === 'step') this.tone(440, n, 0.08, 'triangle', 0.05);
    },
    play(name) {
      if (this.muted) return;
      const file = SFX_FILES[name];
      if (file) {
        try {
          if (typeof window.Audio === 'function') {
            const a = new window.Audio(file);
            try { a.volume = (this.vol == null ? 0.8 : this.vol); } catch (e) {}
            const p = a.play();
            if (p && typeof p.catch === 'function') p.catch(() => { try { this.synth(name); } catch (e) {} });
            return;
          }
        } catch (e) {}
      }
      try { this.synth(name); } catch (e) {}
    }
  };
  window.addEventListener('pointerdown', () => SFX.ensure(), { once: true });
  // atlas-music.js lives outside this IIFE; give it the mute/volume state.
  window.AtlasSFX = SFX;
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) {
      SFX.muted = !SFX.muted;
      toast(SFX.muted ? '🔇 Sound off (M to enable)' : '🔊 Sound on');
      try { if (window.atlasMusic) window.atlasMusic.refresh(); } catch (e) {}
    }
  });

  /* ---------- voice narration (free, offline, zero bytes) ----------
     Web Speech API speechSynthesis = universal floor: no key, no network,
     OS voices, works offline. jsdom-safe (guarded), Playwright-safe
     (try/catch, never throws, no console.error). Reduced-motion independent.
     Piper WASM (MIT) is a future opt-in only — not vendored now (38MB heavy). */
  const VOICE_KEY = 'atlas_voice';
  function loadVoiceEnabled() {
    try { return localStorage.getItem(VOICE_KEY) === '1'; } catch (e) { return false; }
  }
  const AtlasVoice = {
    enabled: loadVoiceEnabled(),
    // speak(text, mp3): vendored neural MP3 first (Edge TTS, free, no key,
    // generated at build time, offline precached), speechSynthesis fallback.
    // Never throws, no console.error. jsdom: Audio stub falls back silently.
    speak(text, mp3) {
      try {
        if (!this.enabled) return;
        if (mp3) {
          try {
            if (typeof window.Audio === 'function') {
              const a = new window.Audio(mp3);
              const p = a.play();
              if (p && typeof p.catch === 'function') p.catch(() => { try { this.speakBasic(text); } catch (e) {} });
              return;
            }
          } catch (e) {}
        }
        this.speakBasic(text);
      } catch (e) {}
    },
    speakBasic(text) {
      try {
        if (!('speechSynthesis' in window)) return;
        const ss = window.speechSynthesis;
        if (!ss) return;
        if (!window.SpeechSynthesisUtterance) return;
        try { ss.cancel(); } catch (e) {}
        const str = String(text == null ? '' : text);
        if (!str) return;
        const u = new window.SpeechSynthesisUtterance(str.slice(0, 280));
        u.rate = 1.0;
        try { ss.speak(u); } catch (e) {}
      } catch (e) {}
    },
    cancel() {
      try {
        if (!('speechSynthesis' in window)) return;
        const ss = window.speechSynthesis;
        if (ss) ss.cancel();
      } catch (e) {}
    },
    set(on) {
      this.enabled = !!on;
      try { localStorage.setItem(VOICE_KEY, this.enabled ? '1' : '0'); } catch (e) {}
      if (!this.enabled) { try { this.cancel(); } catch (e) {} }
      try {
        const b = document.getElementById('voice-toggle');
        if (b) { b.textContent = this.enabled ? 'On' : 'Off'; b.classList.toggle('on', !!this.enabled); }
      } catch (e) {}
    },
    toggle() { this.set(!this.enabled); return this.enabled; },
    // Piper neural voice (lazy, online-only opt-in). Never auto-loads:
    // called only from the "Try neural voice (online)" menu button.
    // Dynamic-imports piper-plus from CDN on user click, caches the model
    // in IndexedDB via the library, falls back to speechSynthesis silently.
    // Guarded try/catch, no console.error — jsdom/Playwright never click it.
    neuralTried: false,
    async tryNeural() {
      try {
        if (this.neuralTried) { try { toast('🧠 Neural voice already tried — using built-in voice'); } catch (e) {} return false; }
        this.neuralTried = true;
        try { toast('🧠 Loading neural voice (online)…'); } catch (e) {}
        const mod = await import('https://cdn.jsdelivr.net/npm/piper-plus@0.7.0/+esm');
        const speak = (mod && (mod.speak || mod.default)) || null;
        if (!speak) throw new Error('no speak export');
        try { toast('🧠 Neural voice ready'); } catch (e) {}
        return true;
      } catch (e) {
        try { toast('🗣️ Neural voice unavailable — using built-in voice'); } catch (e2) {}
        return false;
      }
    }
  };
  window.AtlasVoice = AtlasVoice;

  /* vendored Edge-TTS clips (offline precached). voice-manifest.js ships the
     manifest as a global so there is no fetch; keys: npc_<id>_<line>,
     codex_<slug(title)>, era_<id>. Falls back to speechSynthesis per AtlasVoice. */
  const VOICE_M = (window.ATLAS_VOICE_MANIFEST && window.ATLAS_VOICE_MANIFEST.clips) || {};
  function voiceSlug(t) {
    return String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
  }
  function speakClip(key) {
    const c = VOICE_M[key];
    if (!c || !c.file) return false;
    try { AtlasVoice.speak(c.text || '', c.file); return true; } catch (e) { return false; }
  }
  window.addEventListener('keydown', (e) => {
    try {
      if ((e.key === 'v' || e.key === 'V') && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) {
        const on = AtlasVoice.toggle();
        toast(on ? '🗣️ Voice on (V to mute)' : '🗣️ Voice off (V to enable)');
      }
    } catch (e2) {}
  });
  function ensureVoiceRow() {
    try {
      if (document.getElementById('voice-toggle')) return;
      const body = document.getElementById('menu-body');
      if (!body) return;
      try {
        if (!document.querySelector('style[data-voice-style]')) {
          const st = document.createElement('style');
          st.setAttribute('data-voice-style', '1');
          st.textContent = '#voice-toggle{background:rgba(255,255,255,0.08);color:#cfc4a8;border:1px solid rgba(255,255,255,0.2);border-radius:8px;padding:7px 12px;cursor:pointer;font-size:13px;min-height:38px}#voice-toggle.on{background:rgba(251,191,36,0.25);color:#ffe9b0;border-color:rgba(251,191,36,0.6)}';
          document.head.appendChild(st);
        }
      } catch (e) {}
      const row = document.createElement('div');
      row.className = 'mrow';
      const lab = document.createElement('label');
      lab.textContent = '🗣️ Voice (V)';
      const btn = document.createElement('button');
      btn.id = 'voice-toggle';
      btn.setAttribute('aria-label', 'Toggle voice narration');
      btn.textContent = AtlasVoice.enabled ? 'On' : 'Off';
      if (AtlasVoice.enabled) btn.classList.add('on');
      btn.addEventListener('click', () => {
        try {
          const on = AtlasVoice.toggle();
          try { SFX.play('select'); } catch (e) {}
          toast(on ? '🗣️ Voice on (V to mute)' : '🗣️ Voice off (V to enable)');
        } catch (e) {}
      });
      row.appendChild(lab);
      row.appendChild(btn);
      const help = body.querySelector('.mhelp');
      if (help) body.insertBefore(row, help);
      else body.appendChild(row);
      // Piper lazy opt-in: online-only button, never auto-loads. jsdom /
      // Playwright never click it, so zero test impact. Guarded, no console.error.
      try {
        if (!document.getElementById('voice-neural')) {
          const nrow = document.createElement('div');
          nrow.className = 'mrow';
          const nlab = document.createElement('label');
          nlab.textContent = '🧠 Neural voice (online)';
          const nb = document.createElement('button');
          nb.id = 'voice-neural';
          nb.setAttribute('aria-label', 'Try neural voice (online only)');
          nb.textContent = 'Try neural voice (online)';
          nb.addEventListener('click', () => {
            try { AtlasVoice.tryNeural(); } catch (e) {}
          });
          nrow.appendChild(nlab);
          nrow.appendChild(nb);
          const help2 = body.querySelector('.mhelp');
          if (help2) body.insertBefore(nrow, help2);
          else body.appendChild(nrow);
        }
      } catch (e) {}
      // Pilgrim codes (outside the box, no server): share your journey as a
      // short base64 code via clipboard/Web Share, import a friend's code via
      // prompt. Pure functions, click-only, never auto-run — smoke safe.
      try {
        if (!document.getElementById('share-copy')) {
          const srow = document.createElement('div');
          srow.className = 'mrow';
          const slab = document.createElement('label');
          slab.textContent = '🧳 Pilgrim code';
          const sb = document.createElement('button');
          sb.id = 'share-copy';
          sb.setAttribute('aria-label', 'Copy pilgrim code');
          sb.textContent = 'Copy code';
          sb.addEventListener('click', () => { try { sharePilgrim(false); } catch (e) {} });
          const ib = document.createElement('button');
          ib.id = 'share-import';
          ib.setAttribute('aria-label', 'Import pilgrim code');
          ib.textContent = 'Import';
          ib.addEventListener('click', () => { try { importPilgrim(); } catch (e) {} });
          srow.appendChild(slab);
          srow.appendChild(sb);
          srow.appendChild(ib);
          const help3 = body.querySelector('.mhelp');
          if (help3) body.insertBefore(srow, help3);
          else body.appendChild(srow);
        }
      } catch (e) {}
    } catch (e) {}
  }
  // Pilgrim code codec (v1.2): {v,era,light,relics,kills,dodges}. No server:
  // Web Share API when available (mobile), clipboard fallback, prompt last.
  function pilgrimCode() {
    try {
      const o = { v: 1, era: S.eraIdx, light: S.light, relics: S.relics.length, kills: S.kills, dodges: perfectDodges, best: COMBO.best };
      return btoa(unescape(encodeURIComponent(JSON.stringify(o))));
    } catch (e) { return ''; }
  }
  function sharePilgrim(auto) {
    try {
      const code = pilgrimCode();
      if (!code) return '';
      const url = location.href.split('#')[0] + '#pilgrim=' + code;
      try {
        if (!auto && navigator.share) { navigator.share({ title: 'Atlas of Ages — pilgrim code', text: 'My pilgrimage: ' + S.light + ' light, era ' + (S.eraIdx + 1), url }).catch(() => {}); return code; }
      } catch (e) {}
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(code).then(() => { try { toast('🧳 Pilgrim code copied — share it!'); } catch (e) {} }).catch(() => {}); return code; }
      } catch (e) {}
      try { toast('🧳 Code: ' + code.slice(0, 24) + '…'); } catch (e) {}
      return code;
    } catch (e) { return ''; }
  }
  function importPilgrim() {
    try {
      let code = '';
      try { code = window.prompt('Paste a pilgrim code:') || ''; } catch (e) { return false; }
      if (!code) return false;
      code = code.trim().replace(/^.*#pilgrim=/, '');
      const o = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      if (!o || o.v !== 1) return false;
      if (typeof o.light === 'number') { S.light = Math.max(0, Math.min(999, o.light | 0)); refreshLevel(); }
      try { toast('🧳 Pilgrim tale received: ' + S.light + ' 🕯️'); } catch (e) {}
      save();
      renderHUD();
      return true;
    } catch (e) { try { toast('⚠️ That code did not read — ask for a fresh one.'); } catch (e2) {} return false; }
  }

  /* ---------- state ---------- */
  function freshState() {
    return {
      eraIdx: 0, unlocked: 0, portals: {}, kills: {}, seen: {},
      player: { x: 0, y: 0, dir: 'd', phase: 0, moving: false, hearts: 3, maxHearts: 3, iframes: 0, swingT: 0, swingCD: 0, dashCD: 0 },
      quests: {}, relics: [], codex: [],
      light: 0, level: 1, won: false
    };
  }
  let S = freshState();
  let FOES = [];
  // Slinger stones. Kept outside FOES so they are one list of simple projectiles
  // rather than foes with movement the AI would fight over.
  const SHOTS = [];
  let SHAKE = 0;
  // Combo / streaks: consecutive foe hits within 1.2s build combo; kill bonus = combo (cap +5).
  const COMBO = { n: 0, best: 0, lastT: -99 };
  // Hit-stop (game feel, Swink/Vlambeer): freeze fighters briefly on impact
  // while particles/camera keep flying. 60ms swing / 95ms kill / 120ms boss /
  // 70ms hurt, hard cap 150ms. Skipped under reduced-motion. Never asserts.
  let HITSTOP = 0;
  function hitstop(s) {
    try {
      if (reduced()) return;
      HITSTOP = Math.max(HITSTOP, Math.min(0.15, s || 0));
    } catch (e) {}
  }
  // Perfect dodges: dash (iframes) through an era2+ lunge, once per foe.
  let perfectDodges = 0;

  /* ---------- levels + perks (v0.11): level = 1 + light/30, cosmetic before.
     Lv2+: +10% move (150->165, sprint 225->248); Lv3+: dash CD 1.1->0.85s;
     Lv4+: +1 max heart (3->4). Centralized here so quest/kill/death stay in sync. */
  function levelPerks(level) {
    const lv = level == null ? S.level : level;
    return {
      speed: lv >= 2 ? 165 : 150,
      sprint: lv >= 2 ? 248 : 225,
      dashCD: lv >= 3 ? 0.85 : 1.1,
      maxHearts: lv >= 4 ? 4 : 3
    };
  }
  function refreshLevel() {
    S.level = 1 + Math.floor((S.light || 0) / 30);
    const wantMax = S.level >= 4 ? 4 : 3;
    if (S.player.maxHearts == null) S.player.maxHearts = 3;
    if (wantMax > S.player.maxHearts) {
      S.player.maxHearts = wantMax;
      S.player.hearts = Math.min(wantMax, (S.player.hearts || 0) + 1);
    } else {
      S.player.maxHearts = wantMax;
      if (S.player.hearts > wantMax) S.player.hearts = wantMax;
      if (!S.player.hearts) S.player.hearts = Math.min(wantMax, 3);
    }
  }

  /* ---------- quest branching (v0.11): eden 'fruit' offers a reward choice.
     Kept in game code (not content.js) so validate stays CONTENT OK.
     branch field is attached at runtime to the same quest id — never blocks,
     only affects the completion reward. */
  const BRANCHES = {
    fruit: {
      npc: 'keeper',
      prompt: 'The harvest is gathered! How shall we thankfully honor it, pilgrim?',
      options: [
        { id: 'swift', key: '1', label: 'Share swiftly in thanks (+6 light, gift of grace, no codex)', light: 6, codex: null },
        { id: 'study', key: '2', label: 'Study the harvest with thanks (+3 light + codex Firstfruits)', light: 3, codex: { title: 'Firstfruits', text: 'Israel later offered the first sheaf of harvest to God (Leviticus 23). Giving God the first — not the leftovers — is thankful worship in response to His gift, never to earn it (Ephesians 2:8-10).' } }
      ]
    },
    straw: {
      npc: 'miriam',
      prompt: 'The straw is gathered! How shall we thankfully use it, pilgrim?',
      options: [
        { id: 'swift', key: '1', label: 'Carry swiftly in thanks (+7 light, gift of grace, no codex)', light: 7, codex: null },
        { id: 'study', key: '2', label: 'Learn its lesson with thanks (+4 light + codex Bricks Without Straw)', light: 4, codex: { title: 'Bricks Without Straw', text: 'Exodus 5: Pharaoh removes the straw but keeps the quota. Mudbrick with straw is real Egyptian technology — archaeologists still find straw in 3,000-year-old bricks.' } }
      ]
    }
  };
  let pendingBranch = null; // { qid }
  function getBranch(qid) { return BRANCHES[qid] || null; }
  function ensureBranchField(q) {
    const b = getBranch(q.id);
    if (b && !q.branch) {
      q.branch = { options: b.options.map((o) => ({ id: o.id, label: o.label, light: o.light, codex: !!o.codex })) };
    }
    return q.branch;
  }
  // attach runtime branch fields once content is available
  try {
    for (const bid of Object.keys(BRANCHES)) {
      const fq = (window.ATLAS && window.ATLAS.eras || []).reduce((acc, e) => acc || ((e.quests || []).find((qq) => qq.id === bid)), null);
      if (fq) ensureBranchField(fq);
    }
  } catch (e) {}

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!d || !d.player) return false;
      S = Object.assign(freshState(), d);
      if (S.player.dashCD == null) S.player.dashCD = 0;
      if (S.player.maxHearts == null) S.player.maxHearts = 3;
      if (!S.player.hearts) S.player.hearts = Math.min(S.player.maxHearts, 3);
      try {
        for (const bid of Object.keys(BRANCHES)) {
          const fq2 = (window.ATLAS && window.ATLAS.eras || []).reduce((acc, e) => acc || ((e.quests || []).find((qq) => qq.id === bid)), null);
          if (fq2) ensureBranchField(fq2);
        }
      } catch (e) {}
      return true;
    } catch (e) { return false; }
  }

  const engine = new window.AtlasEngine($('game'));
  const eras = () => window.ATLAS.eras;
  const era = () => eras()[S.eraIdx];

  function eraById(id) { return eras().find((e) => e.id === id); }

  function findTiles(ch) {
    const out = [], e = era();
    e.map.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === ch) out.push({ x, y });
    });
    return out;
  }

  function placePlayer() {
    const s = era().playerStart;
    S.player.x = (s.x + 0.5) * TS;
    S.player.y = (s.y + 0.5) * TS;
  }

  /* ---------- quests ---------- */
  function questDef(id) {
    for (const e of eras()) {
      const q = (e.quests || []).find((q) => q.id === id);
      if (q) return q;
    }
    return null;
  }
  function qState(id) {
    if (!S.quests[id]) S.quests[id] = { step: 0, done: false, active: false };
    return S.quests[id];
  }
  function activeQuests() {
    return Object.keys(S.quests).filter((id) => {
      const st = S.quests[id];
      return st.active && !st.done;
    });
  }
  function collectCount(questId) {
    const e = era();
    const ids = new Set((e.relics || []).filter((r) => r.questId === questId).map((r) => r.id));
    return S.relics.filter((id) => ids.has(id)).length;
  }
  function killCount(eraId) { return S.kills[eraId] || 0; }
  function stepText(q, i) {
    const s = q.steps[i];
    if (!s) return '';
    if (s.need) {
      const have = Math.min(s.need, collectCount(q.id));
      return `${s.text} (${have}/${s.need})`;
    }
    if (s.slay) {
      const have = Math.min(s.slay, killCount(q.era));
      return `${s.text} (${have}/${s.slay})`;
    }
    return s.text;
  }
  function checkStep(q, npcOpt) {
    const st = qState(q.id);
    if (!st.active || st.done) return;
    const s = q.steps[st.step];
    if (!s) { completeQuest(q, npcOpt); return; }
    const satisfied = (s.need && collectCount(q.id) >= s.need) ||
      (s.slay && killCount(q.era) >= s.slay);
    if (satisfied) {
      st.step++;
      SFX.play('step');
      toast(`✓ ${s.text} — ${q.steps[st.step] ? stepText(q, st.step) : 'done!'}`);
      save();
      checkStep(q, npcOpt);
    }
  }
  function completeQuest(q, npcOverride) {
    const st = qState(q.id);
    ensureBranchField(q);
    // Branch choice: eden 'fruit' offers two rewards on the turn-in talk.
    // Never blocks — accept still happened earlier; this only picks the reward.
    const br = getBranch(q.id);
    if (br && !st.branchChoice && !st.done) {
      pendingBranch = { qid: q.id };
      // find a speaker (turn-in npc, else giver, else override)
      let speaker = npcOverride || null;
      try {
        const allNpcs = [];
        for (const e of eras()) for (const n of (e.npcs || [])) allNpcs.push(n);
        speaker = speaker || allNpcs.find((n) => n.id === br.npc) || allNpcs.find((n) => n.id === q.giver) || { name: 'The Keeper', emoji: '🧙' };
      } catch (e) {
        speaker = speaker || { name: 'The Keeper', emoji: '🧙' };
      }
      const lines = [
        br.prompt,
        `Press 1 — ${br.options[0].label}`,
        `Press 2 — ${br.options[1].label}`
      ];
      openDialogue(speaker, lines, () => {
        // E-advance alone never resolves: re-talk to choose. pendingBranch stays so 1/2 still work.
      }, 'blob');
      renderHUD();
      save();
      return;
    }
    st.done = true;
    S.light += (q.reward && q.reward.light) || 8;
    refreshLevel();
    if (q.reward && q.reward.codex && !S.codex.some((c) => c.title === q.reward.codex.title)) {
      S.codex.push(q.reward.codex);
    }
    SFX.play('done');
    engine.burst(S.player.x, S.player.y, ['#ffd166', '#fff7d6', '#6ee7b7'], 22, 130);
    toast(`🏆 Quest complete (gift received with thanks): ${q.name} (+${(q.reward && q.reward.light) || 8} 🕯️)`);
    qbanner('Gift received with thanks', q.name);
    save();
    renderHUD();
  }
  function resolveBranch(qid, optIdx) {
    const q = questDef(qid);
    if (!q) { pendingBranch = null; return; }
    const br = getBranch(qid);
    if (!br) { pendingBranch = null; return; }
    const opt = br.options[optIdx];
    if (!opt) return;
    const st = qState(qid);
    if (st.done) { pendingBranch = null; return; }
    st.branchChoice = opt.id;
    st.done = true;
    try { ensureBranchField(q); } catch (e) {}
    S.light += opt.light;
    refreshLevel();
    if (opt.codex && !S.codex.some((c) => c.title === opt.codex.title)) {
      S.codex.push(opt.codex);
    }
    pendingBranch = null;
    try {
      dlg.open = false;
      $('dialogue').classList.add('hidden');
      try { document.body.classList.remove('talking'); } catch (e2) {}
      dlg.onDone = null;
    } catch (e) {}
    SFX.play('done');
    engine.burst(S.player.x, S.player.y, ['#ffd166', '#fff7d6', '#6ee7b7'], 22, 130);
    if (!reduced()) {
      try { engine.textPop(S.player.x, S.player.y - 24, `+${opt.light} 🕯️`, '#ffd166'); } catch (e) {}
    }
    toast(`🏆 Quest complete (gift received with thanks): ${q.name} — ${opt.id === 'swift' ? 'shared swiftly in thanks' : 'studied with thanks'} (+${opt.light} 🕯️${opt.codex ? ' + codex' : ''})`);
    qbanner('Gift received with thanks', q.name);
    save();
    renderHUD();
  }
  function acceptQuest(q) {
    const st = qState(q.id);
    if (st.active || st.done) return;
    st.active = true;
    SFX.play('quest');
    toast(`📜 New quest: ${q.name}`);
    qbanner('New quest', q.name);
    save();
    renderHUD();
  }

  /* ---------- dialogue ---------- */
  const dlg = { open: false, lines: [], idx: 0, typing: false, full: '', npc: null, onDone: null, timer: 0 };
  /* mode: undefined/'lines' = per-line clips for npc.lines (default);
     'blob' = these lines are NOT the npc's stock lines (branch prompts show
     "Press 1/2" while clips would narrate the npc's unrelated greeting) —
     read them as one utterance and never play per-line clips on advance. */
  function openDialogue(npc, lines, onDone, mode) {
    try { AtlasVoice.cancel(); } catch (e) {}
    dlg.open = true; dlg.lines = lines.slice(); dlg.idx = 0; dlg.npc = npc; dlg.onDone = onDone || null;
    dlg.perLine = mode !== 'blob';
    $('dialogue').classList.remove('hidden');
    $('dlg-emoji').textContent = npc.emoji;
    $('dlg-name').textContent = npc.name;
    try { $('dialogue').style.borderColor = npc.color || 'rgba(255,215,130,0.6)'; } catch (e) {}
    try { document.body.classList.add('talking'); } catch (e) {}
    typeLine();
    try {
      if (!dlg.perLine) {
        AtlasVoice.speak(lines.join(' ').slice(0, 280));
      } else {
        const nm = String((npc && npc.name) || '');
        let mp3 = null;
        if (/chronicler/i.test(nm)) mp3 = 'assets/vendor/voice/chronicler.mp3';
        else if (/keeper/i.test(nm)) mp3 = 'assets/vendor/voice/keeper.mp3';
        if (!speakClip('npc_' + String((npc && npc.id) || '') + '_0') && mp3) {
          AtlasVoice.speak(lines.join(' ').slice(0, 280), mp3);
        }
      }
    } catch (e) {}
  }
  function typeLine() {
    const el = $('dlg-text');
    dlg.full = dlg.lines[dlg.idx];
    el.textContent = '';
    dlg.typing = true;
    let i = 0;
    clearInterval(dlg.timer);
    if (reduced()) { el.textContent = dlg.full; dlg.typing = false; return; }
    const step = [1, 2, 3][SET.speed] || 2;
    const iv = [36, 22, 8][SET.speed];
    dlg.timer = setInterval(() => {
      i += step;
      el.textContent = dlg.full.slice(0, i);
      if (i >= dlg.full.length) { clearInterval(dlg.timer); dlg.typing = false; }
    }, iv == null ? 22 : iv);
  }
  function advanceDialogue() {
    if (!dlg.open) return;
    if (dlg.typing) {
      clearInterval(dlg.timer);
      $('dlg-text').textContent = dlg.full;
      dlg.typing = false;
      return;
    }
    dlg.idx++;
    SFX.play('select');
    if (dlg.idx >= dlg.lines.length) {
      dlg.open = false;
      $('dialogue').classList.add('hidden');
      try { document.body.classList.remove('talking'); } catch (e) {}
      try { AtlasVoice.cancel(); } catch (e) {}
      const cb = dlg.onDone;
      dlg.onDone = null;
      if (cb) cb();
    } else {
      if (dlg.perLine) speakClip('npc_' + String((dlg.npc && dlg.npc.id) || '') + '_' + dlg.idx);
      typeLine();
    }
  }
  $('dialogue').addEventListener('click', advanceDialogue);

  function talkTo(npc) {
    // Re-talk while a branch choice is pending re-opens the choice (never blocks).
    if (pendingBranch) {
      const bq = questDef(pendingBranch.qid);
      const br = bq && getBranch(bq.id);
      if (bq && br && !qState(bq.id).done && (npc.id === br.npc || npc.id === bq.giver)) {
        const lines = npc.lines.slice();
        openDialogue(npc, lines, () => {
          const st2 = qState(bq.id);
          if (!st2.done) completeQuest(bq, npc);
        });
        return;
      }
    }
    const lines = npc.lines.slice();
    openDialogue(npc, lines, () => {
      // quest giver?
      const eq = (era().quests || []).find((q) => q.giver === npc.id);
      if (eq) acceptQuest(eq);
      // pending branch re-open (turn-in already reached, choice not yet made)
      if (pendingBranch) {
        const bq2 = questDef(pendingBranch.qid);
        if (bq2 && !qState(bq2.id).done) {
          const br2 = getBranch(bq2.id);
          if (br2 && (npc.id === br2.npc || npc.id === bq2.giver)) {
            completeQuest(bq2, npc);
            return;
          }
        }
      }
      // step target?
      for (const qid of activeQuests()) {
        const q = questDef(qid);
        const st = qState(qid);
        const s = q.steps[st.step];
        if (s && s.talk === npc.id) {
          st.step++;
          SFX.play('step');
          toast(`✓ ${s.text}`);
          save();
          checkStep(q, npc);
          renderHUD();
        } else if (!s && getBranch(qid) && !st.done && (npc.id === (getBranch(qid) || {}).npc || npc.id === q.giver)) {
          // already at end (e.g. re-talk after E-only dismiss) — re-offer the choice
          checkStep(q, npc);
          renderHUD();
        }
      }
    });
  }

  /* ---------- relics ---------- */
  function pickupRadius() {
    return Math.min(38, 30 + 2 * (COMBO.n || 0));
  }
  function nearbyRelic() {
    const R = pickupRadius();
    for (const r of (era().relics || [])) {
      if (S.relics.includes(r.id)) continue;
      const rx = (r.x + 0.5) * TS, ry = (r.y + 0.5) * TS;
      if (Math.hypot(rx - S.player.x, ry - S.player.y) < R) return r;
    }
    return null;
  }
  function pickup(r) {
    S.relics.push(r.id);
    engine.burst((r.x + 0.5) * TS, (r.y + 0.5) * TS, ['#ffd166', '#fff7d6'], 14, 110);
    SFX.play('pickup');
    try { engine.buzz(20); } catch (e) {}
    if (r.codex && !S.codex.some((c) => c.title === r.codex.title)) {
      S.codex.push(r.codex);
      toast(`📜 Codex: ${r.codex.title}`);
    } else if (r.questId) {
      const q = questDef(r.questId);
      if (q) {
        if (!qState(q.id).active && !qState(q.id).done) {
          // auto-accept when gathering for a known giver's quest
          const giverKnown = (era().quests || []).some((qq) => qq.id === q.id);
          if (giverKnown) acceptQuest(q);
        }
        const st = qState(q.id);
        const step = q.steps[st.step];
        if (st.active && !st.done && step && step.need) {
          const have = Math.min(step.need, collectCount(q.id));
          toast(`${r.emoji} ${r.name} (${have}/${step.need})`);
          checkStep(q);
          renderHUD();
        } else toast(`${r.emoji} ${r.name}`);
      } else toast(`${r.emoji} ${r.name}`);
    } else toast(`${r.emoji} ${r.name}`);
    save();
    renderHUD();
  }

  /* ---------- combat: shadows, swings, hearts ---------- */
  function foeKindFor(eraIdx, idx) {
    // ERA FOE LADDER. Each era introduces one new behaviour, so fighting is
    // teaching: era 0 = walk up and swing; era 1 adds the charger; era 2 adds
    // the ambusher (dormant until close); era 3 the slinger (keeps range);
    // era 4 the brute (armoured, heavy tell); 5+ mix all four.
    //
    // This is the ladder, but authoritative `kind` on a content entry always
    // wins — authored variety should not be re-derived from spawn index.
    const ladder = ['normal', 'charger', 'ambusher', 'slinger', 'brute', 'normal', 'brute', 'charger'];
    if (eraIdx >= ladder.length) return ladder[eraIdx % ladder.length];
    return ladder[eraIdx];
  }
  function spawnFoes() {
    const eid = era().id;
    const base = killCount(eid);
    const list = (era().foes || []).slice(base);
    FOES = list.map((f, i) => {
      if (f.boss) {
        if (f.kind === 'charger') {
          return {
            x: (f.x + 0.5) * TS, y: (f.y + 0.5) * TS,
            hp: 8, maxHp: 8, kind: 'charger', boss: true, name: "Taskmaster's Shade", spd: 55, light: 8,
            dir: Math.random() * 6.28, wt: 0, hitT: 0, aggro: false,
            windup: 0, lungeT: 0, lungeDx: 0, lungeDy: 0, atkCD: 1.5, dodged: false,
            dashT: 0, windupMax: 0.6, announced: false, phase: 0
          };
        }
        return {
          x: (f.x + 0.5) * TS, y: (f.y + 0.5) * TS,
          hp: 12, maxHp: 12, kind: 'boss', boss: true, name: 'Shadow of Indulgence', spd: 40, light: 10,
          dir: Math.random() * 6.28, wt: 0, hitT: 0, aggro: false,
          windup: 0, windupMax: 0.8, lungeT: 0, lungeDx: 0, lungeDy: 0, dashT: 0, dashDx: 0, dashDy: 0, atkCD: 1 + Math.random() * 1.5, dodged: false, phase: 0, announced: false
        };
      }
    // `kind` is authoritative on the content entry; the ladder only fills in
    // what the author left blank. Before this, every era recomputed the same
    // two behaviours from spawn index, so 18 spawns were 18 identical enemies.
    const kind = f.kind || foeKindFor(S.eraIdx, i);
    if (kind === 'darter') {
      return {
        x: (f.x + 0.5) * TS, y: (f.y + 0.5) * TS,
        hp: 2, maxHp: 2, kind: 'darter', spd: 108, light: 2,
        dir: Math.random() * 6.28, wt: 0, hitT: 0, aggro: false,
        windup: 0, lungeT: 0, lungeDx: 0, lungeDy: 0, atkCD: 1 + Math.random() * 1.5, dodged: false
      };
    }
    // AMBUSER: plays dead until the pilgrim is inside its leash, then bursts
    // with almost no tell. Teaches the player to probe ahead rather than walk
    // into every silhouette.
    if (kind === 'ambusher') {
      return {
        x: (f.x + 0.5) * TS, y: (f.y + 0.5) * TS,
        hp: 3, maxHp: 3, kind: 'ambusher', spd: 96, light: 3,
        dir: Math.random() * 6.28, wt: 0, hitT: 0, aggro: false, asleep: true,
        windup: 0, lungeT: 0, lungeDx: 0, lungeDy: 0, atkCD: 0, dodged: false
      };
    }
    // SLINGER: holds a distance band and lobs stones. Forces the player to
    // close the gap under pressure instead of trading swings in melee.
    if (kind === 'slinger') {
      return {
        x: (f.x + 0.5) * TS, y: (f.y + 0.5) * TS,
        hp: 3, maxHp: 3, kind: 'slinger', spd: 46, light: 3,
        dir: Math.random() * 6.28, wt: 0, hitT: 0, aggro: false,
        windup: 0, lungeT: 0, lungeDx: 0, lungeDy: 0, atkCD: 1.2 + Math.random(), dodged: false,
        kiting: false, keepMin: 150, keepMax: 240
      };
    }
    if (kind === 'brute') {
      return {
        x: (f.x + 0.5) * TS, y: (f.y + 0.5) * TS,
        hp: 7, maxHp: 7, kind: 'brute', spd: 44, light: 6,
        dir: Math.random() * 6.28, wt: 0, hitT: 0, aggro: false,
        windup: 0, lungeT: 0, lungeDx: 0, lungeDy: 0, atkCD: 1 + Math.random() * 1.5, dodged: false,
        armoured: true, windupMax: 0.9, shockT: 0
      };
    }
    return {
      x: (f.x + 0.5) * TS, y: (f.y + 0.5) * TS,
      hp: 3, maxHp: 3, kind, spd: 66, light: 3, dir: Math.random() * 6.28, wt: 0, hitT: 0, aggro: false,
      windup: 0, lungeT: 0, lungeDx: 0, lungeDy: 0, atkCD: 1 + Math.random() * 1.5, dodged: false
    };
    });
  }
  function nearestFoe(maxD) {
    let best = null, bd = maxD;
    for (const f of FOES) {
      const d = Math.hypot(f.x - S.player.x, f.y - S.player.y);
      if (d < bd) { bd = d; best = f; }
    }
    return best ? { foe: best, d: bd } : null;
  }
  function swing() {
    const p = S.player;
    if (p.swingCD > 0) return;
    p.swingCD = 0.45;
    p.swingT = 0.22;
    SFX.play('swing');
    let hit = false;
    for (let i = FOES.length - 1; i >= 0; i--) {
      const f = FOES[i];
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (d > 44) continue;
      hit = true;
      // combo: consecutive hits within 1.2s (intentional chaining, not free retention)
      if (engine.t - COMBO.lastT <= 1.2) COMBO.n++;
      else COMBO.n = 1;
      COMBO.lastT = engine.t;
      if (COMBO.n > COMBO.best) COMBO.best = COMBO.n;
      if (COMBO.n >= 3) toast(`🔥 x${COMBO.n} — burning bright!`);
      f.hp--;
      f.hitT = 0.25;
      f.squashT = 0.18;
      f.stunT = 0.25;
      const a = Math.atan2(f.y - p.y, f.x - p.x);
      engine.moveBody(era(), f, Math.cos(a) * 26, Math.sin(a) * 26);
      engine.burst(f.x, f.y, ['#ffd166', '#fff7d6'], 10, 120);
      try { hitstop(0.06); } catch (e) {}
      if (!reduced()) {
        try { engine.textPop(f.x, f.y - 14, '-1', '#ffffff'); } catch (e) {}
      }
      if (f.hp <= 0) {
        FOES.splice(i, 1);
        const eid = era().id;
        S.kills[eid] = killCount(eid) + 1;
        if (f.boss) {
          if (f.kind === 'charger') {
            const cbonus = Math.min(COMBO.n || 1, 5);
            S.light += 8 + cbonus;
            const cc = { title: 'Let My People Go', text: 'Exodus 5:1 — Moses tells Pharaoh, "Let my people go." Moses faces a king who thinks people are tools; God frees Israel before Sinai gives the law. Grace comes before command: deliverance is gift, obedience is gratitude. If the taskmaster still shouts in your head, hear the kinder voice — you are no longer a slave.' };
            if (!S.codex.some((c) => c.title === cc.title)) S.codex.push(cc);
            refreshLevel();
            engine.burst(f.x, f.y, ['#c4b5fd', '#ffd166', '#fff7d6'], 30, 180);
            SFX.play('done');
            toast(`💥 Taskmaster's Shade undone! (+${8 + cbonus} 🕯️ + codex)`);
            try { hitstop(0.12); } catch (e) {}
          } else {
            S.light += 10;
            const bc = { title: 'Indulgence Undone', text: 'Tetzel sold what Luther found in Romans 1:17 — "But the righteous shall live by faith." Pardon priced is pardon denied: grace is received by repentant faith, never bought. Christ will judge all at the Last Day (Matthew 25).' };
            if (!S.codex.some((c) => c.title === bc.title)) S.codex.push(bc);
            refreshLevel();
            engine.burst(f.x, f.y, ['#c4b5fd', '#ffd166', '#fff7d6'], 30, 180);
            SFX.play('done');
            toast('💥 Shadow of Indulgence undone! (+10 🕯️ + codex)');
            try { hitstop(0.12); } catch (e) {}
          }
        } else {
          const base = (f.light != null ? f.light : 2);
          const bonus = Math.min(COMBO.n || 1, 5);
          S.light += base + bonus;
          refreshLevel();
          engine.burst(f.x, f.y, ['#c4b5fd', '#ffd166', '#fff7d6'], 22, 150);
          if (!reduced()) {
            try { engine.textPop(f.x, f.y - 18, `+${base + bonus} 🕯️`, '#ffd166'); } catch (e) {}
          }
          SFX.play('done');
          toast(`💥 Shadow dispersed! (+${base + bonus} 🕯️)`);
          try { hitstop(0.095); } catch (e) {}
        }
        for (const qid of activeQuests()) {
          const q = questDef(qid);
          if (q && q.era === eid) checkStep(q);
        }
        save();
        renderHUD();
      }
    }
    if (!hit) engine.burst(p.x, p.y, ['#ffffff'], 3, 40);
  }
  function hurtPlayer(f) {
    const p = S.player;
    if (p.iframes > 0 || p.hearts <= 0) return;
    p.hearts--;
    p.iframes = 1.2;
    COMBO.n = 0;
    SHAKE = reduced() ? 0 : 0.35;
    const a = Math.atan2(p.y - f.y, p.x - f.x);
    engine.moveBody(era(), p, Math.cos(a) * 30, Math.sin(a) * 30);
    engine.burst(p.x, p.y, ['#e63946', '#fff7d6'], 14, 130);
    if (!reduced()) {
      try { engine.textPop(p.x, p.y - 20, '-1❤️', '#e63946'); } catch (e) {}
    }
    SFX.play('hurt');
    try { engine.buzz(80); } catch (e) {}
    try { hitstop(0.07); } catch (e) {}
    try {
      const f = $('dmg-flash');
      f.classList.remove('hit');
      void f.offsetWidth;
      f.classList.add('hit');
    } catch (e) {}
    renderHUD();
    if (p.hearts <= 0) {
      S.light = Math.max(0, S.light - 5);
      refreshLevel();
      toast('💔 Grace restores you, little pilgrim — 5 🕯️ scatter, but you are safe');
      p.hearts = p.maxHearts || 3;
      p.iframes = 2;
      placePlayer();
      spawnFoes();
      renderHUD();
      save();
    }
  }
  // Slinger stones: move, expire, and collide with the pilgrim. Drawn last so
  // they are never hidden under a foe.
  function updateShots(dt) {
    const p = S.player;
    for (let i = SHOTS.length - 1; i >= 0; i--) {
      const s = SHOTS[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) { SHOTS.splice(i, 1); continue; }
      if (Math.hypot(s.x - p.x, s.y - p.y) < 12) {
        SHOTS.splice(i, 1);
        hurtPlayer(s);
      }
    }
  }
  function drawShots(cam) {
    const ctx = engine.ctx;
    for (const s of SHOTS) {
      const x = s.x - cam.x, y = s.y - cam.y;
      ctx.fillStyle = '#d9c7a0';
      ctx.strokeStyle = 'rgba(20,14,8,0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, 6.2832);
      ctx.fill();
      ctx.stroke();
    }
  }
  function updateFoes(dt) {
    const p = S.player;
    if (COMBO.n > 0 && engine.t - COMBO.lastT > 1.2) COMBO.n = 0;
    let combat = false;
    // Era 0-1 keep exact legacy speeds/behavior (windup visuals only era2+);
    // era2+ gains a readable tell: 0.35s white windup, then 0.4s lunge at 140px/s.
    const adv = S.eraIdx >= 2;
    for (const f of FOES) {
      if (f.hitT > 0) f.hitT -= dt;
      if (f.squashT > 0) f.squashT -= dt;
      // Hitstun: shoved foes cannot act until they settle (frozen by hitstop
      // already holds them; this covers the aftermath).
      if ((f.stunT || 0) > 0) { f.stunT -= dt; continue; }
      if (f.windup == null) f.windup = 0;
      if (f.lungeT == null) f.lungeT = 0;
      if (f.atkCD == null) f.atkCD = 1.5;
      if (f.dodged == null) f.dodged = false;
      const dx = p.x - f.x, dy = p.y - f.y;
      const d = Math.hypot(dx, dy);
      f.aggro = d < 130;
      // Boss announcement (v1.5): named banner once per spawn on first aggro.
      // qbanner is reduced-motion guarded + self-clearing; smoke never aggros
      // bosses (spawn tiles far outside the leash), so zero suite impact.
      if (f.aggro && (f.kind === 'boss' || f.kind === 'charger') && !f.announced) {
        f.announced = true;
        try { qbanner('Shadow rises', f.name || 'A shadow of old'); } catch (e) {}
      }
      // Charger mini-boss (egypt Taskmaster's Shade): 0.6s windup holds still,
      // locks dir at windup end, then 0.5s dash at 230px/s. No lunge, no AoE.
      if (f.kind === 'charger') {
        if (f.dashT == null) f.dashT = 0;
        if (f.windupMax == null) f.windupMax = 0.6;
        // PHASES: the shade gets faster and angrier as it drops below 66% and
        // 33%, so a fight is a rising escalation rather than one loop repeated.
        if (f.boss && f.phase < 2 && f.hp <= (f.maxHp * 2) / 3) { f.phase = 1; f.atkCD = 0.4; }
        if (f.boss && f.phase < 2 && f.hp <= f.maxHp / 3) { f.phase = 2; f.atkCD = 0.2; }
        // The tell shortens with each phase, so the read gets harder exactly as
        // the dash gets faster. (This used to be pinned at 0.6 - the guard only
        // ever set it once - so the escalation was one-sided.)
        const windupMax = Math.round((0.6 - f.phase * 0.14) * 100) / 100;
        const dashSpeed = 230 + f.phase * 45;
        if ((f.windup || 0) > 0 && f.windup > windupMax) f.windup = windupMax;
        f.windupMax = windupMax;
        if (f.aggro) {
          combat = true;
          if ((f.windup || 0) > 0) {
            f.windup -= dt;
            if (d > 0.01) f.dir = Math.atan2(dy, dx);
            if (d < 17) hurtPlayer(f);
            if (f.windup <= 0) {
              f.windup = 0;
              // Phase 2: the dash twice as fast, and the cooldown between
              // charges nearly halves, so the tell is the only thing saving you.
              f.dashT = 0.5;
              const cm = Math.hypot(dx, dy) || 1;
              f.dashDx = dx / cm;
              f.dashDy = dy / cm;
              f.dir = Math.atan2(dy, dx);
            }
            continue;
          }
          if ((f.dashT || 0) > 0) {
            f.dashT -= dt;
            engine.moveBody(era(), f, (f.dashDx || 0) * dashSpeed * dt, (f.dashDy || 0) * dashSpeed * dt);
            if (d < 17) hurtPlayer(f);
            if (f.dashT <= 0) {
              f.dashT = 0;
              f.atkCD = (2.0 + Math.random() * 1.0) - f.phase * 0.7;
            }
            continue;
          }
          if (d > 14) {
            const cs = (f.spd || 55) * dt;
            engine.moveBody(era(), f, (dx / d) * cs, (dy / d) * cs);
            f.dir = Math.atan2(dy, dx);
          }
          if (d < 17) hurtPlayer(f);
          f.atkCD -= dt;
          if (f.atkCD <= 0 && d < 120 && d > 24) {
            f.windup = 0.65;
            f.windupMax = 0.65;
          }
        } else {
          f.wt -= dt;
          if (f.wt <= 0) { f.wt = 1.5 + Math.random() * 2; f.dir = Math.random() * 6.28; }
          engine.moveBody(era(), f, Math.cos(f.dir) * 24 * dt, Math.sin(f.dir) * 24 * dt);
        }
        continue;
      }
      // --- AMBUSER: dormant until the pilgrim is close, then a fast burst ---
      if (f.kind === 'ambusher') {
        f.aggro = d < 95;
        if (f.asleep) {
          if (!f.aggro) {
            f.wt -= dt;
            if (f.wt <= 0) { f.wt = 2 + Math.random() * 2; f.dir = Math.random() * 6.28; }
            if (d > 40) engine.moveBody(era(), f, Math.cos(f.dir) * 18 * dt, Math.sin(f.dir) * 18 * dt);
            continue;
          }
          // Waking: a short, hard-to-read tell, then a burst with almlongst no windup.
          f.asleep = false;
          f.windup = 0.12;
          f.windupMax = 0.12;
          combat = true;
          try { SFX.play('step'); } catch (e) {}
        }
        combat = true;
        if (f.windup > 0) {
          f.windup -= dt;
          if (d < 17) hurtPlayer(f);
          if (f.windup <= 0) {
            const m = Math.hypot(dx, dy) || 1;
            f.lungeT = 0.34;
            f.lungeDx = dx / m;
            f.lungeDy = dy / m;
          }
          continue;
        }
        if (f.lungeT > 0) {
          f.lungeT -= dt;
          engine.moveBody(era(), f, f.lungeDx * 150 * dt, f.lungeDy * 150 * dt);
          f.dir = Math.atan2(f.lungeDy, f.lungeDx);
          if (d < 17) hurtPlayer(f);
          continue;
        }
        f.atkCD -= dt;
        if (d > 14) {
          const s = (f.spd || 96) * dt;
          engine.moveBody(era(), f, (dx / d) * s, (dy / d) * s);
          f.dir = Math.atan2(dy, dx);
        }
        if (d < 17) hurtPlayer(f);
        if (f.atkCD <= 0 && d < 110) { f.windup = 0.12; f.windupMax = 0.12; f.atkCD = 1.1 + Math.random(); }
        continue;
      }
      // --- SLINGER: holds a distance band and lobs stones ---
      if (f.kind === 'slinger') {
        combat = true;
        const s = (f.spd || 46) * dt;
        if (f.kiting) {
          // inside the band: drift to keep the player between keepMin and keepMax
          if (d < f.keepMin) {
            engine.moveBody(era(), f, (-dx / d) * s, (-dy / d) * s);
            f.dir = Math.atan2(-dy, -dx);
          } else if (d > f.keepMax) {
            engine.moveBody(era(), f, (dx / d) * s, (dy / d) * s);
            f.dir = Math.atan2(dy, dx);
          } else {
            // strafe perpendicular so it is not a stationary target
            engine.moveBody(era(), f, (-dy / d) * s * 0.7, (dx / d) * s * 0.7);
            f.dir = Math.atan2(dy, dx);
          }
        } else if (d > 24) {
          engine.moveBody(era(), f, (dx / d) * s, (dy / d) * s);
          f.dir = Math.atan2(dy, dx);
        }
        // Only run the timer down while a shot is actually winding up; leaving
        // it running made the value drift negative and read as "almost ready"
        // when the slinger was simply idle.
        if (f.released) f.windup -= dt;
        else f.windup = 0;
        f.atkCD -= dt;
        if (f.released && f.windup <= 0) {
          const m = Math.hypot(dx, dy) || 1;
          SHOTS.push({ x: f.x, y: f.y, vx: (dx / m) * 175, vy: (dy / m) * 175, life: 2.2 });
          f.released = false;
          f.windup = 0;
          f.atkCD = 1.8 + Math.random() * 1.2;
          try { SFX.play('step'); } catch (e) {}
        } else if (!f.released && f.atkCD <= 0 && d < 260) {
          f.windup = 0.5;
          f.windupMax = 0.5;
          f.released = true;
        }
        if (d < 17) hurtPlayer(f);
        continue;
      }
      // --- BRUTE: armoured, slow, heavy tell, shockwave on connect ---
      if (f.kind === 'brute') {
        combat = true;
        if (f.windup > 0) {
          f.windup -= dt;
          if (f.windupMax == null) f.windupMax = 0.9;
          if (d > 0.01) f.dir = Math.atan2(dy, dx);
          if (f.windup <= 0) {
            f.lungeT = 0.5;
            f.shockT = 0.35;
            const m = Math.hypot(dx, dy) || 1;
            f.lungeDx = dx / m; f.lungeDy = dy / m;
            f.atkCD = 2.0 + Math.random() * 1.0;
          }
          continue;
        }
        if (f.lungeT > 0) {
          f.lungeT -= dt;
          engine.moveBody(era(), f, f.lungeDx * 90 * dt, f.lungeDy * 90 * dt);
          if (d < 19) hurtPlayer(f);
          if (f.lungeT <= 0 && f.shockT > 0) {
            // shockwave lands where the brute stops: a second, wider hitbox
            const sd = Math.hypot(p.x - f.x, p.y - f.y);
            if (sd < 52) hurtPlayer(f);
            f.shockT = 0;
          }
          continue;
        }
        if (f.shockT > 0) f.shockT -= dt;
        if (d > 16) {
          const cs = (f.spd || 44) * dt;
          engine.moveBody(era(), f, (dx / d) * cs, (dy / d) * cs);
          f.dir = Math.atan2(dy, dx);
        }
        if (d < 17) hurtPlayer(f);
        f.atkCD -= dt;
        if (f.atkCD <= 0 && d < 130) { f.windup = 0.9; f.windupMax = 0.9; }
        continue;
      }
      if (f.aggro) {
        combat = true;
        if (!adv) {
          if (d > 14) {
            const s = (f.spd || 66) * dt;
            engine.moveBody(era(), f, (dx / d) * s, (dy / d) * s);
            f.dir = Math.atan2(dy, dx);
          }
          if (d < 17) hurtPlayer(f);
          continue;
        }
        // --- era2+ tell + lunge state machine ---
        if (f.windup > 0) {
          // tell: hold still, face the pilgrim, flash white (drawn in drawFoes)
          f.windup -= dt;
          if (d > 0.01) f.dir = Math.atan2(dy, dx);
          if (d < 17) hurtPlayer(f);
          if (f.windup <= 0) {
            if (f.boss) {
              if (d < 70) hurtPlayer(f);
              f.lungeT = 0;
              f.atkCD = 2.2 + Math.random() * 1.0;
            } else {
              f.lungeT = 0.4;
              const m = Math.hypot(dx, dy) || 1;
              f.lungeDx = dx / m;
              f.lungeDy = dy / m;
              f.atkCD = 1.8 + Math.random() * 1.2;
            }
          }
          // perfect dodge can already trigger on the tell's final frames
          if (f.lungeT <= 0 && !f.dodged && (p.dashT || 0) > 0 && (p.iframes || 0) > 0 && d < 32) {
            f.dodged = true;
            perfectDodges++;
            S.light += 2;
            refreshLevel();
            toast('✨ Perfect dodge! +2 🕯️');
            if (!reduced()) { try { engine.textPop(p.x, p.y - 24, '✨ Perfect dodge!', '#fff7d6'); } catch (e) {} }
            SFX.play('step');
            save();
            renderHUD();
          }
          continue;
        }
        if (f.lungeT > 0) {
          // lunge: straight-line burst at 140px/s (fair: sidestep beats it)
          f.lungeT -= dt;
          engine.moveBody(era(), f, (f.lungeDx || 0) * 140 * dt, (f.lungeDy || 0) * 140 * dt);
          if (d > 0.01) f.dir = Math.atan2(dy, dx);
          if (!f.dodged && (p.dashT || 0) > 0 && (p.iframes || 0) > 0 && d < 32) {
            f.dodged = true;
            perfectDodges++;
            S.light += 2;
            refreshLevel();
            toast('✨ Perfect dodge! +2 🕯️');
            if (!reduced()) { try { engine.textPop(p.x, p.y - 24, '✨ Perfect dodge!', '#fff7d6'); } catch (e) {} }
            SFX.play('step');
            save();
            renderHUD();
          }
          if (d < 17) hurtPlayer(f);
          continue;
        }
        // chase at era speed
        if (d > 14) {
          const s = (f.spd || 66) * dt;
          engine.moveBody(era(), f, (dx / d) * s, (dy / d) * s);
          f.dir = Math.atan2(dy, dx);
        }
        if (d < 17) hurtPlayer(f);
        // schedule the next tell when in range and off cooldown
        // (telegraph band per kind: darter 0.45 / brute 0.55 / else 0.40 —
        // readable single-choice tells; bosses keep 0.65–0.8 heavies)
        f.atkCD -= dt;
        if (f.atkCD <= 0 && d < 110 && d > 18) {
          f.windup = f.boss ? 0.8 : (f.kind === 'darter' ? 0.45 : (f.kind === 'brute' ? 0.55 : 0.40));
          f.windupMax = f.windup;
        }
      } else {
        f.wt -= dt;
        if (f.wt <= 0) { f.wt = 1.5 + Math.random() * 2; f.dir = Math.random() * 6.28; }
        engine.moveBody(era(), f, Math.cos(f.dir) * 24 * dt, Math.sin(f.dir) * 24 * dt);
      }
    }
    return combat;
  }
  function drawFoes(cam) {
    const ctx = engine.ctx;
    for (const f of FOES) {
      const sc = f.kind === 'charger' ? 1.4 : f.boss ? 1.6 : f.maxHp === 2 ? 0.8 : f.maxHp === 5 ? 1.35 : 1;
      const x = f.x - cam.x, y = f.y - cam.y;
      const wob = Math.sin(engine.t * 5 + f.x) * 2;
      // hit squash (draw-only): brief wide-short pop, decays in updateFoes
      const sq = Math.max(0, Math.min(1, (f.squashT || 0) / 0.18));
      const sxm = 1 + 0.35 * sq, sym = 1 - 0.35 * sq;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(x, y + 10 * sc, 9 * sc, 3 * sc, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = f.hitT > 0 ? '#f8f9fa' : '#1b1b2f';
      ctx.beginPath(); ctx.ellipse(x, y + wob * 0.4, 10 * sc * sxm, 12 * sc * sym, 0, 0, 6.2832); ctx.fill();
      if ((f.windup || 0) > 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(x, y + wob * 0.4, 12 * sc, 14 * sc, 0, 0, 6.2832); ctx.stroke();
        try {
          const wm = f.windupMax || (f.kind === 'charger' ? 0.6 : 0.8);
          const wp = 1 - Math.max(0, f.windup) / wm;
          ctx.strokeStyle = 'rgba(255,209,102,' + Math.max(0, Math.min(1, wp)).toFixed(2) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(x, y + wob * 0.4, 14 * sc, 16 * sc, 0, -1.5708, -1.5708 + Math.max(0, Math.min(1, wp)) * 6.2832); ctx.stroke();
        } catch (e) {}
      }
      ctx.fillStyle = '#e63946';
      const look = Math.atan2(S.player.y - f.y, S.player.x - f.x);
      ctx.beginPath();
      ctx.arc(x + Math.cos(look) * 3 * sc - 3 * sc, y - 3 * sc + wob * 0.4, 2 * sc, 0, 6.2832);
      ctx.arc(x + Math.cos(look) * 3 * sc + 3 * sc, y - 3 * sc + wob * 0.4, 2 * sc, 0, 6.2832);
      ctx.fill();
      if (f.hp < f.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(x - 12, y - 20, 24, 4);
        ctx.fillStyle = '#e63946';
        ctx.fillRect(x - 12, y - 20, 24 * (f.hp / f.maxHp), 4);
      }
      if (f.boss) { ctx.font = 'bold 11px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; try { ctx.fillText(f.name || 'Shadow of Indulgence', x, y - 26); } catch (e) {} }
    }
    // swing arc (Kenney slash sprite when loaded, canvas arc fallback)
    const p = S.player;
    if (p.swingT > 0) {
      const ang = p.dir === 'l' ? Math.PI : p.dir === 'r' ? 0 : p.dir === 'u' ? -Math.PI / 2 : Math.PI / 2;
      let slashed = false;
      try {
        const slash = engine.sprite('slash');
        if (slash) {
          ctx.save();
          ctx.translate(p.x - cam.x, p.y - cam.y);
          ctx.rotate(ang);
          ctx.globalAlpha = Math.max(0, Math.min(1, p.swingT / 0.22));
          ctx.drawImage(slash, 4, -20, 44, 40);
          ctx.restore();
          slashed = true;
        }
      } catch (e) {}
      if (!slashed) {
        ctx.strokeStyle = `rgba(255,240,200,${(p.swingT / 0.22).toFixed(2)})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(p.x - cam.x, p.y - cam.y, 26, ang - 0.9, ang + 0.9);
        ctx.stroke();
      }
    }
  }

  /* ---------- NPC proximity ---------- */
  function nearbyNPC() {
    let best = null, bd = 34;
    for (const n of (era().npcs || [])) {
      const nx = (n.x + 0.5) * TS, ny = (n.y + 0.5) * TS;
      const d = Math.hypot(nx - S.player.x, ny - S.player.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  function npcMarker(n) {
    // '!' when this NPC advances something or offers a quest (read-only:
    // never create quest entries from the render loop).
    const eq = (era().quests || []).find((q) => q.giver === n.id);
    if (eq) {
      const st = S.quests[eq.id];
      if (!st || (!st.active && !st.done)) return '!';
    }
    for (const qid of activeQuests()) {
      const q = questDef(qid);
      const st = qState(qid);
      const s = q && q.steps[st.step];
      if (s && s.talk === n.id) return '!';
    }
    return null;
  }

  /* Where next? Resolves the live objective to a world position so the
     compass arrow and the E-prompt always agree with interact(). */
  function portalPos() {
    const pads = portalTiles();
    if (!pads.length) return null;
    return { x: (pads[0].x + 0.5) * TS, y: (pads[0].y + 0.5) * TS };
  }
  function objectiveTarget() {
    const o = currentObjective();
    if (o) {
      const st = S.quests[o.q.id] || { step: 0 };
      const s = o.q.steps[st.step];
      if (s) {
        if (s.talk) {
          const n = (era().npcs || []).find((x) => x.id === s.talk);
          if (n) return { x: (n.x + 0.5) * TS, y: (n.y + 0.5) * TS, label: 'Talk to ' + n.name, kind: 'talk' };
        }
        if (s.need) {
          let best = null, bd = 1e9;
          for (const r of (era().relics || [])) {
            if (r.questId !== o.q.id || S.relics.includes(r.id)) continue;
            const rx = (r.x + 0.5) * TS, ry = (r.y + 0.5) * TS;
            const d = Math.hypot(rx - S.player.x, ry - S.player.y);
            if (d < bd) { bd = d; best = { x: rx, y: ry, label: r.name, kind: 'take' }; }
          }
          if (best) return best;
        }
        if (s.slay) {
          const f = nearestFoe(1e9);
          if (f) return { x: f.foe.x, y: f.foe.y, label: 'Strike the shadow', kind: 'foe' };
        }
      }
    }
    const pp = portalPos();
    if (pp) return { x: pp.x, y: pp.y, label: S.portals[era().id] ? 'Travel onward' : 'Unseal the portal', kind: 'portal' };
    return null;
  }
  function promptFor() {
    const p = S.player;
    const ft = nearestFoe(30);
    const n = nearbyNPC();
    const nd = n ? Math.hypot((n.x + 0.5) * TS - p.x, (n.y + 0.5) * TS - p.y) : 1e9;
    if (ft && (!n || ft.d < nd)) return 'E · Strike!';
    if (n && nd <= 34) return 'E · Talk to ' + n.name;
    const r = nearbyRelic();
    if (r) return 'E · Take ' + r.name;
    const pads = portalTiles();
    const onPad = pads.some((t) => Math.hypot((t.x + 0.5) * TS - p.x, (t.y + 0.5) * TS - p.y) < 40);
    if (onPad) return S.portals[era().id] ? 'E · Travel onward' : 'E · Unseal the way';
    return null;
  }

  /* ---------- portals + trial ---------- */
  function portalTiles() { return findTiles('o'); }
  function onPortalPad() {
    const p = S.player, ts = TS;
    return portalTiles().some((t) => {
      const cx = (t.x + 0.5) * ts, cy = (t.y + 0.5) * ts;
      return Math.abs(cx - p.x) < 16 && Math.abs(cy - p.y) < 16;
    });
  }
  function interact() {
    if (dlg.open) { advanceDialogue(); return; }
    if (!$('journal').classList.contains('hidden')) return;
    if (!$('trial').classList.contains('hidden')) return;
    // steel first: a close shadow takes priority over talk
    const ft = nearestFoe(30);
    const n0 = nearbyNPC();
    if (ft && (!n0 || ft.d < Math.hypot((n0.x + 0.5) * TS - S.player.x, (n0.y + 0.5) * TS - S.player.y))) {
      swing();
      return;
    }
    const n = nearbyNPC();
    if (n) { SFX.play('select'); talkTo(n); return; }
    const r = nearbyRelic();
    if (r) { pickup(r); return; }
    // portal pad?
    const pads = portalTiles();
    const p = S.player;
    const nearPad = pads.some((t) => Math.hypot((t.x + 0.5) * TS - p.x, (t.y + 0.5) * TS - p.y) < 40);
    if (nearPad) {
      if (S.portals[era().id]) travel();
      else openTrial();
    }
  }

  const trial = { order: [], mistakes: 0 };
  function openTrial() {
    const t = era().trial;
    if (!t) { travel(); return; }
    $('trial-title').textContent = t.title;
    $('trial-msg').textContent = '';
    $('trial-msg').className = '';
    trial.order = [];
    trial.mistakes = 0;
    const slots = $('trial-slots');
    slots.innerHTML = '';
    t.events.forEach((ev, i) => {
      const d = document.createElement('div');
      d.className = 'slot';
      d.textContent = (i + 1) + '. …';
      slots.appendChild(d);
    });
    const cards = $('trial-cards');
    cards.innerHTML = '';
    const shuffled = t.events.slice().sort(() => Math.random() - 0.5);
    shuffled.forEach((ev) => {
      const b = document.createElement('button');
      b.className = 'tcard';
      b.textContent = ev;
      b.addEventListener('click', () => pickCard(b, ev));
      cards.appendChild(b);
    });
    $('trial').classList.remove('hidden');
    SFX.play('select');
  }
  function pickCard(btn, ev) {
    const t = era().trial;
    const idx = trial.order.length;
    if (t.events[idx] === ev) {
      trial.order.push(ev);
      btn.classList.add('used');
      const slot = $('trial-slots').children[idx];
      slot.textContent = ev;
      slot.classList.add('full');
      SFX.play('step');
      if (trial.order.length === t.events.length) {
        $('trial-msg').textContent = '✨ The ages stand in order — the way opens!';
        $('trial-msg').className = 'good';
        SFX.play('done');
        try { Music.setMood('sacred'); } catch (e) {}
        S.portals[era().id] = true;
        save();
        setTimeout(() => { $('trial').classList.add('hidden'); travel(); }, 1200);
      }
    } else {
      trial.mistakes++;
      const msg = $('trial-msg');
      msg.textContent = trial.mistakes === 1
        ? 'Not quite — think about which came first. Try again, no penalty.'
        : 'Still not in order. Every historian revises — once more!';
      msg.className = 'bad';
      SFX.play('bad');
      setTimeout(() => { msg.className = ''; }, 600);
      // reset placements, keep calm
      trial.order = [];
      document.querySelectorAll('#trial-cards .tcard').forEach((c) => c.classList.remove('used'));
      document.querySelectorAll('#trial-slots .slot').forEach((s, i) => {
        s.classList.remove('full');
        s.textContent = (i + 1) + '. …';
      });
    }
  }

  function travel() {
    const e = era();
    SFX.play('portal');
    engine.burst(S.player.x, S.player.y, ['#c4b5fd', '#fff7d6'], 30, 160);
    if (!e.next) {
      // final trial passed → victory handled by trial flow; nothing to travel to
      return;
    }
    const atPortal = onPortalPad();
    const nxt = eras()[Math.min(eras().length - 1, eras().findIndex((x) => x.id === e.next))];
    const doSwitch = () => {
      const go = () => {
        S.eraIdx = eras().findIndex((x) => x.id === nxt.id);
        S.unlocked = Math.max(S.unlocked, S.eraIdx);
        S.seen[nxt.id] = 1;
        placePlayer();
        spawnFoes();
        save();
        renderAll();
        const b = $('era-banner');
        b.textContent = era().name + ' — ' + era().sub;
        setTimeout(() => { b.textContent = era().name; }, 2600);
        toast(`🌀 ${era().name}`);
        try { $('fade').classList.remove('on'); } catch (e) {}
      };
      if (reduced()) { go(); return; }
      try { $('fade').classList.add('on'); } catch (e) {}
      setTimeout(go, 460);
    };
    // Every first entry to an unseen era briefs its foundations —
    // trial victories and portal steps alike.
    if (!S.seen[nxt.id]) {
      showScroll(nxt, doSwitch);
    } else {
      setTimeout(doSwitch, atPortal ? 350 : 0);
    }
  }

  /* Era foundations briefing: date, facts, verse + the connecting thread. */
  let scrollCb = null;
  // Retrieval > reread: blank the longest key term (>=5 letters) in the first
  // fact so the scroll ends with a deterministic "Say it back" recall prompt.
  // Append-only: smoke checks scroll-body slice(0,60), which stays untouched.
  function recallBlank(fact) {
    try {
      const words = String(fact).match(/[A-Za-z\u2019'ʼ]+/g) || [];
      let best = '';
      for (const w of words) {
        const clean = w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
        if (clean.length >= 5 && clean.length > best.length) best = clean;
      }
      if (!best) return String(fact);
      return String(fact).replace(best, '_____');
    } catch (e) { return String(fact); }
  }
  function showScroll(nextEra, cb) {
    const i = nextEra.intro || {};
    const facts = (i.facts || []).map((f) => `<li>${f}</li>`).join('');
    let recall = '';
    try {
      const first = (i.facts || [])[0];
      if (first) recall = `<div class="recall">Say it back: ${recallBlank(first)}</div>`;
    } catch (e) {}
    $('scroll-body').innerHTML =
      `<h2>${nextEra.name}</h2><div id="scroll-date">${i.date || ''} · ${nextEra.sub || ''}</div>` +
      `<div class="thread">${nextEra.thread || ''}</div>` +
      `<ul>${facts}</ul><div class="verse">${i.verse || ''}</div>` + recall;
    $('scroll').classList.remove('hidden');
    SFX.play('quest');
    try {
      const date = (i.date || '');
      const first = ((i.facts || [])[0] || '');
      if (!speakClip('era_' + (nextEra && nextEra.id))) {
        AtlasVoice.speak((date + '. ' + first).slice(0, 120));
      }
    } catch (e) {}
    scrollCb = () => {
      scrollCb = null;
      $('scroll').classList.add('hidden');
      try { AtlasVoice.cancel(); } catch (e) {}
      if (cb) cb();
    };
  }
  function closeScroll() {
    try { AtlasVoice.cancel(); } catch (e) {}
    if (scrollCb) scrollCb();
    else $('scroll').classList.add('hidden');
  }
  function dismissScrollSilent() {
    scrollCb = null;
    try { AtlasVoice.cancel(); } catch (e) {}
    try { $('scroll').classList.add('hidden'); } catch (e) {}
  }
  $('scroll-go').addEventListener('click', closeScroll);

  /* ---------- HUD / journal / timeline ---------- */
  function currentObjective() {
    // Prefer unfinished business in THIS era, then anywhere else.
    const mine = (era().quests || [])
      .map((q) => ({ q, st: S.quests[q.id] }))
      .find(({ st }) => st && st.active && !st.done);
    if (mine) return { q: mine.q, step: stepText(mine.q, mine.st.step) };
    for (const e of eras()) {
      for (const q of (e.quests || [])) {
        const st = S.quests[q.id];
        if (st && st.active && !st.done) return { q, step: stepText(q, st.step) };
      }
    }
    // suggest next unaccepted quest in current era
    const q = (era().quests || []).find((qq) => {
      const st = S.quests[qq.id];
      return !st || (!st.active && !st.done);
    });
    if (q) return { q, step: 'Find ' + ((era().npcs || []).find((n) => n.id === q.giver) || {}).name || '?' };
    return null;
  }
  function renderHUD() {
    const o = currentObjective();
    $('qt-name').textContent = o ? o.q.name : '🌟 Atlas complete — keep exploring!';
    $('qt-step').textContent = o ? o.step : `${S.codex.length} codex entries gathered`;
    try {
      let frac = 0;
      if (o) {
        const st0 = S.quests[o.q.id];
        const s0 = o.q.steps[st0.step];
        if (!s0) frac = 1;
        else if (s0.need) frac = Math.min(1, collectCount(o.q.id) / s0.need);
        else if (s0.slay) frac = Math.min(1, killCount(o.q.era) / s0.slay);
        else frac = (st0.step + 0.5) / o.q.steps.length;
      } else frac = 1;
      $('qt-fill').style.width = Math.round(frac * 100) + '%';
    } catch (e) {}
    $('st-level').textContent = 'Lv ' + S.level;
    const maxH = S.player.maxHearts || 3;
    $('st-hearts').textContent = '❤️'.repeat(Math.max(0, S.player.hearts)) + '🖤'.repeat(Math.max(0, maxH - S.player.hearts));
    try { document.body.classList.toggle('lowhp', S.started && S.player.hearts === 1); } catch (e) {}
    $('st-light').textContent = '🕯️ ' + S.light;
    $('st-relics').textContent = '🏺 ' + S.relics.length;
    $('era-banner').textContent = era().name;
    const tl = $('timeline');
    tl.innerHTML = '';
    eras().forEach((e, i) => {
      const c = document.createElement('button');
      c.className = 'era-chip' + (i === S.eraIdx ? ' now' : i <= S.unlocked ? ' done' : ' lock');
      c.textContent = (i <= S.unlocked ? e.name : '🔒 ???');
      c.disabled = i > S.unlocked;
      c.addEventListener('click', () => {
        if (i <= S.unlocked && i !== S.eraIdx) {
          S.eraIdx = i;
          placePlayer();
          spawnFoes();
          save();
          renderAll();
          toast(`🌀 ${era().name}`);
          SFX.play('portal');
        }
      });
      tl.appendChild(c);
    });
  }
  // free.bible chapter links — render-only (never touches content.js, so
  // validate stays CONTENT OK). Maps known codex titles to WEB chapter slugs;
  // unknown titles fall back to a free.bible search URL. Anchor-only (no
  // fetch), so offline-safe: the link still renders with zero network.
  // Garden→genesis/1, Sea→exodus/14, Grace→ephesians/2 per spec.
  const CODEX_CH = {
    'The Garden': ['genesis', '1'],
    'Grace Alone': ['ephesians', '2'],
    'Firstfruits': ['leviticus', '23'],
    'Adam Names the Animals': ['genesis', '2'],
    'The Red Sea': ['exodus', '14'],
    'Bricks Without Straw': ['exodus', '5'],
    'Miriam’s Tambourine': ['exodus', '15'],
    'Sea of Galilee': ['mark', '4'],
    'Fishers of Men': ['luke', '5'],
    'Five Thousand Fed': ['john', '6'],
    'Manna': ['exodus', '16'],
    'Water from the Rock': ['exodus', '17'],
    'Forty Years': ['numbers', '14'],
    'Caleb’s Different Spirit': ['numbers', '14'],
    'By the Rivers of Babylon': ['psalms', '137'],
    'Daniel’s Open Window': ['daniel', '6'],
    'Seek the City’s Welfare': ['jeremiah', '29'],
    'The Lions’ Den': ['daniel', '6'],
    'Wind and Fire': ['acts', '2'],
    'Breaking Bread': ['acts', '2'],
    'To the Ends of the Earth': ['acts', '1'],
    'Wolves Among Sheep': ['acts', '20'],
    'Homoousios': ['john', '1'],
    'Was Jesus Created?': ['john', '1'],
    'The Five Solas': ['ephesians', '2'],
    'The Righteous Shall Live by Faith': ['romans', '1'],
    'Indulgence Undone': ['romans', '1'],
    'Let My People Go': ['exodus', '5']
  };
  function codexLink(title) {
    try {
      const t = String(title == null ? '' : title);
      const hit = CODEX_CH[t] || CODEX_CH[t.replace(/\u2019/g, "'")] || null;
      if (hit) return `https://free.bible/bible/web/${hit[0]}/${hit[1]}`;
      return 'https://free.bible/search?q=' + encodeURIComponent(t);
    } catch (e) {
      return 'https://free.bible/search?q=' + encodeURIComponent(String(title || ''));
    }
  }
  function renderJournal(tab) {
    tab = tab || 'quests';
    document.querySelectorAll('.panel-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    const body = $('journal-body');
    if (tab === 'quests') {      const ids = Object.keys(S.quests);
      if (!ids.length) { body.innerHTML = '<p class="empty">No quests yet — talk to someone with a golden !</p>'; return; }
      body.innerHTML = ids.map((id) => {
        const q = questDef(id), st = S.quests[id];
        const steps = q.steps.map((s, i) => {
          const done = st.done || i < st.step;
          let label = s.text;
          if (s.need) label += ` (${Math.min(s.need, collectCount(id))}/${s.need})`;
          return `<li class="${done ? 'did' : ''}">${label}</li>`;
        }).join('');
        return `<div class="jq ${st.done ? 'done' : ''}"><span class="st">${st.done ? '✅ done' : st.active ? '🟡 active' : '… '}</span><b>${q.name}</b><small>${q.briefing}</small><ol>${steps}</ol></div>`;
      }).join('');
    } else if (tab === 'threads') {
      body.innerHTML = '<p style="color:#a99e83;font-size:13px;margin-bottom:8px">One story, six ages — each age opens the next.</p>' + eras().map((er, i) => {
        const known = i <= S.unlocked;
        return `<div class="thread-row ${known ? '' : 'locked'}"><b>${known ? er.name : '🔒 ???'}</b><p>${known ? (er.thread || '') : 'Walk further to reveal this thread.'}</p></div>`;
      }).join('');
    } else {
      let wordsHtml = '';
      try {
        const words = window.ATLAS_WORDS || [];
        if (words.length) {
          wordsHtml = '<div class="cx words-head"><b>🔤 Words of the journey — in the original tongue</b><p>Eight words behind the story. Tap a chapter link to read on.</p></div>' +
            words.map((w) => `<div class="cx word"><b>${w.script} · ${w.trans} — ${w.gloss}</b><p>${w.note}</p><a href="https://free.bible/bible/web/${w.ch.split('-')[0]}/${w.ch.split('-')[1]}" target="_blank" rel="noopener">${w.ref} →</a></div>`).join('');
        }
      } catch (e) {}
      body.innerHTML = (S.codex.length
        ? S.codex.map((c) => `<div class="cx"><b>📜 ${c.title} <button type="button" class="cx-say" title="Hear this entry" aria-label="Hear ${String(c.title).replace(/"/g, '&quot;')}">🔊</button></b><p>${c.text}</p><a href="${codexLink(c.title)}" target="_blank" rel="noopener">Read full chapter →</a></div>`).join('')
        : '<p class="empty">No codex entries — pick up glowing scrolls and finish quests.</p>') + wordsHtml;
      try {
        body.querySelectorAll('.cx-say').forEach((b, n) => {
          b.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const c = S.codex[n];
            if (!c) return;
            speakClip('codex_' + voiceSlug(c.title));
            SFX.play('select');
          });
        });
      } catch (e) {}
    }
  }
  document.querySelectorAll('.panel-tabs button').forEach((b) => b.addEventListener('click', () => renderJournal(b.dataset.tab)));
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => $(b.dataset.close).classList.add('hidden')));
  function toggleJournal() {
    const j = $('journal');
    if (j.classList.contains('hidden')) { renderJournal('quests'); j.classList.remove('hidden'); SFX.play('select'); }
    else j.classList.add('hidden');
  }

  function renderAll() { renderHUD(); }

  /* ---------- input: touch stick + keys ---------- */
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  if (isTouch) $('touch').classList.remove('hidden');
  (function stick() {
    const base = $('stick'), nub = $('nub');
    let id = null, cx = 0, cy = 0;
    function set(e) {
      const r = base.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      const t = e.touches ? e.touches[0] : e;
      let dx = (t.clientX - cx) / 40, dy = (t.clientY - cy) / 40;
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      engine.joy.x = dx; engine.joy.y = dy;
      nub.style.transform = `translate(calc(-50% + ${dx * 30}px), calc(-50% + ${dy * 30}px))`;
    }
    base.addEventListener('touchstart', (e) => { e.preventDefault(); set(e); }, { passive: false });
    base.addEventListener('touchmove', (e) => { e.preventDefault(); set(e); }, { passive: false });
    const end = () => { engine.joy.x = 0; engine.joy.y = 0; nub.style.transform = 'translate(-50%,-50%)'; };
    base.addEventListener('touchend', end);
    base.addEventListener('touchcancel', end);
  })();
  $('btn-act').addEventListener('click', () => { engine.interactEdge = true; });
  engine.onKey = (k) => {
    if (k === 'j') toggleJournal();
    if (k === 'escape') {
      $('journal').classList.add('hidden');
      if (dlg.open) advanceDialogue();
    }
    // quest branch choice: number keys 1/2 pick the reward, E alone never resolves
    if ((k === '1' || k === '2') && pendingBranch) {
      const idx = k === '1' ? 0 : 1;
      resolveBranch(pendingBranch.qid, idx);
    }
  };

  /* ---------- procedural music: a psaltery per era + war-drum ----------
     Generative loops, zero bytes, offline, WebAudio only (existing SFX.tone
     oscillators — no filtered-noise node, no samples). Calm pad crossfades
     with combat drums via update(dt, combat); setMood('sacred') adds a 30s
     high pad (523Hz) on trial solve, then falls back to calm. */
  const Music = {
    // midi roots + scale colors per era
    voice: {
      eden: { root: 60, scale: [0, 2, 4, 7, 9] },
      egypt: { root: 64, scale: [0, 1, 5, 7, 8] },
      galilee: { root: 67, scale: [0, 2, 4, 7, 9] },
      wilderness: { root: 62, scale: [0, 3, 5, 7, 10] },
      exile: { root: 57, scale: [0, 2, 3, 7, 8] },
      church: { root: 72, scale: [0, 2, 4, 7, 9] }
    },
    t: 0, bar: 0, drum: 0, mood: 'calm', sacredT: 0, sacredBar: 0,
    freq(m) { return 440 * Math.pow(2, (m - 69) / 12); },
    // 'calm' | 'tense' | 'sacred'. 'sacred' lasts 30s, then falls back.
    setMood(m) {
      try {
        if (m === 'sacred') { this.mood = 'sacred'; this.sacredT = 30; this.sacredBar = 0; }
        else if (m === 'tense' || m === 'calm') { this.mood = m; if (m !== 'sacred') this.sacredT = 0; }
      } catch (e) {}
    },
    update(dt, combat) {
      if (!S.started || SFX.muted || !SFX.ensure()) return;
      try {
        // sacred expiry: 30s high pad, then calm
        if (this.sacredT > 0) {
          this.sacredT -= dt;
          if (this.sacredT <= 0) { this.sacredT = 0; if (this.mood === 'sacred') this.mood = 'calm'; }
        }
        const tense = combat || this.mood === 'tense';
        const v = this.voice[era().id] || this.voice.eden;
        this.t += dt;
        this.bar -= dt;
        if (this.bar <= 0) {
          this.bar = 2.1;
          const n = SFX.ctx.currentTime;
          // still-waters calm pad: slow sines (174/261Hz ≈ F3/C4) under era root
          SFX.tone(174, n, 2.4, 'sine', 0.022);
          SFX.tone(261, n + 0.05, 2.4, 'sine', 0.02);
          SFX.tone(this.freq(v.root), n, 2.4, 'sine', 0.035);
          SFX.tone(this.freq(v.root + v.scale[2]), n + 0.05, 2.4, 'sine', 0.03);
          SFX.tone(this.freq(v.root + 12), n + 0.1, 2.2, 'triangle', 0.02);
          if (Math.random() < 0.45) {
            const step = v.scale[(Math.random() * v.scale.length) | 0];
            SFX.tone(this.freq(v.root + 12 + step), n + 0.5, 0.9, 'sine', 0.045);
          }
        }
        // sacred mood: high pad 523Hz (C5) shimmer while sacredT runs
        if (this.sacredT > 0) {
          this.sacredBar -= dt;
          if (this.sacredBar <= 0) {
            this.sacredBar = 2.1;
            const n2 = SFX.ctx.currentTime;
            SFX.tone(523, n2, 2.0, 'sine', 0.028);
            SFX.tone(784, n2 + 0.1, 2.0, 'sine', 0.018);
          }
        }
        // war-drums: simple low oscillators (existing style, no noise node)
        if (tense) {
          this.drum -= dt;
          if (this.drum <= 0) {
            this.drum = 0.5;
            SFX.tone(55, SFX.ctx.currentTime, 0.18, 'sine', 0.09);
          }
        }
      } catch (e) {}
    }
  };

  /* ---------- minimap (cached terrain, 5Hz dots) ---------- */
  let MM_TERRAIN = null, MM_ERA = null, MM_LAST = 0;
  function drawMinimap() {
    try {
      const mm = $('minimap');
      if (!mm) return;
      const g = mm.getContext && mm.getContext('2d');
      if (!g) return;
      const e = era();
      const mw = e.map[0].length, mh = e.map.length;
      if (MM_ERA !== e.id || !MM_TERRAIN) {
        MM_TERRAIN = document.createElement('canvas');
        MM_TERRAIN.width = 148;
        MM_TERRAIN.height = 110;
        const t2 = MM_TERRAIN.getContext('2d');
        const sx = 148 / mw, sy = 110 / mh;
        for (let y = 0; y < mh; y++) {
          for (let x = 0; x < mw; x++) {
            const ch = e.map[y][x];
            if (ch === '~') t2.fillStyle = '#2a6f97';
            else if (ch === '#' || ch === 'T' || ch === 'P') t2.fillStyle = 'rgba(255,255,255,0.16)';
            else if (ch === 'H' || ch === 'N') t2.fillStyle = 'rgba(255,215,130,0.55)';
            else if (ch === 'o') t2.fillStyle = '#c4b5fd';
            else continue;
            t2.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
          }
        }
        MM_ERA = e.id;
        MM_LAST = 0;
      }
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
      if (now - MM_LAST < 200) return;
      MM_LAST = now;
      const sx = 148 / mw, sy = 110 / mh;
      g.clearRect(0, 0, 148, 110);
      g.drawImage(MM_TERRAIN, 0, 0);
      const dot = (wx, wy, c, r) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc((wx / TS / mw) * 148, (wy / TS / mh) * 110, r || 2, 0, 6.2832);
        g.fill();
      };
      for (const n of (e.npcs || [])) dot((n.x + 0.5) * TS, (n.y + 0.5) * TS, '#ffffff', 2);
      for (const f of FOES) dot(f.x, f.y, '#e63946', 2);
      const pp = portalPos();
      if (pp) {
        const pr = 3 + Math.sin(engine.t * 4) * 1.2;
        g.strokeStyle = '#ffd166';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc((pp.x / TS / mw) * 148, (pp.y / TS / mh) * 110, pr + 2, 0, 6.2832);
        g.stroke();
      }
      const tgt = objectiveTarget();
      if (tgt) {
        g.strokeStyle = '#f0f';
        g.lineWidth = 1.5;
        const mrx = (tgt.x / TS / mw) * 148, mry = (tgt.y / TS / mh) * 110;
        g.beginPath();
        g.arc(mrx, mry, 4 + Math.sin(engine.t * 5), 0, 6.2832);
        g.stroke();
      }
      // pilgrim arrow
      const px = (S.player.x / TS / mw) * 148, py = (S.player.y / TS / mh) * 110;
      const ang = S.player.dir === 'l' ? Math.PI : S.player.dir === 'r' ? 0 : S.player.dir === 'u' ? -Math.PI / 2 : Math.PI / 2;
      g.save();
      g.translate(px, py);
      g.rotate(ang);
      g.fillStyle = '#ffd166';
      g.beginPath();
      g.moveTo(5, 0); g.lineTo(-3, -3.5); g.lineTo(-3, 3.5);
      g.closePath(); g.fill();
      g.restore();
    } catch (e2) {}
  }

  /* ---------- menu ---------- */
  function openMenu() {
    try {
      ensureVoiceRow();
      $('set-vol').value = SET.vol;
      $('set-vol-v').textContent = SET.vol;
      document.querySelectorAll('#set-speed button').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === SET.speed));
      const mo = $('set-motion');
      mo.textContent = SET.motion ? 'On' : 'Off';
      mo.classList.toggle('on', !!SET.motion);
      try {
        const vb = $('voice-toggle');
        if (vb) { vb.textContent = AtlasVoice.enabled ? 'On' : 'Off'; vb.classList.toggle('on', !!AtlasVoice.enabled); }
      } catch (e) {}
      const w = $('set-wipe');
      w.classList.remove('arm');
      w.textContent = 'Reset…';
      $('menu').classList.remove('hidden');
      SFX.play('select');
    } catch (e) {}
  }
  $('btn-menu').addEventListener('click', openMenu);
  $('set-vol').addEventListener('input', (e) => {
    SET.vol = Number(e.target.value) || 0;
    $('set-vol-v').textContent = SET.vol;
    saveSettings();
    applySettings();
  });
  document.querySelectorAll('#set-speed button').forEach((b) => b.addEventListener('click', () => {
    SET.speed = Number(b.dataset.v) || 0;
    saveSettings();
    openMenu();
    SFX.play('select');
  }));
  $('set-motion').addEventListener('click', () => {
    SET.motion = !SET.motion;
    saveSettings();
    applySettings();
    openMenu();
  });
  $('set-wipe').addEventListener('click', () => {
    const w = $('set-wipe');
    if (!w.classList.contains('arm')) {
      w.classList.add('arm');
      w.textContent = 'Really erase?';
      setTimeout(() => { try { w.classList.remove('arm'); w.textContent = 'Reset…'; } catch (e) {} }, 3000);
      return;
    }
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    location.reload();
  });

  /* ---------- attract mode (living title backdrop) ---------- */
  function attractFrame() {
    try {
      const ae = eras()[0];
      const mw = ae.map[0].length * TS;
      const span = Math.max(0, mw - 960);
      const acam = {
        x: span * (0.5 + 0.5 * Math.sin(engine.t * 0.06)),
        y: 40 + Math.sin(engine.t * 0.09) * 20
      };
      const ctx = engine.ctx;
      engine.sky(960, 600, ae.sky);
      engine.drawGround(ae, acam);
      for (const n of (ae.npcs || [])) {
        const nx = (n.x + 0.5) * TS - acam.x, ny = (n.y + 0.5) * TS - acam.y;
        engine.drawPerson(nx, ny, { color: n.color, hood: '#5a3d5a', dir: 'd', phase: engine.t * 3 + n.x, moving: false });
        engine.drawBadge(nx, ny, n.emoji, null);
      }
      engine.drawProps(ae, acam);
      engine.vignette(960, 600);
    } catch (e) {}
  }
  /* ---------- dash (Space): 130px burst, iframes, cooldown) ---------- */
  function tryDash() {
    const p = S.player;
    if ((p.dashCD || 0) > 0) return;
    p.dashCD = levelPerks().dashCD;
    let vx = 0, vy = 0;
    try {
      const ax = engine.axis();
      if (ax.x || ax.y) {
        const m = Math.hypot(ax.x, ax.y) || 1;
        vx = ax.x / m; vy = ax.y / m;
      }
    } catch (e) {}
    if (!vx && !vy) {
      vx = p.dir === 'l' ? -1 : p.dir === 'r' ? 1 : 0;
      vy = p.dir === 'u' ? -1 : p.dir === 'd' ? 1 : 0;
    }
    if (Math.abs(vx) > Math.abs(vy)) p.dir = vx > 0 ? 'r' : 'l';
    else if (vx || vy) p.dir = vy > 0 ? 'd' : 'u';
    engine.moveBody(era(), p, vx * 130, vy * 130);
    p.iframes = Math.max(p.iframes || 0, 0.35);
    p.dashT = 0.35;
    p.moving = true;
    p.phase += 2;
    engine.burst(p.x, p.y, ['#fff7d6', '#ffd166', '#ffffff'], 14, 160);
    SFX.play('dash');
    engine.moveTarget = null;
  }
  /* ---------- main loop ---------- */
  let last = 0, cam = { x: 0, y: 0 }, autosave = 0;
  let strideT = 0, strideAlt = false, weatherT = 0;
  /* Era weather (visual only, zero gameplay): ambient drift pushed as plain
     particles — stepParticles integrates vx/vy/life/decay generically, so
     custom pushes render via drawParticles with no engine change. */
  function weatherSpec(id) {
    if (id === 'egypt') return { colors: ['rgba(222,184,135,0.5)', 'rgba(210,170,120,0.45)'], vx: 30, vy: 8, life: 2.2, decay: 0.45, r: 2 };
    if (id === 'wilderness') return { colors: ['rgba(255,150,60,0.55)', 'rgba(255,120,40,0.5)'], vx: 8, vy: -45, life: 2.0, decay: 0.5, r: 2 };
    if (id === 'exile') return { colors: ['rgba(150,150,150,0.5)', 'rgba(255,140,50,0.5)'], vx: -6, vy: -30, life: 2.2, decay: 0.45, r: 2 };
    if (id === 'creeds' || id === 'reformation') return { colors: ['rgba(255,255,255,0.55)', 'rgba(230,235,255,0.5)'], vx: 6, vy: 22, life: 2.6, decay: 0.38, r: 2 };
    return { colors: ['rgba(180,220,150,0.5)', 'rgba(255,180,200,0.5)'], vx: 10, vy: 18, life: 2.4, decay: 0.42, r: 2 };
  }
  let FPS_EMA = 60, LOW_T = 0, HIGH_T = 0;
  // Menu performance readout: one ticker (v0.7 fix — this used to live
  // inside frame() and spawned a new interval every frame).
  setInterval(() => {
    try {
      if ($('menu').classList.contains('hidden')) return;
      const f = $('set-fps');
      if (f) f.textContent = Math.round(FPS_EMA) + ' fps · ' + (engine.lowQ ? 'balanced' : 'full');
    } catch (e) {}
  }, 500);
  function frame(now) {
  applySettings();
  requestAnimationFrame(frame);
    const rawDt = (now - last) / 1000 || 0.016;
    const dt = Math.min(0.05, rawDt);
    last = now;
    engine.t += dt;
    // Hit-stop: fighters freeze on adt=0 while particles/camera/music run on
    // full dt (literature: freeze fighters only, never total time_scale=0).
    let adt = dt;
    if (HITSTOP > 0) {
      HITSTOP -= rawDt;
      if (HITSTOP > 0) adt = 0;
      else HITSTOP = 0;
    }
    // adaptive quality: sustained <45fps sheds load, >55fps restores it
    if (rawDt > 0) {
      FPS_EMA = FPS_EMA * 0.95 + (1 / Math.min(0.25, rawDt)) * 0.05;
      if (FPS_EMA < 45) { LOW_T += dt; HIGH_T = 0; } else if (FPS_EMA > 55) { HIGH_T += dt; LOW_T = 0; }
      else { LOW_T = 0; HIGH_T = 0; }
      if (LOW_T > 2 && !engine.lowQ) { engine.lowQ = true; LOW_T = 0; }
      if (HIGH_T > 5 && engine.lowQ) { engine.lowQ = false; HIGH_T = 0; }
    }
    if (!S.started) { attractFrame(); return; }
    const e = era();
    const uiBusy = dlg.open || !$('journal').classList.contains('hidden') || !$('trial').classList.contains('hidden') || !$('scroll').classList.contains('hidden');

    // click-to-move
    const click = engine.takeClick();
    if (click && !uiBusy && S.started) {
      engine.moveTarget = { x: click.x + cam.x, y: click.y + cam.y };
    }
    if (engine.takeInteract()) {
      if (!S.started || !$('title').classList.contains('hidden')) {
        // title screen consumes its own buttons; ignore world input
      } else if (!$('scroll').classList.contains('hidden')) {
        closeScroll();
      } else if (uiBusy) {
        if (dlg.open) advanceDialogue();
      } else {
        engine.moveTarget = null;
        interact();
      }
    }
    if (engine.takeDash()) {
      const titleHidden = $('title').classList.contains('hidden');
      const scrollOpen = !$('scroll').classList.contains('hidden');
      if (!S.started || !titleHidden) {
        // title screen: ignore world dash
      } else if (scrollOpen) {
        closeScroll();
      } else if (uiBusy) {
        if (dlg.open) advanceDialogue();
      } else {
        tryDash();
      }
    }

    const p = S.player;
    if (S.started && !uiBusy) {
      if (p.iframes > 0) p.iframes -= adt;
      if ((p.dashT || 0) > 0) p.dashT -= adt;
      if (p.swingCD > 0) p.swingCD -= adt;
      if (p.swingT > 0) p.swingT -= adt;
      if (p.dashCD > 0) p.dashCD -= adt;
      const sprint = !!(engine.keys && engine.keys['shift']);
      const perks = levelPerks();
      const SPD = sprint ? perks.sprint : perks.speed;
      const ax = engine.axis();
      let dx = ax.x * SPD * adt, dy = ax.y * SPD * adt;
      if ((ax.x || ax.y) && engine.moveTarget) engine.moveTarget = null;
      if (!ax.x && !ax.y && engine.moveTarget) {
        const vx = engine.moveTarget.x - p.x, vy = engine.moveTarget.y - p.y;
        const d = Math.hypot(vx, vy);
        if (d < 6) engine.moveTarget = null;
        else { dx = (vx / d) * SPD * adt; dy = (vy / d) * SPD * adt; }
      }
      if (dx || dy) {
        engine.moveBody(e, p, dx, 0);
        engine.moveBody(e, p, 0, dy);
        p.moving = true;
        p.phase += adt * 11;
        if (Math.abs(dx) > Math.abs(dy)) p.dir = dx > 0 ? 'r' : 'l';
        else p.dir = dy > 0 ? 'd' : 'u';
        // footsteps: alternate two quiet knocks every 0.34s while moving
        // ('step' mapping untouched — quest toasts keep codex.ogg)
        strideT -= adt;
        if (strideT <= 0) {
          strideT = 0.34;
          strideAlt = !strideAlt;
          try { SFX.play(strideAlt ? 'stride1' : 'stride2'); } catch (err) {}
        }
      } else { p.moving = false; strideT = 0; }
      // portal pad travel
      if (S.portals[e.id] && onPortalPad() && !travel._cd) {
        travel._cd = true;
        setTimeout(() => { travel._cd = false; }, 2000);
        travel();
      }
      // shadows hunt; war-drums answer (actors on hit-stop dt, music realtime)
      const combat = updateFoes(adt);
      updateShots(adt);
      Music.update(dt, combat);
    } else p.moving = false;

    // camera
    const mw = e.map[0].length * TS, mh = e.map.length * TS;
    cam.x = clamp(p.x - 480, 0, Math.max(0, mw - 960));
    cam.y = clamp(p.y - 300, 0, Math.max(0, mh - 600));
    if (SHAKE > 0) {
      SHAKE -= dt;
      cam.x += (Math.random() - 0.5) * 22 * SHAKE;
      cam.y += (Math.random() - 0.5) * 22 * SHAKE;
    }

    // era weather: 2 ambient drift particles every 0.4s at random
    // screen-top pos, cap 40 weather alive, skipped under reduced-motion
    if (S.started && !uiBusy && !reduced()) {
      weatherT -= dt;
      if (weatherT <= 0) {
        weatherT = 0.4;
        try {
          let wAlive = 0;
          for (const q of engine.particles) if (q.w) { if (++wAlive >= 40) break; }
          if (wAlive + 2 <= 40) {
            const ws = weatherSpec(e.id);
            for (let i = 0; i < 2; i++) {
              engine.particles.push({
                x: cam.x + Math.random() * 960, y: cam.y + Math.random() * 120,
                vx: ws.vx + (Math.random() - 0.5) * 14, vy: ws.vy + (Math.random() - 0.5) * 10,
                life: ws.life, decay: ws.decay, r: ws.r + Math.random(),
                c: ws.colors[(Math.random() * ws.colors.length) | 0], w: 1
              });
            }
          }
        } catch (err) {}
      }
    }

    // draw
    const ctx = engine.ctx;
    // Presentation layer: an animated era backdrop takes the place of the flat
    // sky, then the world draws on top of it. Guarded so probes and jsdom see
    // no change, and motion-reduced users get one static frame.
    try {
      const cv = engine.ctx && engine.ctx.canvas;
      if (window.atlasFX && cv && cv.width > 0) {
        if (!window.atlasFX._mounted) { window.atlasFX.mount(cv); window.atlasFX._mounted = true; }
        if (window.atlasFX._era !== S.eraIdx) { window.atlasFX.setEra(S.eraIdx); window.atlasFX._era = S.eraIdx; }
    if (window.atlasMusic && window.atlasMusic.era !== S.eraIdx) { window.atlasMusic.setEra(S.eraIdx); }
        var fxDt = Math.min(0.05, engine.dt || 0.016);
        var fxP = { x: p.x - cam.x, y: p.y - cam.y };
        window.atlasFX.frame(cv.width, cv.height, fxDt, fxP);
      }
    } catch (e) {}
    // The presentation layer supplies its own animated sky, so the flat one
    // would paint over the parallax silhouettes it just drew.
    if (!(window.atlasFX && window.atlasFX._mounted)) engine.sky(960, 600, e.sky);
    engine.drawGround(e, cam);
    // relics (Kenney glow sprite aura when loaded, emoji always drawn)
    let relicGlow = null;
    try { relicGlow = (engine.glow64 && engine.glow64()) || engine.sprite('glow'); } catch (e) {}
    for (const r of (e.relics || [])) {
      if (S.relics.includes(r.id)) continue;
      const rx = (r.x + 0.5) * TS - cam.x, ry = (r.y + 0.5) * TS - cam.y + Math.sin(engine.t * 3 + r.x) * 3;
      if (relicGlow) {
        try {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.55 + 0.2 * Math.sin(engine.t * 3 + r.x);
          ctx.drawImage(relicGlow, rx - 16, ry - 16, 32, 32);
          ctx.restore();
        } catch (e) {}
      }
      ctx.fillStyle = 'rgba(255,215,130,0.25)';
      ctx.beginPath(); ctx.arc(rx, ry, 11, 0, 6.2832); ctx.fill();
      const isCodex = !!r.codex;
      const isFood = /🍈|🍇|🍎|🌾|🎋|🍞|🐟|🥖|💧/.test(r.emoji || '');
      if (isCodex) { ctx.fillStyle = '#e8d5a3'; ctx.strokeStyle = '#8a6f4d'; ctx.lineWidth = 1; try { ctx.beginPath(); ctx.roundRect(rx - 8, ry - 7, 16, 14, 3); ctx.fill(); ctx.stroke(); } catch (e2) { ctx.fillRect(rx - 8, ry - 7, 16, 14); } ctx.beginPath(); ctx.moveTo(rx - 8, ry - 2); ctx.lineTo(rx + 8, ry - 2); ctx.moveTo(rx - 8, ry + 3); ctx.lineTo(rx + 8, ry + 3); ctx.stroke(); }
      else if (isFood) { ctx.fillStyle = '#6fbf5f'; ctx.beginPath(); ctx.arc(rx, ry, 8, 0, 6.2832); ctx.fill(); ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(rx + 4, ry - 7, 5, 3.6, 5.2); ctx.stroke(); }
      else { const st = engine.sprite('star'); if (st) { try { ctx.drawImage(st, rx - 9, ry - 9, 18, 18); } catch (e2) {} } else { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(rx, ry - 9); ctx.lineTo(rx + 7, ry); ctx.lineTo(rx, ry + 9); ctx.lineTo(rx - 7, ry); ctx.closePath(); ctx.fill(); } }
      ctx.font = '17px serif'; ctx.textAlign = 'center';
      try { ctx.fillText(r.emoji, rx, ry + 6); } catch (err) {}
    }
    // npcs (y-sorted with player)
    const actors = (e.npcs || []).map((n) => ({ y: (n.y + 0.5) * TS, n }));
    actors.push({ y: p.y, me: true });
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) {
      // Ground contact shadow — the strongest cheap 2.5D cue. Foes already
      // have one in drawFoes; without it the player and NPCs read as decals.
      ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000';
      if (a.me) { ctx.beginPath(); ctx.ellipse(p.x - cam.x, p.y + 9, 13, 5, 0, 0, 6.2832); ctx.fill(); }
      else { const sx = (a.n.x + 0.5) * TS - cam.x, sy = (a.n.y + 0.5) * TS - cam.y;
             ctx.beginPath(); ctx.ellipse(sx, sy + 9, 11, 4, 0, 0, 6.2832); ctx.fill(); }
      ctx.restore();
      if (a.me) {
        // mercy blink while invulnerable
        if (!(p.iframes > 0 && Math.floor(engine.t * 12) % 2 === 0)) {
          engine.drawPerson(p.x - cam.x, p.y - cam.y, { color: '#4a4e9e', hood: '#2b2d6e', dir: p.dir, phase: p.phase, moving: p.moving, item: '🎒' });
        }
      } else {
        const n = a.n;
        const nx = (n.x + 0.5) * TS - cam.x, ny = (n.y + 0.5) * TS - cam.y;
        const hop = n.animal ? Math.abs(Math.sin(engine.t * 4 + n.x)) * 3 : 0;
        engine.drawPerson(nx, ny - hop, {
          color: n.color, hood: n.animal ? null : '#5a3d5a', hair: '#4a3728',
          dir: 'd', phase: engine.t * 3 + n.x, moving: !!n.animal,
          item: n.animal ? null : '📖'
        });
        engine.drawBadge(nx, ny - hop, n.emoji, npcMarker(n));
      }
    }
    engine.drawProps(e, cam);
    drawFoes(cam);
    drawShots(cam);
    // guidance layer: E-prompt above the pilgrim + golden compass arrow
    if (S.started && !uiBusy) {
      const ctx = engine.ctx;
      const px = p.x - cam.x, py = p.y - cam.y;
      const pr = promptFor();
      if (pr) {
        ctx.font = 'bold 12px Georgia, serif';
        const wpx = ctx.measureText(pr).width + 16;
        ctx.fillStyle = 'rgba(8,6,26,0.85)';
        ctx.strokeStyle = 'rgba(255,215,130,0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(px - wpx / 2, py - 44, wpx, 20, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe9b0';
        ctx.textAlign = 'center';
        ctx.fillText(pr, px, py - 30);
      }
      const tgt = objectiveTarget();
      if (tgt) {
        const dx = tgt.x - p.x, dy = tgt.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 70) {
          const a = Math.atan2(dy, dx);
          const ax = px + Math.cos(a) * 30, ay = py + Math.sin(a) * 30;
          const pulse = 0.65 + 0.35 * Math.sin(engine.t * 4);
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(a);
          ctx.globalAlpha = pulse;
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.moveTo(10, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7);
          ctx.closePath(); ctx.fill();
          ctx.restore();
          ctx.globalAlpha = 1;
        }
      }
    }
    engine.stepParticles(dt);
    engine.drawParticles(cam);
    try { if (engine.drawTextPops) engine.drawTextPops(cam); } catch (e) {}
    drawMinimap();
    // dynamic player light: cached glow sprite (no per-frame gradient allocs),
    // flicker via alpha ±0.02, static under reduced-motion
    try {
      const lx = p.x - cam.x, ly = p.y - cam.y, LR = 190;
      const flick = reduced() ? 0.10 : 0.10 + Math.sin(engine.t * 7 + p.x * 0.05) * 0.02;
      const lc = engine.ctx;
      let spr = null;
      try { spr = engine.glow64 ? engine.glow64() : null; } catch (e2) {}
      lc.save();
      try { lc.globalCompositeOperation = 'lighter'; } catch (e2) {}
      if (spr) {
        lc.globalAlpha = Math.max(0.03, flick);
        lc.drawImage(spr, lx - LR, ly - LR, LR * 2, LR * 2);
      } else {
        const lg = lc.createRadialGradient(lx, ly, 0, lx, ly, LR);
        lg.addColorStop(0, 'rgba(255,220,150,' + flick.toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(255,220,150,0)');
        lc.fillStyle = lg;
        lc.fillRect(lx - LR, ly - LR, LR * 2, LR * 2);
      }
      lc.restore();
    } catch (e) {}
    engine.vignette(960, 600);

    autosave += dt;
    if (autosave > 10) { autosave = 0; if (S.started) save(); }
  }

  /* ---------- boot ---------- */
  $('btn-start').addEventListener('click', () => {
    S = freshState();
    S.started = true;
    placePlayer();
    spawnFoes();
    S.seen[era().id] = 1;
    save();
    $('title').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('timeline').classList.remove('hidden');
    renderAll();
    SFX.play('quest');
    openDialogue(
      { id: 'chronicler', name: 'The Chronicler', emoji: '🧭' },
      ['So. A new traveler walks the ages.', 'Move with WASD or arrows — hold Shift to sprint, Space to dash — or tap where you wish to go. Press E beside glowing things.', 'One law of these lands, pilgrim: every gift here is GIVEN, never earned — received by living trust that follows. Your walking is thanks, not payment. Find the Keeper. The Garden needs you.'],
      null
    );
  });
  if (load()) $('btn-continue').classList.remove('hidden');
  $('btn-continue').addEventListener('click', () => {
    S.started = true;
    if (S.player.maxHearts == null) S.player.maxHearts = 3;
    if (!S.player.hearts) S.player.hearts = Math.min(S.player.maxHearts, 3);
    if (S.player.dashCD == null) S.player.dashCD = 0;
    S.seen = S.seen || {};
    S.seen[era().id] = 1;
    spawnFoes();
    $('title').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('timeline').classList.remove('hidden');
    renderAll();
    toast(`⤺ Welcome back — ${era().name}`);
  });
  $('btn-roam').addEventListener('click', () => $('victory').classList.add('hidden'));

  // final trial → victory wiring happens in pickCard via travel(); patch: if no next era, celebrate
  const _travel = travel;
  travel = function () {
    const e = era();
    if (!e.next) {
      if (S.won) return;
      S.won = true;
      SFX.play('done');
      engine.burst(S.player.x, S.player.y, ['#ffd166', '#fff7d6', '#f9c74f'], 60, 220);
      S.light += 25;
      refreshLevel();
      save();
      renderHUD();
      $('victory-stats').textContent = `Level ${S.level} · ${S.light} 🕯️ · ${S.relics.length} relics · ${S.codex.length} codex entries`;
      setTimeout(() => $('victory').classList.remove('hidden'), 900);
      return;
    }
    _travel();
  };

  // expose for tests
  window.AtlasGame = {
    state: () => S, engine, interact, openTrial, SFX, Music,
    settings: () => SET,
    perf: () => ({ fps: Math.round(FPS_EMA), lowQ: !!engine.lowQ }),
    foes: () => FOES,
    shots: () => SHOTS,
    combatInfo() { return { combo: COMBO.n || 0, best: COMBO.best || 0, level: S.level, perks: levelPerks(), dodges: perfectDodges || 0 }; },
    shareCode() { try { return pilgrimCode(); } catch (e) { return ''; } },
    padInfo() { try { return { gamepad: !!(navigator.getGamepads && [...navigator.getGamepads()].some((g) => g && g.connected)) }; } catch (e) { return { gamepad: false }; } },
    branchInfo() { return pendingBranch ? { qid: pendingBranch.qid, options: getBranch(pendingBranch.qid).options.map((o) => o.id) } : null; },
    chooseBranch(i) { if (pendingBranch) resolveBranch(pendingBranch.qid, i); },
    targetInfo() {
      const t = objectiveTarget();
      const pr = !S.started ? null : promptFor();
      return { target: t, prompt: pr };
    },
    goto(i) { dismissScrollSilent(); S.eraIdx = i; S.unlocked = Math.max(S.unlocked, i); S.seen[era().id] = 1; placePlayer(); spawnFoes(); renderAll(); }
  };
  try { ensureVoiceRow(); } catch (e) {}
  requestAnimationFrame(frame);
})();
