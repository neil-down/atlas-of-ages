/* Atlas of Ages — engine: loop, camera, input, tiles, sprites, particles. */
(function () {
  'use strict';

  const SOLID = new Set(['#', '~', 'T', 'R', 'H', 'N', 'W', 'A', 'F', 'B', 'P']);
  const T = { W: 960, H: 600, TILE: 24 };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  class Engine {
    constructor(canvas) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.keys = {};
      this.joy = { x: 0, y: 0 };
      this.interactEdge = false;
      this.dashEdge = false;
      this.moveTarget = null; // click-to-move (world px)
      this.t = 0;
      this.particles = [];
      this.textPops = [];
      this.onInteract = null;
      // Vendored Kenney CC0 sprites (offline precached): glow/star for
      // particles and pickups, slash for swing arcs. Guarded: jsdom never
      // fires onload so sprite() returns null and all call sites fall back
      // to canvas shapes/emoji. Never throws.
      this._sprites = {};
      try {
        const files = { glow: 'assets/vendor/art/glow.png', slash: 'assets/vendor/art/slash.png', star: 'assets/vendor/art/star.png' };
        for (const k of Object.keys(files)) {
          try {
            const img = new window.Image();
            img.decoding = 'async';
            img.src = files[k];
            this._sprites[k] = img;
          } catch (e) {}
        }
      } catch (e) {}
      this.bind();
    }

    sprite(k) {
      try {
        const img = this._sprites && this._sprites[k];
        if (img && img.complete && img.naturalWidth > 0) return img;
      } catch (e) {}
      return null;
    }

    // Pre-scaled 64px glow (perf): drawing 512px sources per particle kills
    // software renderers. Built once on first use after load; all per-frame
    // glow draws (particles, relics, lantern) share it. Null until loaded.
    glow64() {
      try {
        if (this._glow64) return this._glow64;
        const g = this.sprite('glow');
        if (!g) return null;
        const cv = document.createElement('canvas');
        cv.width = 64; cv.height = 64;
        const c2 = cv.getContext('2d');
        if (!c2) return null;
        c2.drawImage(g, 0, 0, 64, 64);
        this._glow64 = cv;
        return cv;
      } catch (e) { return null; }
    }

    bind() {
      window.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
        if (!e.repeat) {
          this.keys[k] = true;
          if (k === 'e' || k === 'enter') this.interactEdge = true;
          if (k === ' ') this.dashEdge = true;
          if (this.onKey) this.onKey(k);
        }
      });
      window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
      this.cv.addEventListener('pointerdown', (e) => {
        const r = this.cv.getBoundingClientRect();
        const sx = T.W / r.width, sy = T.H / r.height;
        this._click = { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
      });
    }

    takeClick() { const c = this._click; this._click = null; return c; }
    takeInteract() { const v = this.interactEdge; this.interactEdge = false; return v; }
    takeDash() { const v = this.dashEdge; this.dashEdge = false; return v; }

    // Gamepad (built-in Gamepad API, no deps, fully guarded): standard-mapped
    // left stick / d-pad moves, A(0) interacts, B(1)/RT(7) dashes. Polled in
    // axis() so keyboard + touch + gamepad compose. jsdom/CI: getGamepads
    // missing or empty → zero contribution, keyboard-only smoke unaffected.
    pad() {
      try {
        const gps = (navigator.getGamepads && navigator.getGamepads()) || [];
        for (const gp of gps) {
          if (!gp || !gp.connected) continue;
          const dz = (v) => (Math.abs(v) > 0.25 ? v : 0);
          let x = 0, y = 0;
          try {
            x += dz(gp.axes[0] || 0);
            y += dz(gp.axes[1] || 0);
            const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
            if (b(14)) x -= 1;
            if (b(15)) x += 1;
            if (b(12)) y -= 1;
            if (b(13)) y += 1;
            if (b(0) && !this._padA) this.interactEdge = true;
            if ((b(1) || b(7)) && !this._padB) this.dashEdge = true;
            this._padA = b(0);
            this._padB = b(1) || b(7);
          } catch (e) {}
          return { x, y };
        }
      } catch (e) {}
      return { x: 0, y: 0 };
    }

    // Haptics (built-in navigator.vibrate, mobile only, guarded no-op on
    // desktop/CI): buzz(80) on hurt, (20) pickup, (40) quest. Never throws.
    buzz(ms) {
      try {
        if (navigator.vibrate) navigator.vibrate(ms);
      } catch (e) {}
    }

    axis() {
      let x = 0, y = 0;
      const k = this.keys;
      if (k['a'] || k['arrowleft']) x -= 1;
      if (k['d'] || k['arrowright']) x += 1;
      if (k['w'] || k['arrowup']) y -= 1;
      if (k['s'] || k['arrowdown']) y += 1;
      x += this.joy.x; y += this.joy.y;
      try {
        const gp = this.pad();
        x += gp.x; y += gp.y;
      } catch (e) {}
      const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      return { x, y };
    }

    solidAt(era, tx, ty) {
      if (ty < 0 || ty >= era.map.length || tx < 0 || tx >= era.map[0].length) return true;
      return SOLID.has(era.map[ty][tx]);
    }

    moveBody(era, b, dx, dy) {
      // axis-separated AABB slide, body radius 7px
      const r = 7;
      let nx = b.x + dx;
      if (!this.circleHit(era, nx, b.y, r)) b.x = nx; else { nx = b.x; }
      let ny = b.y + dy;
      if (!this.circleHit(era, nx, ny, r)) b.y = ny;
      return nx !== b.x || true;
    }

    circleHit(era, x, y, r) {
      const ts = T.TILE;
      const x0 = Math.floor((x - r) / ts), x1 = Math.floor((x + r) / ts);
      const y0 = Math.floor((y - r) / ts), y1 = Math.floor((y + r) / ts);
      for (let ty = y0; ty <= y1; ty++)
        for (let tx = x0; tx <= x1; tx++)
          if (this.solidAt(era, tx, ty)) {
            const cx = clamp(x, tx * ts, tx * ts + ts), cy = clamp(y, ty * ts, ty * ts + ts);
            if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
          }
      return false;
    }

    burst(x, y, colors, n, spd) {
      for (let i = 0; i < (n || 12); i++) {
        const a = Math.random() * Math.PI * 2, s = (spd || 90) * (0.4 + Math.random());
        this.particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
          life: 1, decay: 1 + Math.random(), r: 1.5 + Math.random() * 2.5,
          c: colors[(Math.random() * colors.length) | 0]
        });
      }
      if (this.particles.length > (this.lowQ ? 120 : 220)) this.particles.splice(0, this.particles.length - (this.lowQ ? 120 : 220));
    }

    stepParticles(dt) {
      const ps = this.particles;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) ps.splice(i, 1);
      }
      // floating damage numbers: rise 40px/s, fade over 0.9s
      for (let i = this.textPops.length - 1; i >= 0; i--) {
        const t = this.textPops[i];
        t.y -= 40 * dt;
        t.life -= dt;
        if (t.life <= 0) this.textPops.splice(i, 1);
      }
    }

    textPop(x, y, str, color) {
      try {
        this.textPops.push({ x, y, str: String(str), c: color || '#fff', life: 0.9, max: 0.9 });
        if (this.textPops.length > 30) this.textPops.splice(0, this.textPops.length - 30);
      } catch (e) {}
    }

    drawTextPops(cam) {
      if (!this.textPops || !this.textPops.length) return;
      const ctx = this.ctx;
      try {
        ctx.save();
        ctx.font = 'bold 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const t of this.textPops) {
          const a = Math.max(0, Math.min(1, t.life / 0.9));
          ctx.globalAlpha = a;
          const sx = t.x - cam.x, sy = t.y - cam.y;
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(0,0,0,0.7)';
          try { ctx.strokeText(t.str, sx, sy); } catch (e) {}
          ctx.fillStyle = t.c;
          try { ctx.fillText(t.str, sx, sy); } catch (e) {}
        }
        ctx.restore();
        ctx.globalAlpha = 1;
        try { ctx.textBaseline = 'alphabetic'; } catch (e) {}
      } catch (e) {}
    }

    tileAt(era, tx, ty) {
      if (ty < 0 || ty >= era.map.length || tx < 0 || tx >= era.map[0].length) return '#';
      return era.map[ty][tx];
    }

    /* Per-era ground texture baked into the static layer once per era.
       A 1px bevel makes each tile read as a raised block, and each age gets
       its own marks (grass, sand ripples, stone joints) so the world stops
       looking like an untextured checkerboard. Purely visual; no gameplay. */
    paintGroundTexture(g, era, ch, tx, ty, px, py, ts) {
      if (ch === '~') return;
      var h = function (n) {
        var v = (Math.imul(tx, 374761393) + Math.imul(ty, 668265263) + Math.imul(n, 2246822519)) | 0;
        v = Math.imul(v ^ (v >>> 13), 1274126177);
        return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
      };
      g.fillStyle = 'rgba(255,255,255,0.045)';
      g.fillRect(px, py, ts, 1); g.fillRect(px, py, 1, ts);
      g.fillStyle = 'rgba(0,0,0,0.11)';
      g.fillRect(px, py + ts - 1, ts, 1); g.fillRect(px + ts - 1, py, 1, ts);
      var id = era.id, i, x, y;
      if (id === 'eden' || id === 'galilee') {
        g.strokeStyle = 'rgba(150,215,140,0.22)'; g.lineWidth = 1;
        for (i = 0; i < 3; i++) {
          x = px + 3 + h(i) * (ts - 6); y = py + 4 + h(i + 7) * (ts - 8);
          g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x, y); g.lineTo(x + 2, y - 2); g.stroke();
        }
      } else if (id === 'egypt' || id === 'wilderness') {
        g.strokeStyle = 'rgba(255,225,170,0.17)'; g.lineWidth = 1;
        for (i = 0; i < 2; i++) {
          y = py + 6 + h(i) * 12;
          g.beginPath(); g.moveTo(px + 3, y); g.quadraticCurveTo(px + 12, y - 2, px + 21, y); g.stroke();
        }
      } else {
        g.strokeStyle = 'rgba(0,0,0,0.17)'; g.lineWidth = 1;
        y = py + 12;
        g.beginPath(); g.moveTo(px + 2, y); g.lineTo(px + ts - 3, y); g.stroke();
        x = px + 6 + Math.floor(h(3) * 3) * 6;
        g.beginPath(); g.moveTo(x, py + 2); g.lineTo(x, y - 1); g.stroke();
      }
    }

    /* Static world cache: everything that never animates is pre-rendered
       once per era into an offscreen canvas. Dynamic tiles (water shimmer,
       flames, portal pulse, flower twinkle) are drawn live on top. */
    buildStatic(era) {
      try {
        const ts = T.TILE;
        const mw = era.map[0].length * ts, mh = era.map.length * ts;
        const cv = document.createElement('canvas');
        cv.width = mw; cv.height = mh;
        const g = cv.getContext('2d');
        if (!g) return;
        for (let ty = 0; ty < era.map.length; ty++) {
          for (let tx = 0; tx < era.map[0].length; tx++) {
            const ch = era.map[ty][tx];
            const px = tx * ts, py = ty * ts;
            const alt = (tx + ty) % 2 === 0;
            if (ch === '~') {
              g.fillStyle = era.water;
              g.fillRect(px, py, ts, ts);
            } else {
              g.fillStyle = alt ? era.ground[0] : era.ground[1];
              g.fillRect(px, py, ts, ts);
              this.paintGroundTexture(g, era, ch, tx, ty, px, py, ts);
              if (ch === ',' || ch === '*') {
                g.fillStyle = 'rgba(0,0,0,0.12)';
                g.fillRect(px + 5, py + 14, 3, 5);
                g.fillRect(px + 14, py + 10, 3, 6);
              }
            }
          }
        }
        // static props (everything except animated F/A flames)
        const keepT = this.t;
        this.t = 0;
        const realCtx = this.ctx;
        this.ctx = g;
        const DYN = new Set(['~', '*', 'o', 'F', 'A']);
        for (let ty = 0; ty < era.map.length; ty++) {
          for (let tx = 0; tx < era.map[0].length; tx++) {
            const ch = era.map[ty][tx];
            if (DYN.has(ch)) continue;
            if ('TRHNWBP#'.includes(ch)) this.drawProp(era, ch, tx * ts, ty * ts);
          }
        }
        this.ctx = realCtx;
        this.t = keepT;
        this.staticLayer = cv;
        this.staticEra = era.id;
        this.dynTiles = [];
        for (let ty = 0; ty < era.map.length; ty++) {
          for (let tx = 0; tx < era.map[0].length; tx++) {
            const ch = era.map[ty][tx];
            if (DYN.has(ch)) this.dynTiles.push({ x: tx, y: ty, ch });
          }
        }
      } catch (e) {}
    }

    drawGround(era, cam) {
      const ctx = this.ctx, ts = T.TILE;
      if (this.staticEra !== era.id || !this.staticLayer) this.buildStatic(era);
      if (this.staticLayer) {
        ctx.drawImage(this.staticLayer, cam.x, cam.y, T.W, T.H, 0, 0, T.W, T.H);
      } else {
        ctx.fillStyle = era.ground[0];
        ctx.fillRect(0, 0, T.W, T.H);
      }
      if (this.lowQ) return; // low quality: static frame only + actors
      // dynamic tiles in view
      const x0 = Math.max(0, Math.floor(cam.x / ts)), y0 = Math.max(0, Math.floor(cam.y / ts));
      const x1 = Math.ceil((cam.x + T.W) / ts), y1 = Math.ceil((cam.y + T.H) / ts);
      for (const t of this.dynTiles) {
        if (t.x < x0 || t.x > x1 || t.y < y0 || t.y > y1) continue;
        const px = t.x * ts - cam.x, py = t.y * ts - cam.y;
        if (t.ch === '~') {
          ctx.strokeStyle = 'rgba(255,255,255,0.35)';
          ctx.lineWidth = 1;
          const w1 = Math.sin(this.t * 2 + t.x * 0.8 + t.y) * 3;
          ctx.beginPath();
          ctx.moveTo(px + 3, py + 8 + w1); ctx.lineTo(px + ts - 3, py + 8 + w1);
          ctx.moveTo(px + 3, py + 17 - w1); ctx.lineTo(px + ts - 3, py + 17 - w1);
          ctx.stroke();
        } else if (t.ch === '*') {
          ctx.fillStyle = era.accent;
          ctx.globalAlpha = 0.6 + 0.4 * Math.sin(this.t * 3 + t.x + t.y * 2);
          ctx.fillRect(px + 6, py + 6, 4, 4);
          ctx.fillRect(px + 15, py + 15, 4, 4);
          ctx.globalAlpha = 1;
        } else if (t.ch === 'o') {
          const p = 0.5 + 0.5 * Math.sin(this.t * 4);
          ctx.fillStyle = `rgba(190,170,255,${0.25 + p * 0.3})`;
          ctx.beginPath();
          ctx.ellipse(px + 12, py + 12, 10, 6, 0, 0, 6.2832);
          ctx.fill();
          ctx.strokeStyle = '#c4b5fd';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px + 12, py + 12, 10, 6, 0, 0, 6.2832);
          ctx.stroke();
        } else if (t.ch === 'F' || t.ch === 'A') {
          this.drawProp(era, t.ch, px, py);
        }
      }
    }

    /* Legacy full-redraw path removed in v0.7: the static-layer
       drawGround above is the live implementation. Keeping a second
       drawGround here silently overrode it (hiding all props and
       disabling the static cache), so it must not come back. */

    drawProp(era, ch, px, py) {
      const ctx = this.ctx;
      switch (ch) {
        case '#':
          ctx.fillStyle = '#3d3654';
          ctx.fillRect(px, py, 24, 24);
          ctx.fillStyle = '#57507a';
          ctx.fillRect(px, py, 24, 4);
          ctx.fillRect(px, py, 4, 24);
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.fillRect(px + 4, py + 12, 20, 2);
          break;
        case 'T':
          ctx.fillStyle = '#5a3d2b'; ctx.fillRect(px + 10, py + 12, 5, 12);
          ctx.fillStyle = era.id === 'egypt' ? '#6a994e' : '#2d6a4f';
          ctx.beginPath(); ctx.arc(px + 12, py + 9, 10, 0, 6.2832); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.15)';
          ctx.beginPath(); ctx.arc(px + 8, py + 5, 4, 0, 6.2832); ctx.fill();
          break;
        case 'R':
          ctx.fillStyle = '#8d99ae'; ctx.fillRect(px + 4, py + 12, 16, 10);
          ctx.fillStyle = '#adb5bd'; ctx.fillRect(px + 4, py + 12, 16, 4);
          break;
        case 'H':
          ctx.fillStyle = '#9c6644'; ctx.fillRect(px + 3, py + 10, 18, 13);
          ctx.fillStyle = '#7f5539';
          ctx.beginPath(); ctx.moveTo(px, py + 11); ctx.lineTo(px + 12, py); ctx.lineTo(px + 24, py + 11); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffd166'; ctx.fillRect(px + 9, py + 15, 6, 8);
          break;
        case 'N':
          ctx.fillStyle = '#dda15e';
          ctx.beginPath(); ctx.moveTo(px + 2, py + 22); ctx.lineTo(px + 12, py + 4); ctx.lineTo(px + 22, py + 22); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#7f5539'; ctx.fillRect(px + 10, py + 14, 4, 8);
          break;
        case 'W':
          ctx.fillStyle = '#6c757d'; ctx.fillRect(px + 4, py + 10, 16, 12);
          ctx.fillStyle = '#343a40'; ctx.fillRect(px + 7, py + 6, 10, 6);
          ctx.fillStyle = '#5a3d2b'; ctx.fillRect(px + 1, py + 2, 22, 5);
          break;
        case 'A':
          ctx.fillStyle = '#adb5bd'; ctx.fillRect(px + 5, py + 12, 14, 10);
          ctx.fillStyle = '#e9ecef'; ctx.fillRect(px + 5, py + 12, 14, 3);
          ctx.fillStyle = `rgba(255,180,80,${0.6 + 0.4 * Math.sin(this.t * 5)})`;
          ctx.beginPath(); ctx.arc(px + 12, py + 8, 4, 0, 6.2832); ctx.fill();
          break;
        case 'F': {
          const f = 0.7 + 0.3 * Math.sin(this.t * 9 + px);
          ctx.fillStyle = '#5a3d2b'; ctx.fillRect(px + 5, py + 14, 14, 8);
          ctx.fillStyle = `rgba(255,${120 + ((f * 80) | 0)},40,0.9)`;
          ctx.beginPath();
          ctx.moveTo(px + 12, py + 2); ctx.lineTo(px + 18, py + 15); ctx.lineTo(px + 6, py + 15);
          ctx.closePath(); ctx.fill();
          break;
        }
        case 'B':
          ctx.fillStyle = '#7f5539';
          ctx.beginPath(); ctx.moveTo(px + 2, py + 12); ctx.lineTo(px + 22, py + 12); ctx.lineTo(px + 18, py + 21); ctx.lineTo(px + 6, py + 21); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#5a3d2b'; ctx.fillRect(px + 11, py + 2, 2, 10);
          break;
        case 'P':
          ctx.fillStyle = '#d6ad60';
          ctx.beginPath(); ctx.moveTo(px + 12, py); ctx.lineTo(px + 24, py + 24); ctx.lineTo(px, py + 24); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath(); ctx.moveTo(px + 12, py); ctx.lineTo(px + 24, py + 24); ctx.lineTo(px + 12, py + 24); ctx.closePath(); ctx.fill();
          break;
      }
    }

    drawProps(era, cam) {
      // Static props live in the cached layer; flames (F/A) are drawn by
      // drawGround's dynamic pass. Nothing left to do per frame.
      return;
    }

    drawPropsLegacy(era, cam) {
      const ts = T.TILE;
      const x0 = Math.max(0, Math.floor(cam.x / ts)), y0 = Math.max(0, Math.floor(cam.y / ts));
      const x1 = Math.min(era.map[0].length - 1, Math.ceil((cam.x + T.W) / ts));
      const y1 = Math.min(era.map.length - 1, Math.ceil((cam.y + T.H) / ts));
      for (let ty = y0; ty <= y1; ty++)
        for (let tx = x0; tx <= x1; tx++) {
          const ch = era.map[ty][tx];
          if ('TRHNWAFBP#'.includes(ch)) this.drawProp(era, ch, tx * ts - cam.x, ty * ts - cam.y);
        }
    }

    // Procedural walker: shadow, legs, robe, head, hood/hair, held item
    drawPerson(x, y, o) {
      const ctx = this.ctx;
      const bob = o.moving ? Math.sin(o.phase) * 2 : Math.sin(this.t * 2 + x) * 0.8;
      const legSwing = o.moving ? Math.sin(o.phase) * 4 : 0;
      const top = y - 8 + bob * 0.4, hy = y - 15 + bob * 0.4;
      // soft core shadow (the wider contact shadow is drawn by the world pass)
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(x, y + 10, 7, 2.5, 0, 0, 6.2832); ctx.fill();
      // legs and feet
      const ll = y + 2 + (o.moving ? Math.max(0, legSwing) * 0.4 : 0);
      const rl = y + 2 + (o.moving ? Math.max(0, -legSwing) * 0.4 : 0);
      ctx.fillStyle = '#3a2e2e';
      ctx.fillRect(x - 5, ll, 4, 7); ctx.fillRect(x + 1, rl, 4, 7);
      ctx.fillStyle = '#241c1c';
      ctx.fillRect(x - 6, ll + 6, 5, 2); ctx.fillRect(x + 1, rl + 6, 5, 2);
      // robe: tapered body, shaded on the right, lit on the left
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.moveTo(x - 6, top); ctx.lineTo(x + 6, top);
      ctx.lineTo(x + 7, top + 12); ctx.lineTo(x - 7, top + 12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.17)';
      ctx.beginPath(); ctx.moveTo(x + 2, top); ctx.lineTo(x + 6, top);
      ctx.lineTo(x + 7, top + 12); ctx.lineTo(x + 2, top + 12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,244,214,0.14)';
      ctx.beginPath(); ctx.moveTo(x - 6, top); ctx.lineTo(x - 3, top);
      ctx.lineTo(x - 4, top + 12); ctx.lineTo(x - 7, top + 12);
      ctx.closePath(); ctx.fill();
      // collar
      ctx.fillStyle = 'rgba(255,240,205,0.30)';
      ctx.fillRect(x - 4, top, 8, 2);
      // arms with hands
      ctx.fillStyle = o.color;
      ctx.fillRect(x - 9, top + 2 + (o.moving ? legSwing * 0.3 : 0), 3, 7);
      ctx.fillRect(x + 6, top + 2 + (o.moving ? -legSwing * 0.3 : 0), 3, 7);
      ctx.fillStyle = '#e8b98c';
      ctx.fillRect(x - 9, top + 8 + (o.moving ? legSwing * 0.3 : 0), 3, 2);
      ctx.fillRect(x + 6, top + 8 + (o.moving ? -legSwing * 0.3 : 0), 3, 2);
      // head: rounded, with a shaded side
      ctx.fillStyle = '#f1c27d';
      ctx.fillRect(x - 4, hy, 8, 7);
      ctx.fillRect(x - 3, hy - 1, 6, 1);
      ctx.fillStyle = 'rgba(120,70,40,0.22)';
      ctx.fillRect(x + 2, hy, 2, 7);
      if (o.hood) {
        ctx.fillStyle = o.hood;
        ctx.fillRect(x - 5, hy - 2, 10, 4);
        ctx.fillRect(x - 5, hy - 2, 2, 10);
        ctx.fillRect(x + 3, hy - 2, 2, 10);
        ctx.fillStyle = 'rgba(255,244,214,0.22)';
        ctx.fillRect(x - 5, hy - 2, 10, 1);
      } else {
        ctx.fillStyle = o.hair || '#4a3728';
        ctx.fillRect(x - 4, hy - 1, 8, 3);
        ctx.fillRect(x - 5, hy, 1, 4);
      }
      // facing nub
      ctx.fillStyle = '#222';
      const fx = o.dir === 'l' ? -3 : o.dir === 'r' ? 3 : 0;
      const fy = o.dir === 'u' ? -1 : o.dir === 'd' ? 2 : 0;
      ctx.fillRect(x + fx - 1, hy + 3 + fy, 2, 2);
      if (o.item) {
        ctx.font = '12px serif'; ctx.textAlign = 'center';
        ctx.fillText(o.item, x + 9, hy + 9);
      }
    }

    drawBadge(x, y, emoji, marker) {
      const ctx = this.ctx;
      const by = y - 30 + Math.sin(this.t * 3 + x * 0.1) * 2;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.arc(x, by, 10, 0, 6.2832); ctx.fill();
      ctx.font = '13px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      try { ctx.fillText(emoji, x, by + 1); } catch (e) {}
      if (marker) {
        ctx.font = 'bold 15px serif';
        ctx.fillStyle = marker === '!' ? '#ffd166' : '#8ecae6';
        try { ctx.fillText(marker, x + 12, by - 8); } catch (e) {}
        ctx.fillStyle = '#fff';
      }
      ctx.textBaseline = 'alphabetic';
    }

    drawParticles(cam) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      let glow = null;
      try { glow = this.glow64() || this.sprite('glow'); } catch (e) {}
      for (const p of this.particles) {
        const a = Math.max(0, Math.min(1, p.life));
        ctx.globalAlpha = a;
        const sx = p.x - cam.x, sy = p.y - cam.y;
        if (glow) {
          try {
            const s = p.r * 6;
            ctx.drawImage(glow, sx - s / 2, sy - s / 2, s, s);
            continue;
          } catch (e) {}
        }
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(sx, sy, p.r, 0, 6.2832);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    sky(w, h, rgb) {
      const ctx = this.ctx;
      const key = rgb.join(',');
      if (!this._sky || this._sky.key !== key) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`);
        g.addColorStop(1, 'rgb(6,4,18)');
        this._sky = { key, grad: g };
      }
      ctx.fillStyle = this._sky.grad;
      ctx.fillRect(0, 0, w, h);
    }

    vignette(w, h, strength) {
      if (!this._vig) {
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const g = cv.getContext('2d');
        const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.67);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(0,0,0,0.42)');
        g.fillStyle = vg;
        g.fillRect(0, 0, w, h);
        this._vig = cv;
      }
      this.ctx.drawImage(this._vig, 0, 0);
    }
  }

  window.AtlasEngine = Engine;
  window.ATLAS_T = T;
})();
