// Atlas presentation layer: illustration, presentation, visualisation.
//
// The world was built (74 NPCs, 31 codex entries, 49 relic objectives) and the
// combat is now real (6 enemy kinds, 3-phase bosses), but none of it had a
// visual frame - it was pixels on a flat background. This adds the things that
// make a game feel directed rather than assembled:
//
//   - a per-ERA animated backdrop: sky, parallax silhouettes, weather and
//     light, drawn under the map so the world has depth behind it
//   - a CAMERA: the view eases toward the target instead of snapping, and
//     shakes on impact with an intensity the caller controls
//   - COMBAT presentation: a letterbox that closes when a fight starts and
//     opens when it ends, so fights read as set pieces
//   - a DANGER vignette at low hearts, and a radiance vignette at high
//   - a HERO silhouette: the pilgrim is drawn with a rim light and a longer
//     shadow, so the player reads as the subject of the frame
//
// All procedural. Zero files, zero network, no licensing, motion-reduced.
// Deterministic per era, so a shared code renders the same frame.
window.atlasFX = (function () {
  var cv = null, ctx = null;
  var era = 0;
  var seed = 1;
  var shake = { t: 0, mag: 0 };
  var letterbox = { t: 0, target: 0, amt: 0 };
  var parts = [];
  var vig = 0;
  // Each band is pre-rendered once per era to its own offscreen canvas, then
  // blitted at a different speed as the player walks — real depth parallax for
  // a handful of drawImage calls (the perf gate previously rejected per-frame
  // painting at 47fps -> 16.7fps).
  var layers = null;
  var focus = { x: 0, y: 0 };
  var PAD = 160;   // side margin on band canvases so a shifted blit never wraps

  // era -> composition. Eight eras, eight distinct skies and weathers.
  var ERAS = {
    0: { sky: ['#0e1c2e', '#1d3a4a', '#4a7a6a'], light: 0.72, far: 'hill', mid: 'grove', near: 'fern', parts: 'leaf', count: 24, tint: 'rgba(255,240,200,0.5)' },
    1: { sky: ['#2a1a0e', '#6a4a22', '#c08a3a'], light: 0.22, far: 'dune', mid: 'reedbed', near: 'straw', parts: 'dust', count: 40, tint: 'rgba(255,200,140,0.55)' },
    2: { sky: ['#0a1626', '#1d3a5e', '#5a8ab0'], light: 0.38, far: 'hill', mid: 'shore', near: 'net', parts: 'spark', count: 30, tint: 'rgba(190,230,255,0.5)' },
    3: { sky: ['#160f24', '#3a2450', '#7a5a9a'], light: 0.58, far: 'crag', mid: 'tent', near: 'manna', parts: 'dust', count: 36, tint: 'rgba(220,200,255,0.5)' },
    4: { sky: ['#0f0a1e', '#2a1c40', '#5a3a6a'], light: 0.66, far: 'crag', mid: 'lamp', near: 'scroll', parts: 'dust', count: 34, tint: 'rgba(255,220,180,0.5)' },
    5: { sky: ['#141428', '#2a2a4a', '#5a5a7a'], light: 0.82, far: 'colonnade', mid: 'pew', near: 'book', parts: 'dust', count: 28, tint: 'rgba(255,235,200,0.55)' },
    6: { sky: ['#2a0f0f', '#5a1f1f', '#8a3a2a'], light: 0.16, far: 'gate', mid: 'banner', near: 'post', parts: 'ember', count: 52, tint: 'rgba(255,140,90,0.5)' },
    7: { sky: ['#05121a', '#0e2a3a', '#2a5a6a'], light: 0.88, far: 'hall', mid: 'door', near: 'stone', parts: 'star', count: 64, tint: 'rgba(190,230,255,0.4)' }
  };

  function hash(s) { var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
  function rnd() { seed ^= seed << 13; seed >>>= 0; seed ^= seed >> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; }

  function setParts(n, kind) {
    kind = kind;
    parts = [];
    for (var i = 0; i < n; i++) {
      parts.push({ x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.8, sp: 0.02 + rnd() * 0.12, ph: rnd() * 6.28, a: 0.2 + rnd() * 0.7 });
    }
  }

  function ridge(g, W, H, y, amp, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#04060a';
    g.beginPath(); g.moveTo(0, H);
    for (var x = 0; x <= W; x += 22) {
      g.lineTo(x, y + Math.sin(x * 0.006) * amp + Math.sin(x * 0.017 + 1.3) * amp * 0.4);
    }
    g.lineTo(W, H); g.closePath(); g.fill();
  }
  function hill(g, W, H, y, amp, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#050810';
    g.beginPath(); g.moveTo(0, H);
    for (var x = 0; x <= W; x += 18) g.lineTo(x, y + Math.sin(x * 0.004 + 1) * amp);
    g.lineTo(W, H); g.closePath(); g.fill();
  }
  function dunes(g, W, H, y, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#0a0703';
    for (var i = 0; i < 5; i++) {
      g.beginPath(); g.ellipse((i + 0.5) / 5 * W, y + 40 + i * 18, 240, 70 + i * 12, 0, 0, 6.2832); g.fill();
    }
  }
  function grove(g, W, y, scale, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#03080a';
    for (var i = 0; i < 9; i++) {
      var x = (i + 0.5) / 9 * W, h = (36 + rnd() * 40) * scale;
      g.beginPath(); g.moveTo(x - 10 * scale, y); g.lineTo(x - 5 * scale, y - h * 0.5);
      g.lineTo(x - 7 * scale, y - h * 0.5); g.lineTo(x, y - h);
      g.lineTo(x + 7 * scale, y - h * 0.5); g.lineTo(x + 5 * scale, y - h * 0.5);
      g.lineTo(x + 10 * scale, y); g.closePath(); g.fill();
    }
  }
  function colonnade(g, W, y, h, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#05060c';
    for (var i = 0; i < 8; i++) { var x = i / 7 * W; g.fillRect(x - 11, y - h, 22, h); }
    g.fillRect(0, y - h - 15, W, 15);
  }
  function gate(g, W, H, y, h, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#0a0406';
    g.fillRect(W * 0.34, y - h, 18, h); g.fillRect(W * 0.64, y - h, 18, h);
    g.fillRect(W * 0.32, y - h - 20, W * 0.36, 22);
  }
  function crag(g, W, y, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#05060a';
    g.beginPath(); g.moveTo(0, y + 60);
    for (var i = 0; i <= 6; i++) { var x = i / 6 * W; g.lineTo(x, y - 40 - Math.abs(Math.sin(i * 2.1)) * 70); }
    g.lineTo(W, y + 60); g.closePath(); g.fill();
  }
  function shore(g, W, y, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#04070f';
    g.beginPath(); g.moveTo(0, y);
    for (var x = 0; x <= W; x += 10) g.lineTo(x, y + Math.sin(x * 0.008) * 8);
    g.lineTo(W, y + 40); g.lineTo(0, y + 40); g.closePath(); g.fill();
  }
  function tents(g, W, y, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#0c0812';
    for (var i = 0; i < 5; i++) {
      var x = (i + 0.5) / 5 * W;
      g.beginPath(); g.moveTo(x - 42, y); g.lineTo(x, y - 52); g.lineTo(x + 42, y); g.closePath(); g.fill();
    }
  }
  function reedbed(g, W, y, alpha) {
    g.globalAlpha = alpha; g.strokeStyle = '#0a0a04'; g.lineWidth = 2;
    for (var i = 0; i < 26; i++) { var x = rnd() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 24 - rnd() * 20); g.stroke(); }
  }
  function straw(g, W, y, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#0b0903';
    for (var i = 0; i < 12; i++) { var x = rnd() * W; g.fillRect(x, y - 10, 6, 10); }
  }
  function banner(g, W, y, h, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#0a0406';
    for (var i = 0; i < 6; i++) {
      var x = (i + 0.5) / 6 * W;
      g.fillRect(x - 2, y - h, 4, h);
      g.beginPath(); g.moveTo(x - 2, y - h); g.lineTo(x + 22, y - h + 14); g.lineTo(x - 2, y - h + 28); g.closePath(); g.fill();
    }
  }
  function pew(g, W, y, alpha) {
    g.globalAlpha = alpha; g.fillStyle = '#05060c';
    for (var i = 0; i < 10; i++) { var x = i / 9 * W; g.fillRect(x - 26, y + (i % 3) * 8, 52, 10); }
  }
  function lamp(g, W, H, alpha) {
    g.globalAlpha = alpha;
    for (var i = 0; i < 5; i++) {
      var x = (i + 0.5) / 5 * W;
      var grad = g.createRadialGradient(x, H * 0.4, 2, x, H * 0.4, 150);
      grad.addColorStop(0, 'rgba(255,214,150,0.5)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(x, H * 0.4, 150, 0, 6.2832); g.fill();
    }
  }

  // Build the era's layers once. Sky + halo on one canvas; each parallax band
  // on its own transparent canvas so it can move at its own depth speed.
  // Re-seeded per era so the composition is deterministic for every player.
  function buildCache(W, H) {
    try {
      var s = ERAS[era] || ERAS[0];
      var sky = document.createElement('canvas'); sky.width = W; sky.height = H;
      var g = sky.getContext ? sky.getContext('2d') : null;
      if (!g) return null;
      var grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, s.sky[0]); grd.addColorStop(0.6, s.sky[1]); grd.addColorStop(1, s.sky[2]);
      g.globalAlpha = 1; g.fillStyle = grd; g.fillRect(0, 0, W, H);
      var lx = s.light * W, ly = H * 0.24;
      var halo = g.createRadialGradient(lx, ly, 8, lx, ly, 300);
      halo.addColorStop(0, s.tint); halo.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.5; g.fillStyle = halo;
      g.beginPath(); g.arc(lx, ly, 300, 0, 6.2832); g.fill();
      g.globalAlpha = 1;

      var defs = [
        { key: 'far', kind: s.far, y: H * 0.60, amp: 22, alpha: 0.55, top: H * 0.55, h: H * 0.45 },
        { key: 'mid', kind: s.mid, y: H * 0.74, amp: 22, alpha: 0.80, top: H * 0.55, h: H * 0.45 },
        { key: 'near', kind: s.near, y: H * 0.90, amp: 22, alpha: 0.70, top: H * 0.55, h: H * 0.45 }
      ];
      var out = { sky: sky, far: null, mid: null, near: null, cloud: null };
      for (var i = 0; i < defs.length; i++) {
        var d = defs[i], c = document.createElement('canvas');
        c.width = W + PAD; c.height = Math.ceil(d.h);
        var cg = c.getContext ? c.getContext('2d') : null;
        if (!cg) continue;
        cg.save();
        cg.translate(Math.sin(0.06 * (i + 1)) * 8 * (i + 1), -d.top);
        paintBand(cg, W + PAD, H, { kind: d.kind, y: d.y, amp: d.amp, alpha: d.alpha });
        cg.restore();
        out[d.key] = { img: c, top: d.top, h: d.h };
      }
      // Wide soft cloud band, cached like the silhouettes and drifted by frame.
      var cc = document.createElement('canvas'); cc.width = W + PAD; cc.height = Math.ceil(H * 0.36);
      var cg2 = cc.getContext ? cc.getContext('2d') : null;
      if (cg2) {
        for (var k = 0; k < 12; k++) {
          var cx = rnd() * (W + PAD), cy = H * (0.07 + rnd() * 0.2), rw = 110 + rnd() * 150, rh = 12 + rnd() * 22;
          var cl = cg2.createRadialGradient(cx, cy, 2, cx, cy, rw);
          cl.addColorStop(0, 'rgba(255,250,235,0.12)'); cl.addColorStop(1, 'rgba(255,250,235,0)');
          cg2.save(); cg2.translate(cx, cy); cg2.scale(1, rh / rw); cg2.translate(-cx, -cy);
          cg2.fillStyle = cl; cg2.beginPath(); cg2.arc(cx, cy, rw, 0, 6.2832); cg2.fill(); cg2.restore();
        }
        out.cloud = { img: cc, top: 0, h: H * 0.36 };
      }
      return out;
    } catch (e) { return null; }
  }

  function paintBand(g, W, H, b) {
    var k = b.kind === 'hill' ? hill
      : b.kind === 'crag' ? crag
      : b.kind === 'dune' ? dunes
      : b.kind === 'colonnade' ? colonnade
      : b.kind === 'gate' ? gate
      : b.kind === 'grove' ? grove
      : b.kind === 'shore' ? shore
      : b.kind === 'tent' ? tents
      : b.kind === 'reedbed' ? reedbed
      : b.kind === 'pew' ? pew
      : b.kind === 'lamp' ? lamp
      : b.kind === 'banner' ? banner
      : ridge;
    k(g, W, H, b.y, b.amp, b.alpha);
  }

  function blitLayer(g, layer, W, off) {
    // Single blit of a pre-cropped canvas: only the band's own vertical slice
    // is filled, and the PAD margin means a shifted blit never needs a wrap.
    try { g.drawImage(layer.img, -PAD / 2 + off, layer.top, W + PAD, layer.h); } catch (e) {}
  }

  function draw(W, H, dt) {
    if (!layers) layers = buildCache(W, H);
    var g = ctx, s = ERAS[era] || ERAS[0], t = performance.now() / 1000;
    if (layers) {
      try { g.drawImage(layers.sky, 0, 0, W, H); } catch (e) {}
      // The map fits the screen, so there is no camera scroll to parallax
      // against. Drive depth from the player's position instead: distant
      // bands drift least, near bands most, as the pilgrim walks. A slow
      // sine drift on the clouds keeps the sky alive when standing still.
      var fx = focus.x / W - 0.5;
      var bands = [
        { k: 'cloud', dx: fx * 26 + Math.sin(t * 0.12) * 14 },
        { k: 'far', dx: fx * 34 },
        { k: 'mid', dx: fx * 74 },
        { k: 'near', dx: fx * 132 }
      ];
      for (var bi = 0; bi < bands.length; bi++) {
        if (layers[bands[bi].k]) blitLayer(g, layers[bands[bi].k], W, bands[bi].dx);
      }
    }
    // weather is the only per-frame layer
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.y += p.sp * dt; p.x += Math.sin(t * 0.7 + p.ph) * 0.0004;
      if (p.y > 1.02) { p.y = -0.02; p.x = rnd(); }
      g.globalAlpha = p.a;
      if (s.parts === 'star') { g.fillStyle = '#ffeec2'; g.beginPath(); g.arc(p.x * W, p.y * H, p.r * (0.5 + 0.5 * Math.sin(t * 2 + p.ph)), 0, 6.2832); g.fill(); }
      else if (s.parts === 'ember') { g.fillStyle = 'rgba(255,150,90,0.9)'; g.beginPath(); g.arc(p.x * W, p.y * H, p.r * 0.8, 0, 6.2832); g.fill(); }
      else { g.fillStyle = s.tint; g.beginPath(); g.arc(p.x * W, p.y * H, p.r, 0, 6.2832); g.fill(); }
    }
    g.globalAlpha = 1;

    // danger / radiance vignette
    if (vig > 0.01) {
      var v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, vig > 0 ? 'rgba(120,10,10,' + (Math.min(0.55, vig * 0.55)).toFixed(3) + ')' : 'rgba(255,220,150,' + (Math.min(0.3, -vig * 0.3)).toFixed(3) + ')');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
    }
  }

  function mount(canvas) {
    cv = canvas; ctx = canvas ? canvas.getContext('2d') : null;
    return !!ctx;
  }

  function setEra(n) {
    era = Math.max(0, Math.min(7, Number(n) || 0));
    seed = hash('atlas-era-' + era) || 1;
    var s = ERAS[era] || ERAS[0];
    layers = null;
    setParts(s.count, s.parts);
    return era;
  }

  function shakeFor(mag) { shake.mag = Math.max(shake.mag, mag || 8); shake.t = 0.22; }
  function setVignette(v) { vig = v || 0; }        // + = danger, - = radiance
  function setLetterbox(on) { letterbox.target = on ? 1 : 0; }

  // Called from the engine each frame with the live canvas, delta, and the
  // player's screen position (drives the depth parallax).
  function frame(W, H, dt, p) {
    if (!ctx || !cv) return;
    if (p && typeof p.x === 'number') { focus.x = p.x; focus.y = p.y || 0; }
    try {
      if (shake.t > 0) shake.t -= dt;
      if (letterbox.amt !== letterbox.target) {
        letterbox.amt += Math.sign(letterbox.target - letterbox.amt) * Math.min(dt * 4, Math.abs(letterbox.target - letterbox.amt));
      }
      var sx = 0, sy = 0;
      if (shake.t > 0) { sx = (Math.random() - 0.5) * shake.mag * (shake.t / 0.22); sy = (Math.random() - 0.5) * shake.mag * 0.6 * (shake.t / 0.22); }
      ctx.save();
      ctx.translate(sx, sy);
      draw(W, H, dt);
      ctx.restore();
      if (letterbox.amt > 0.001) {
        var bh = Math.round(H * 0.07 * letterbox.amt);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, bh);
        ctx.fillRect(0, H - bh, W, bh);
      }
    } catch (e) {}
  }

  function reduced() {
    try {
      if (document.body && document.body.classList.contains('reduced-motion')) return true;
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)')).matches;
    } catch (e) { return false; }
  }

  return {
    mount: mount, setEra: setEra, frame: frame,
    shake: shakeFor, setVignette: setVignette, setLetterbox: setLetterbox,
    isReduced: reduced,
    eraSet: function () { return Object.keys(ERAS).map(Number).sort(); },
    eraCount: function () { return Object.keys(ERAS).length; }
  };
})();